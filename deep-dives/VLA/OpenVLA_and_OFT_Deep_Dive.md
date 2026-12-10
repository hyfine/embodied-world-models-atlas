# OpenVLA 与 OpenVLA-OFT 深度技术解析

> 本文基于原论文（Kim et al., 2024; Kim et al., 2025）与本地克隆仓库 `open_repos/VLA/openvla/`、`open_repos/VLA/openvla-oft/` 的真实源码撰写，系统剖析首个开源 7B 自回归 VLA（OpenVLA）及其优化微调范式（OpenVLA-OFT / OFT+）的架构设计、数学机制、源码链路与实验规律。

---

## 0. 核心信息卡片

| 维度 | OpenVLA（基座预训练范式） | OpenVLA-OFT / OFT+（优化微调范式） |
|---|---|---|
| **论文标题** | *OpenVLA: An Open-Source Vision-Language-Action Model* | *Fine-Tuning Vision-Language-Action Models: Optimizing Speed and Success* |
| **arXiv / 发表** | arXiv:2406.09246（2024-06，CoRL 2024） | arXiv:2502.19645（2025-02，RSS 2025） |
| **核心机构** | Stanford University, UC Berkeley, Toyota Research Institute (TRI), Google DeepMind, MIT | Stanford University（Moo Jin Kim, Chelsea Finn, Percy Liang） |
| **开源仓库** | [`openvla/openvla`](https://github.com/openvla/openvla)（本地：`open_repos/VLA/openvla`） | [`moojink/openvla-oft`](https://github.com/moojink/openvla-oft)（本地：`open_repos/VLA/openvla-oft`） |
| **GitHub Stars（2026-12）** | **7,389** | **1,455** |
| **参数规模** | **7.5B**（600M 双视觉编码器 + MLP Projector + Llama 2 7B） | 基座 7.5B；微调可训练参数：LIBERO **279M** / ALOHA **853M**（LoRA $r=32$ + Action Head + Proprio + FiLM） |
| **预训练数据** | Open X-Embodiment 精选子集（27 个子数据集，**970k** 条真机轨迹） | 复用 OpenVLA 预训练权重，针对下游 LIBERO / ALOHA / Bridge 微调 |
| **核心定位** | 首个完全开源（权重+代码+数据配方）的 7B 通用自回归 VLA 里程碑 | 面向高精度、高频率控制任务的 VLA 微调标准配方，实现 **26×–50×** 吞吐提速与 **LIBERO 97.1%** SOTA |
| **核心贡献** | 1) SigLIP+DINOv2 融合视觉 + Llama 2 7B 端到端微调；2) 256-bin 分位数离散化；3) 以 7× 更少参数在 Bridge/Google Robot 综合超越闭源 RT-2-X (55B) +16.5%；4) 首次系统验证 LoRA ($r=32$) 与 4-bit 量化推理 | 1) 并行解码（双向注意力 + 空动作嵌入）+ 动作分块（Action Chunking）；2) 连续动作表征 + L1 回归头（对比 Diffusion 头）；3) 多视角输入 + 本体感知注入；4) OFT+ 引入 ViT 级 FiLM 语言条件调制，攻克 ALOHA 25Hz 双臂灵巧操作 |

---

## 1. 问题动机与范式定位

### 1.1 OpenVLA 解决的核心痛点：闭源垄断与端到端语义泛化

在 OpenVLA（2024 年 6 月）提出之前，通用机器人策略呈现明显断层：
1. **闭源大 VLA 无法复现与微调**：Google DeepMind 的 RT-2（55B）与 RT-2-X 证明了将互联网规模预训练 VLM 直接微调为动作预测器的强大语义泛化能力，但模型权重、数据混合配方与微调接口完全闭源。
2. **开源通用策略缺乏端到端 VLM 先验**：当时的开源标杆 Octo（93M）虽然支持跨本体微调，但其视觉编码器、语言编码器与策略 Transformer 是在机器人数据上从头“拼接”训练的，缺乏互联网多模态大模型的开放世界概念与指令接地能力。
3. **从头模仿学习难以多任务泛化**：Diffusion Policy、ACT 在单任务窄分布上精度极高，但在多物体干扰、新背景与未见语言指令下性能断崖式下降。

OpenVLA 的核心主张是：**以开源强 VLM（Prismatic-7B）为底座，将动作控制完整纳入 Next-Token Prediction 范式，同时把 LoRA 与 4-bit 量化引入机器人社区**，让单卡消费级 GPU 也能微调和部署 7B 通用策略。

### 1.2 OpenVLA-OFT 解决的核心痛点：自回归 VLA 的“三座大山”

尽管 OpenVLA 在 5Hz 单臂任务上表现出色，但在向高自由度、高控制频率（如 25–50Hz 双臂 ALOHA）与长时程精密任务（如 LIBERO-Long）迁移时，原版自回归范式暴露出三个致命瓶颈：
1. **推理速度过慢（串行瓶颈）**：单步 7 维动作需要 7 次自回归前向解码（A100 上仅 **4.2 Hz**，延迟 239.6 ms）；若扩展到双臂 14 维或动作分块，延迟线性爆炸，无法满足 25–50Hz 实时闭环控制。
2. **离散化精度损失与输入受限**：每维 256-bin 均匀离散化会截断精细操作的高频连续细节；原版仅支持单张第三人称 RGB 图像，无法原生融合腕部相机与本体关节状态（Proprioception）。
3. **多视角场景下的语言忽略（Spurious Visual Correlations）**：在 ALOHA 等多相机桌面任务中，模型极易过拟合桌面背景或本体状态，忽略语言指令中指定的目标物体（无 FiLM 时语言跟随率跌至随机水平 33%）。

OpenVLA-OFT（Optimized Fine-Tuning）并没有推翻 OpenVLA 的预训练权重，而是证明：**仅通过系统改造微调阶段的解码机制、动作表征与条件注入方式，就能让仅在单臂数据上预训练的 OpenVLA 在 LIBERO 上从 76.5% 跃升至 97.1%（吞吐提升 26×），并在双臂 ALOHA 上击败在双臂数据上预训练的 $\pi_0$ 与 RDT-1B**。

---

## 2. 整体架构拆解

### 2.1 OpenVLA 原版架构（单图 + 融合双 ViT + 自回归离散解码）

![OpenVLA 整体概览](../figures/openvla/fig1_p1.png)
*原图来源：OpenVLA Paper Fig. 1, PDF 第 1 页（970k Open X-Embodiment 轨迹预训练与跨平台部署概览）*

![OpenVLA 模型架构](../figures/openvla/fig2_p4.png)
*原图来源：OpenVLA Paper Fig. 2, PDF 第 4 页（DINOv2 + SigLIP 双视觉编码器 + MLP Projector + Llama 2 7B + Action De-Tokenizer）*

OpenVLA 基于 Prismatic-7B VLM，包含三大核心模块：
1. **融合双视觉编码器（Fused Vision Backbone，~600M）**：对输入 $224\times 224$ RGB 图像并行提取 **SigLIP (ViT-SO400M/14)**（高层语义与图文对齐）与 **DINOv2 (ViT-L/14)**（底层几何与细粒度空间定位）的倒数第二层特征，各输出 256 个 Patch Token，沿通道维拼接后得到 $256 \times (D_{\text{SigLIP}} + D_{\text{DINOv2}})$。论文实证表明，相比单一 CLIP/SigLIP 的 LLaVA，融合 DINOv2 使空间推理与多物体指令接地提升约 +10% 绝对成功率。
2. **视觉-语言投影器（Projector）**：MLP 投影层（Prismatic 架构中为 2 层/3 层 GELU MLP）将拼接后的 256 个视觉 Patch 映射至 Llama 2 的 4096 维词嵌入空间，并插入到 `<BOS>` 之后、语言指令 Token 之前。
3. **LLM 主干与动作反分词器（Llama 2 7B + Action De-Tokenizer）**：接收形如 `"In: What action should the robot take to {instruction}?\nOut:"` 的 Prompt，自回归生成 7 个离散动作 Token（$\Delta x, \Delta y, \Delta z, \Delta \text{roll}, \Delta \text{pitch}, \Delta \text{yaw}, \text{Grip}$），再映射回连续动作空间。

### 2.2 OpenVLA-OFT / OFT+ 架构（多视角 + 本体感知 + FiLM + 双向并行解码 + 连续回归头）

![OpenVLA-OFT+ 双臂 ALOHA 架构](../figures/openvla_oft/fig1_p2.png)
*原图来源：OpenVLA-OFT Paper Fig. 1, PDF 第 2 页（OpenVLA-OFT+ 多视角 FiLM 调制、本体感知投影与 25Hz 双臂 ALOHA 架构）*

![OpenVLA-OFT 关键微调设计决策对比](../figures/openvla_oft/fig2_p3.png)
*原图来源：OpenVLA-OFT Paper Fig. 2, PDF 第 3 页（左：自回归解码 vs 双向注意力并行解码；右：离散 Token 交叉熵 vs 连续 L1 回归 / Diffusion 扩散头）*

OpenVLA-OFT 在保留原版预训练权重的基础上，对微调架构实施了 **6 项外科手术式改造**：
1. **多视角共享视觉编码**：将第三人称主相机 + 1~2 个腕部相机图像逐张送入共享的 SigLIP+DINOv2 主干，Patch 序列沿序列维拼接（如 2 图 = 512 Patch，3 图 = 768 Patch）。
2. **本体感知投影（`ProprioProjector`）**：使用 2 层 GELU MLP 将低维机器人状态（LIBERO 为 8 维，ALOHA 为 14 维）映射为 1 个 4096 维 Token，追加到视觉 Patch 序列末尾。
3. **空动作嵌入 + 双向注意力并行解码**：取消 Teacher Forcing 与因果掩码，将长度为 $K \times D$（Chunk 长度 $\times$ 动作维度）的动作位输入嵌入全部置零（仅靠 RoPE 位置编码区分位置），并将 Llama 2 替换为**双向注意力掩码**，在**单次前向传播**内同步输出整个 Action Chunk 的最终隐状态。
4. **连续动作回归头（`L1RegressionActionHead`）**：弃用词表分类头，将 $K \times D$ 个隐状态按时间步重塑为 $(B, K, D \cdot H)$，经由带残差连接的 4 层 MLPResNet（2 个 `MLPResNetBlock` + 输入/输出线性层，ReLU 激活）直接回归连续动作块 $\hat{\mathbf{a}}_{t:t+K-1} \in \mathbb{R}^{K \times D}$。同时代码也实现了 `DiffusionActionHead` 作为严格对照。
5. **动作分块（Action Chunking）**：LIBERO 预测 $K=8$ 步、ALOHA 预测 $K=25$ 步、Bridge 预测 $K=5$ 步，推理时开环执行完整 Chunk 后再重新规划。
6. **FiLM 语言条件视觉调制（OFT+ 专属）**：对 SigLIP 与 DINOv2 的每一个 Transformer Block，用任务指令词嵌入的均值向量线性投影生成通道级缩放因子 $\gamma$ 与平移偏置 $\beta$，在 Self-Attention 之后、FFN 之前调制所有视觉 Patch，强迫视觉编码器在早期即聚焦于指令指定的目标物体。

### 2.3 架构与数据流对比图（Mermaid）

```mermaid
flowchart LR
    subgraph Vanilla["OpenVLA 原版 (自回归离散解码, ~4.2 Hz)"]
        direction TB
        V_IMG["单视角图像 (224x224)"] --> V_VIT["SigLIP + DINOv2<br/>(256 patches)"]
        V_VIT --> V_PROJ["MLP Projector"]
        V_TXT["语言指令 Prompt"] --> V_EMB["Llama2 Token Embed"]
        V_PROJ --> V_LLM["Llama 2 7B (Causal Mask)<br/>串行自回归解码 D=7 次"]
        V_EMB --> V_LLM
        V_LLM --> V_TOK["256-bin 离散 Token IDs<br/>(词表末尾 256 槽位)"]
        V_TOK --> V_DETOK["ActionTokenizer 反离散 + Q01/Q99 反归一化"]
        V_DETOK --> V_ACT["单步 7D 动作"]
    end

    subgraph OFT["OpenVLA-OFT / OFT+ (并行连续解码, 71.4–109.7 Hz)"]
        direction TB
        O_TXT["语言指令 Prompt"] --> O_EMB["Llama2 Token Embed"]
        O_EMB -->|均值池化 avg_lang_emb| O_FILM["FiLM (OFT+): gamma, beta"]
        O_IMG["多视角图像 (1~3 x 224x224)"] --> O_VIT["FiLMed SigLIP + DINOv2<br/>(256*N patches)"]
        O_FILM -->|"(1+gamma)*x + beta"| O_VIT
        O_VIT --> O_PROJ["MLP Projector"]
        O_PROP["本体状态 Proprio (8D/14D)"] --> O_PPROJ["ProprioProjector (1 token)"]
        O_ZERO["K*D 个零填充 Action Embeddings"] --> O_LLM
        O_PROJ --> O_LLM["Llama 2 7B (Bidirectional Mask)<br/>单次前向传播 + LoRA r=32"]
        O_PPROJ --> O_LLM
        O_EMB --> O_LLM
        O_LLM -->|"取最后一层隐状态 (B, K, D*4096)"| O_HEAD["L1RegressionActionHead<br/>(MLPResNet, 2 blocks)"]
        O_HEAD --> O_ACT["连续动作块 (K x D)<br/>LIBERO K=8 / ALOHA K=25"]
    end
```

---

## 3. 核心算法与数学公式

### 3.1 OpenVLA：分位数归一化与 256-bin 离散自回归目标

1. **分位数鲁棒归一化（Quantile Normalization）**：
   不同于 RT-2 使用全局 $[\min, \max]$ 极值归一化（易受异常遥操作尖峰影响导致大部分有效动作被压缩进极少 bin），OpenVLA 对每个数据集、每个动作维度 $d \in \{1,\dots,D\}$ 计算第 1 百分位 $q_{01}^{(d)}$ 与第 99 百分位 $q_{99}^{(d)}$，线性映射到 $[-1, 1]$ 并截断：
   $$\tilde{a}_t^{(d)} = \text{clip}\!\left(2 \cdot \frac{a_t^{(d)} - q_{01}^{(d)}}{q_{99}^{(d)} - q_{01}^{(d)}} - 1,\; -1,\; 1\right)$$
   推理反归一化则采用对称公式（见 `openvla.py`）：
   $$\hat{a}_t^{(d)} = \frac{1}{2}(\hat{\tilde{a}}_t^{(d)} + 1)\big(q_{99}^{(d)} - q_{01}^{(d)}\big) + q_{01}^{(d)}$$

2. **词表尾部覆盖离散化**：
   在 $[-1, 1]$ 上构造 256 个均匀边界点（共 255 个区间中心），将每维连续值离散为整数索引 $b_t^{(d)} \in \{1,\dots,256\}$，并直接**覆写 Llama 2 词表最后 256 个最少使用的 Token**（Llama 2 词表大小 $V=32000$，映射至 `vocab_size - b`，即 $31744 \sim 31999$，`ACTION_TOKEN_BEGIN_IDX = 31743`）：
   $$y_t^{(d)} = V - \text{digitize}\!\left(\tilde{a}_t^{(d)},\; \text{linspace}(-1, 1, 256)\right)$$

3. **自回归交叉熵损失（仅在动作 Token 上计算）**：
   $$\mathcal{L}_{\text{OpenVLA}}(\theta) = -\sum_{d=1}^{D} \log p_\theta\!\left(y_t^{(d)} \;\middle|\; I_t,\; L,\; y_t^{(<d)}\right)$$
   其中提示词与视觉 Patch 对应位置的标签全部设为 `IGNORE_INDEX = -100`。

### 3.2 OpenVLA-OFT：并行解码、L1 回归与 Diffusion 对比目标

设动作块大小为 $K$，单步维度为 $D$。记经过双向注意力 Llama 2 最后一层输出的动作位隐状态为 $\mathbf{H}_t \in \mathbb{R}^{K \cdot D \times H}$，按时间步重排为 $\tilde{\mathbf{H}}_t \in \mathbb{R}^{K \times (D \cdot H)}$。

1. **L1 回归目标（OFT 默认推荐）**：
   通过残差多层感知机 $f_\psi: \mathbb{R}^{D \cdot H} \to \mathbb{R}^{D}$ 并行预测每步连续动作 $\hat{\mathbf{a}}_{t+k} = f_\psi(\tilde{\mathbf{H}}_{t,k})$，损失为全动作块平均 L1 误差：
   $$\mathcal{L}_{\text{L1}}(\theta, \psi) = \frac{1}{K \cdot D} \sum_{k=0}^{K-1} \left\| \hat{\mathbf{a}}_{t+k} - \mathbf{a}_{t+k} \right\|_1$$
   训练收敛判据：论文采用归一化动作平均 L1 损失降至 $< 0.01$。

2. **条件扩散对比目标（`DiffusionActionHead`）**：
   在对比实验中，OFT 在同一框架下支持 DDIM 扩散头（$T_{\text{train}}=50$，余弦调度 `squaredcos_cap_v2`）：前向加噪 $\mathbf{a}^{(\tau)} = \sqrt{\bar{\alpha}_\tau}\mathbf{a} + \sqrt{1-\bar{\alpha}_\tau}\boldsymbol{\epsilon}$，每个标量加噪动作通过 `NoisyActionProjector` 投射为 $K \cdot D$ 个 Token 替换空动作位，同时注入正弦时间步嵌入 $\mathbf{e}_\tau$，优化噪声预测 MSE 损失：
   $$\mathcal{L}_{\text{Diff}}(\theta, \phi) = \mathbb{E}_{\tau \sim \mathcal{U}(1,T),\, \boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})} \left\| \boldsymbol{\epsilon}_\phi\!\left(\tilde{\mathbf{H}}_t(\mathbf{a}^{(\tau)}, \tau)\right) - \boldsymbol{\epsilon} \right\|_2^2$$
   关键发现：虽然扩散头在 LIBERO-Long 上仅微弱领先 L1（91.1% vs 90.7%），但在 50 步推理下吞吐暴跌至 **4.2 Hz**（延迟 1.907 s），且训练收敛慢 $1.5\text{--}2\times$；即使压缩到 5 步 DDIM 也仅 35.1 Hz 且性能反跌至 90.0%。因此 OFT 选择 **L1 回归**作为默认范式。

3. **ViT 级 FiLM 语言调制（OFT+）**：
   对任务文本嵌入序列 $\mathbf{E}_L \in \mathbb{R}^{S_L \times H_{\text{LLM}}}$ 取均值 $\bar{\mathbf{e}}_L = \frac{1}{S_L}\sum_{i=1}^{S_L} \mathbf{E}_{L,i}$，在 SigLIP 与 DINOv2 的每一层 Block $l$ 中独立学习线性投影 $\gamma^{(l)} = W_\gamma^{(l)} \bar{\mathbf{e}}_L + b_\gamma^{(l)} \in \mathbb{R}^{D_{\text{ViT}}}$ 与 $\beta^{(l)} = W_\beta^{(l)} \bar{\mathbf{e}}_L + b_\beta^{(l)} \in \mathbb{R}^{D_{\text{ViT}}}$，于 Self-Attention 残差输出后、FFN 之前执行跨所有 Patch 空间共享的通道仿射变换：
   $$\mathbf{X}'^{(l)} = \mathbf{X}_{\text{attn}}^{(l)} \odot \big(\mathbf{1} + \gamma^{(l)}\big) + \beta^{(l)}$$
   采用 $(1+\gamma)$ 而非 $\gamma$ 的设计，保证了初始化接近零时等效为恒等映射，避免早期破坏预训练 ViT 表征。

---

## 4. 源码深度剖析

### 4.1 本地仓库目录结构对照

```text
open_repos/VLA/openvla/                         # 原版 OpenVLA (7B 预训练 + 微调 + HF 封装)
├── prismatic/
│   ├── vla/
│   │   ├── action_tokenizer.py                 # ActionTokenizer: 256-bin 均匀离散化与反解码
│   │   └── datasets/datasets.py                # RLDS / OXE 数据加载与动作归一化
│   ├── models/
│   │   ├── vlms/prismatic.py                   # PrismaticVLM: 双视觉编码 + Projector + Llama2
│   │   └── vlas/openvla.py                     # OpenVLA(PrismaticVLM): predict_action 自回归生成
│   ├── extern/hf/modeling_prismatic.py         # HuggingFace AutoModel 适配层
│   └── training/strategies/fsdp.py             # FSDP 大规模多机训练策略
└── vla-scripts/
    ├── train.py                                # 970k OXE 全量预训练入口
    ├── finetune.py                             # 下游 LoRA / 全参微调入口
    └── deploy.py                               # FastAPI 远程推理服务

open_repos/VLA/openvla-oft/                     # OpenVLA-OFT / OFT+ (优化微调框架)
├── pyproject.toml                              # 关键依赖: moojink/transformers-openvla-oft (双向注意力魔改)
├── prismatic/
│   ├── vla/constants.py                        # 按平台自动切换 Chunk/Action/Proprio 维度常数
│   ├── models/
│   │   ├── action_heads.py                     # L1RegressionActionHead / DiffusionActionHead / MLPResNet
│   │   ├── film_vit_wrapper.py                 # FiLMedPrismaticVisionBackbone / FiLMedVisionTransformerBlock
│   │   └── projectors.py                       # ProprioProjector / NoisyActionProjector
│   └── extern/hf/modeling_prismatic.py         # 核心前向/推理: 零嵌入替换、并行解码、扩散采样
└── vla-scripts/
    ├── finetune.py                             # run_forward_pass + LoRA + ActionHead/FiLM 联合训练
    └── merge_lora_weights_and_save.py          # LoRA 权重合并导出脚本
```

### 4.2 关键类、函数与代码链路追踪

#### (1) 原版 OpenVLA 离散化与自回归推理链路
- **`prismatic/vla/action_tokenizer.py` — `ActionTokenizer`**：
  - `__init__` 创建 `self.bins = np.linspace(-1, 1, 256)` 与 255 个 `self.bin_centers`，设定 `self.action_token_begin_idx = vocab_size - 257`（Llama 2 中为 `31743`）。
  - `__call__(action)` 执行 `np.clip` + `np.digitize` 后用 `self.tokenizer.vocab_size - discretized_action` 映射到词表末尾 256 个 Token。
  - `decode_token_ids_to_actions(action_token_ids)` 执行逆映射并 `np.clip(discretized_actions - 1, 0, 254)` 索引 `bin_centers`（修复 `digitize` 返回值域 $[1, 256]$ 相对 255 个区间中心的越界问题）。
- **`prismatic/models/vlas/openvla.py` — `OpenVLA.predict_action()`**：
  - 构造指令 Prompt `"What action should the robot take to {instruction.lower()}?"`。
  - **关键细节**：检测 `LlamaTokenizerFast` 末尾是否为特殊空 Token `29871`（`""`），若缺失则手动拼接 `29871` 以严格对齐训练分布。
  - 调用 `super(PrismaticVLM, self).generate(..., max_new_tokens=self.get_action_dim(unnorm_key))` 执行 $D=7$ 步串行自回归生成。
  - 取出末尾 $D$ 个 Token ID，经 `action_tokenizer.decode_token_ids_to_actions()` 与 `q01`/`q99` 反归一化得到连续动作。

#### (2) OpenVLA-OFT 并行解码的底层实现真相
- **双向注意力如何生效（隐藏在依赖中的关键细节）**：
  在 `openvla-oft/prismatic/` 内部搜索不到显式的 `is_causal=False` 补丁，真实实现位于 `openvla-oft/pyproject.toml` 第 48 行：
  ```toml
  "transformers @ git+https://github.com/moojink/transformers-openvla-oft.git",  # IMPORTANT: Use this fork for bidirectional attn (for parallel decoding)
  ```
  作者通过定制的 `transformers` 分支修改了 `LlamaModel` 的注意力掩码生成逻辑，将其由下三角因果掩码改为全双向掩码。
- **空动作嵌入替换与单次前向（`openvla-oft/prismatic/extern/hf/modeling_prismatic.py`）**：
  - 训练态 `PrismaticForConditionalGeneration.forward()` 中（601–636 行）：通过 `_process_action_masks(labels)` 获取当前动作与未来动作块的布尔掩码 `all_actions_mask`；在非扩散模式（L1 回归或并行离散）下，直接执行 `input_embeddings = input_embeddings * ~all_actions_mask` 将 $K \times D$ 个动作位输入嵌入清零，再由 `_build_multimodal_attention()` 拼接 `<BOS>`、视觉 Patch（+可选 Proprio Token）、语言指令与零填充动作位，一次性送入 `self.language_model(...)`。
  - 推理态 `OpenVLAForActionPrediction.predict_action()`（944–1060 行）与 `_regression_or_discrete_prediction()`（880–942 行）：
    1. 先补齐末尾空 Token `29871`，调用 `_prepare_input_for_action_prediction()` 附加 $K \times D$ 个占位 Token；
    2. 通过 `_process_vision_features(..., use_film=use_film)` 提取单/多视角视觉特征（若开启 `use_film` 则先提取纯文本嵌入传入 `FiLMedPrismaticVisionBackbone`）；
    3. 若提供 `proprio` 与 `proprio_projector`，调用 `_process_proprio_features()` 将本体 Token 拼到视觉 Patch 尾部，`NUM_PATCHES += 1`；
    4. 零化动作位嵌入并单次前向 `self.language_model(..., output_hidden_states=True)`，切片提取 `[NUM_PATCHES + NUM_PROMPT_TOKENS : + ACTION_DIM * NUM_ACTIONS_CHUNK]` 处的最后一层隐状态；
    5. 传入 `action_head.predict_action(actions_hidden_states)` 得到 `(NUM_ACTIONS_CHUNK, ACTION_DIM)` 归一化连续动作块并反归一化。

#### (3) 训练前向与动作头/FiLM 模块实现
- **`openvla-oft/vla-scripts/finetune.py` — `run_forward_pass()`**：
  - 接收 `vla`、`action_head`、`noisy_action_projector`、`proprio_projector` 及开关 `use_l1_regression` / `use_diffusion` / `use_proprio` / `use_film`。
  - 若 `use_l1_regression=True`：从 `output.hidden_states[-1][:, num_patches:-1]` 中按掩码抽取出 `(B, NUM_ACTIONS_CHUNK * ACTION_DIM, 4096)`，经 `L1RegressionActionHead.predict_action()`（在 `prismatic/models/action_heads.py` 中先 reshape 为 `(B, NUM_ACTIONS_CHUNK, ACTION_DIM * 4096)`，再送入 `MLPResNet(num_blocks=2)`），直接计算 `torch.nn.L1Loss()(ground_truth_actions, predicted_actions)`。
  - 若 `use_diffusion=True`：调用 `action_head.module.sample_noisy_actions()` 采样噪声与时间步，通过 `NoisyActionProjector` 将标量加噪动作映射到 4096 维并经 `_replace_input_embeddings()` 覆写动作槽位，最后用 `nn.functional.mse_loss(noise_pred, noise)` 优化。
- **`openvla-oft/prismatic/models/film_vit_wrapper.py` — `FiLMedPrismaticVisionBackbone`**：
  - `_wrap_vit()` 将 SigLIP（`featurizer`）与 DINOv2（`fused_featurizer`）的所有 `vit.blocks` 逐层包装为 `FiLMedVisionTransformerBlock`，并动态覆写 `vit.__class__ = FiLMedVisionTransformer` 以在 `_intermediate_layers()` 中把 `average_language_embedding = language_embeddings.mean(dim=1)` 透传给每个 Block。
  - 支持 1~3 张图像：多图时按每图 6 通道（前 3 通道给 SigLIP，后 3 通道给 DINOv2）切分，分别提取 FiLM 调制后的 Patch 后沿序列维拼接。
- **`openvla-oft/prismatic/vla/constants.py`**：
  - 通过解析 `sys.argv` 自动切换平台超参：`LIBERO`（$K=8, D=7, P=8$, `BOUNDS_Q99`）、`ALOHA`（$K=25, D=14, P=14$, `BOUNDS`）、`BRIDGE`（$K=5, D=7, P=7$, `BOUNDS_Q99`）。

---

## 5. 实验结果与关键消融

### 5.1 OpenVLA 预训练开销与跨本体开箱评测（Out-of-the-Box）

- **预训练算力与关键 Recipe**：64 × NVIDIA A100 训练 14 天（共 **21,500 A100-hours**），Batch Size 2048，恒定学习率 $2\times 10^{-5}$（无 warmup），遍历 970k 轨迹达 **27 Epochs**（论文核心发现：VLA 需远超 LLM 的 1–2 epochs，直到动作 Token 训练准确率超过 95% 真机性能才饱和）；**视觉编码器必须全程解冻微调**，且 $224\times 224$ 与 $384\times 384$ 性能无差异但快 $3\times$。
- **多平台开箱评测**：跨 29 个任务（BridgeData V2 WidowX 17 任务 × 10 trials = 170 rollouts；Google Robot 60 rollouts），OpenVLA (7B) 综合绝对成功率超越闭源 RT-2-X (55B) **+16.5%**（参数少 7×）：
  - **BridgeData V2（图 3，170 rollouts）**：OpenVLA 整体成功率 **70.6%**，大幅领先 RT-2-X（50.6%）、Octo（20.0%）、RT-1-X（18.5%）；在视觉泛化（87.0% vs 52.0%）、物理泛化（76.7% vs 26.7%）、语言接地（90.0% vs 85.0%）全面胜出，仅在互联网语义泛化上略低于 55B 的 RT-2-X（36.3% vs 38.8%，归因于 RT-2-X 更大 VLM 容量及共训练了网络图文数据）。
  - **Google Robot（图 4，60 rollouts）**：OpenVLA 整体 **85.0%** vs RT-2-X **78.3%**（分布内 88.0% vs 72.0%，OOD 82.9% vs 82.9%），均显著优于 Octo（26.7%）和 RT-1-X（33.3%）。
- **Franka 微调对比（图 5，129 rollouts）**：OpenVLA 微调平均成功率领先从头训练的 Diffusion Policy **+20.4%**（单指令窄任务 Diffusion Policy 较强，但多指令/多物体场景 OpenVLA 显著占优）。

### 5.2 OpenVLA 参数高效微调与量化消融（Paper Table 1 & Table 2）

| 微调策略（Franka-Tabletop，33 rollouts） | 成功率 (%) | 可训练参数量 (M) | 显存占用 (BS=16) |
|---|---:|---:|---:|
| Full FT（全参微调） | **69.7 ± 7.2** | 7,188.1 | 163.3 GB (2×GPU FSDP) |
| Last layer only | 30.3 ± 6.1 | 465.1 | 51.4 GB |
| Frozen vision（冻结视觉） | 47.0 ± 6.9 | 6,760.4 | 156.2 GB |
| Sandwich（视觉+词嵌入+末层） | 62.1 ± 7.9 | 914.2 | 64.0 GB |
| **LoRA ($r=32$)** | **68.2 ± 7.5** | **97.6 (1.4%)** | **59.7 GB** |
| LoRA ($r=64$) | 68.2 ± 7.8 | 195.2 | 60.5 GB |

| 推理精度（BridgeData V2，8 任务 80 rollouts） | 成功率 (%) | 显存占用 | A5000 控制频率 | 现象解释 |
|---|---:|---:|---:|---|
| `bfloat16`（默认） | 71.3 ± 4.8 | 16.8 GB | ~3–6 Hz (4090 ~6Hz) | 基准精度 |
| `int8` | 58.1 ± 5.1 | 10.2 GB | **1.2 Hz** | 量化计算开销拖慢推理，破坏 5Hz 非阻塞控制动力学 |
| **`int4`** | **71.9 ± 4.7** | **7.0 GB** | **3.0 Hz** | 访存带宽减半抵消反量化开销，显存降 >58% 且无精度损失 |

### 5.3 OpenVLA-OFT 在 LIBERO 基准的全面跃升与消融（Paper Table I & Table II）

下表汇总 LIBERO 四大套件（每套件 10 任务 × 50 轮 = 500 trials，共计 2,000 trials，过滤失败轨迹的 Modified 数据口径）与 A100 推理效率：

| 模型 / 消融变体 | 输入配置 | Spatial (%) | Object (%) | Goal (%) | Long (%) | **Average (%)** | 吞吐 (Hz) ↑ | 延迟 (s) ↓ |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Diffusion Policy (scratch) | 单图+语言 | 78.3 | 92.5 | 68.3 | 50.5 | 72.4 | — | — |
| Octo (fine-tuned) | 单图+语言 | 78.9 | 85.7 | 84.6 | 51.1 | 75.1 | — | — |
| OpenVLA (原版自回归微调) | 单图+语言 | 84.7 | 88.4 | 79.2 | 53.7 | 76.5 | 4.2 | 0.2396 |
| + Parallel Decoding (PD) | 单图+语言 | — | — | — | — | — | 15.9 (3.8×) | 0.0629 |
| + PD & Action Chunking ($K=8$) | 单图+语言 | 91.3 | 92.7 | 90.5 | 86.5 | 90.2 | 108.8 (**26×**) | 0.0735 |
| + PD&AC + Cont-Diffusion ($T_{\text{test}}=50$) | 单图+语言 | 96.9 | 98.1 | 95.5 | 91.1 | 95.4 | 4.2 | 1.9070 |
| + PD&AC + Cont-L1 (**OpenVLA-OFT**) | 单图+语言 | 96.2 | 98.3 | 96.2 | 90.7 | 95.3 | **109.7 (26.1×)** | 0.0729 |
| $\pi_0$-FAST (fine-tuned) | 主图+腕图+本体 | 96.4 | 96.8 | 88.6 | 60.2 | 85.5 | — | — |
| $\pi_0$ (fine-tuned) | 主图+腕图+本体 | 96.8 | **98.8** | 95.8 | 85.2 | 94.2 | — | — |
| **OpenVLA-OFT (完整版)** | **主图+腕图+本体** | **97.6** | 98.4 | **97.9** | **94.5** | **97.1** | **71.4** | **0.1120** |
| OpenVLA-OFT (单模型联合 4 套件) | 主图+腕图+本体 | 97.7 | 98.0 | 96.1 | 95.3 | 96.8 | 71.4 | 0.1120 |
| OpenVLA-OFT (从 Prismatic 从头微调，消融 OXE 预训练) | 主图+腕图+本体 | 94.3 | 95.2 | 91.7 | 86.5 | 91.9 | 71.4 | 0.1120 |

**关键消融结论**：
1. **PD + AC 是效率与长程任务的双料杠杆**：仅加 PD+AC 就让 LIBERO-Long 从 53.7% 暴涨至 **86.5%**（+32.8%），同时吞吐从 4.2 Hz 提至 108.8 Hz（**26×**）。
2. **连续表征再提 +5.1%**：在 PD+AC 基础上从离散切换为连续 L1 回归，平均成功率由 90.2% 升至 **95.3%**，且吞吐反而略增至 **109.7 Hz**。
3. **预训练表征仍有显著价值（Table XV）**：即使微调目标（双向并行+连续 L1）与预训练（因果自回归+离散 CE）差异巨大，去除 OXE 预训练仍导致平均成功率下降 **-5.2%**（97.1% → 91.9%），证明预训练视觉-运动先验有效迁移。

### 5.4 OpenVLA-OFT+ 真机双臂 ALOHA（25Hz）评测与 FiLM 消融（Tables III, X–XIII）

在真机双臂 ALOHA 四个高难度任务（`fold shorts`、`fold shirt`、`scoop X into bowl`、`put X into pot`，分阶段 100 分制，$K=25$，3 相机 + 14D 本体状态）上：

| 方法 | fold shorts | fold shirt | scoop X into bowl | put X into pot (ID+OOD) | 4 任务均分 | A100 吞吐 (Hz) ↑ | 延迟 (s) ↓ |
|---|---:|---:|---:|---:|---:|---:|---:|
| OpenVLA (原版, $K=1$) | — | — | — | — | — | 1.8 | 0.543 |
| ACT (from scratch) | 100.0 | 94.0 | 71.25 | 23.75 | 72.25 | **432.8** | **0.058** |
| Diffusion Policy (from scratch) | 100.0 | 100.0 | 79.17 | 30.83 | 77.50 | 267.4 | 0.090 |
| RDT-1B (fine-tuned) | 100.0 | 96.0 | 73.33 | 44.17 | 78.38 | 84.1 | 0.297 |
| $\pi_0$ (fine-tuned, JAX) | 100.0 | 100.0 | 93.33 | 42.08 | 83.85 | 291.6 | 0.086 |
| OpenVLA-OFT (无 FiLM) | — | — | **35.00** | **31.67** | — | — | — |
| **OpenVLA-OFT+ (含 FiLM)** | **100.0** | **100.0** | **100.00** | **51.25** | **87.81** | **77.9 (43×)** | **0.321** |

- **FiLM 消融极具冲击力**：在需要精确语义区分的 `scoop X into bowl` 任务上，去掉 FiLM 导致得分从 **100.0 暴跌至 35.0**，目标物体语言跟随率跌至 **33%**（等同三选一随机猜测）；加入 FiLM 后不仅完美完成任务，还使单臂预训练的 OpenVLA 超越了双臂预训练的 $\pi_0$（+3.96 分）与 RDT-1B（+9.43 分），相对从头训练的 ACT 领先 **+15.56 分**。
- **吞吐对比**：在 ALOHA 3 相机 + $K=25$ 设置下，OpenVLA-OFT+ 实现相对原版 OpenVLA（1.8 Hz）**43.3×** 加速（77.9 Hz；在论文单图设置与不同 batch/chunk 口径下最高可达 26–50× 加速），以 7.5B 参数量实现接近 1.2B RDT-1B（84.1 Hz）的推理速度。

---

## 6. 同类 VLA 横向对比表

| 维度 | **OpenVLA (7B)** | **OpenVLA-OFT+ (7.5B)** | **$\pi_0$ (3.3B)** | **Isaac GR00T N1 (2.2B)** | **SmolVLA (450M)** | **RDT-1B (1.2B)** | **Octo (93M)** |
|---|---|---|---|---|---|---|---|
| **VLM / 主干底座** | Prismatic (SigLIP+DINOv2 + Llama 2 7B) | 同 OpenVLA + FiLM 视觉调制 | PaliGemma 3B (SigLIP + Gemma 2B) | Eagle-2 VLM (1.3B) | SmolVLM-2 (SigLIP + SmolLM2, 剪层) | SigLIP + T5-XXL (冻结条件编码) | 小型 ViT/CNN + 93M Transformer (从头) |
| **动作生成范式** | 自回归 256-bin 离散 Token | **双向并行解码 + 连续 L1 回归头** | MoT 专家 + Flow Matching (10步) | 双系统：VLM + DiT Flow Matching | 轻量专家 + Flow Matching (10步) | 1.2B DiT 扩散去噪 (DDPM/DPM) | 轻量 MLP Diffusion Head |
| **动作分块 ($K$)** | $K=1$（单步） | $K=5/8/25$ | $K=50$ | $K=16$ | $K=50$ | $K=64$ | $K=4$ |
| **多视角 + 本体状态** | 不支持（仅单图） | **支持（1~3 图 + Proprio）** | 原生支持 | 原生支持（跨本体路由） | 原生支持 | 支持（3 图 + 128D 统一向量） | 支持（模块化 Tokenizer） |
| **推理频率（参考）** | ~4.2 Hz (A100) / ~6 Hz (4090) | **71–110 Hz (LIBERO) / 78 Hz (ALOHA)** | ~292 Hz (A100, JAX) | ~15–20 Hz chunk / 100Hz+ 动作 | 消费级 GPU / CPU 异步实时 | ~84 Hz (A100, 截取 $K=25$) | >50 Hz |
| **LIBERO 平均 SR** | 76.5% | **97.1%** | 94.2% ($\pi_0$) / 85.5% (FAST) | —（侧重人形/GR-1 仿真与真机） | 87.3%（论文口径） | —（侧重双臂真机/RoboTwin） | 75.1% |
| **微调成本与开源度** | LoRA 单卡 A100 10–15h；全开源 | 8×A100 LoRA；全开源（需特定 `transformers` 分支） | 1×A100/H100 (JAX/PyTorch)；全开源 | 多卡微调/LoRA；权重开源（N1.7 迭代） | 单卡消费级 GPU；全开源 | 单卡 H100；全开源 | 单卡极快微调；全开源 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **单峰 L1 回归的多模态动作平均风险**：虽然 OFT 在 LIBERO 与 ALOHA 上证明高容量 7B 主干配合 L1 回归足以匹配甚至超越 50 步扩散头，但在高度多模态（例如左右绕障概率各占 50% 的强分叉演示）任务中，确定性 L1 回归理论上仍可能预测均值轨迹，此时需切换至 Flow Matching 或扩散头。
2. **自定义 `transformers` 依赖的维护摩擦**：OFT 的双向并行解码强依赖 `moojink/transformers-openvla-oft` 魔改分支，与上游最新 `transformers` 版本及 vLLM/TensorRT-LLM 生态存在一定兼容成本。
3. **FiLM 带来的参数膨胀与微调算力门槛**：在 ALOHA 上为双 ViT 每层添加 FiLM 投影（$4096 \to D_{\text{ViT}}$）增加了 **456M** 可训练参数（总可训练参数达 853M），微调需要 8×A100/H100；且基座 OpenVLA 本身未接触过双臂与多图预训练，缺乏零样本跨构型能力。
4. **缺少历史观测与显式世界动力学建模**：OpenVLA 与 OFT 默认仅使用单步当前帧（无历史帧窗口），也未引入未来帧/深度预测等辅助目标，对强遮挡、非马尔可夫长程记忆任务仍有瓶颈。

### 7.2 实践启示
- **微调配方决定上限**：不要直接沿用预训练的自回归离散目标去做下游微调；在任何自回归 VLA 上引入 **双向并行解码 + Action Chunking + 连续 L1/Flow 头**，往往能以极低算法复杂度换取一个数量级的吞吐与成功率跃升。
- **解冻视觉与早期语言调制不可忽视**：OpenVLA 证明冻结视觉编码器会导致成功率暴跌（69.7% → 47.0%），OFT+ 进一步证明在多相机场景下必须通过 FiLM 在 ViT 内部尽早注入语言条件，否则模型会滑向视觉捷径。
- **部署优先选择 4-bit 量化而非 8-bit**：若显存受限（如 8–12GB 消费级 GPU），INT4 兼具低显存（7.0 GB）与高带宽吞吐优势，而 INT8 反而因算子开销降低控制频率并损害闭环性能。

### 7.3 完整参考文献
1. Kim, M. J., Pertsch, K., Karamcheti, S., Xiao, T., Balakrishna, A., Nair, S., Rafailov, R., Foster, E., Lam, G., Sanketi, P., Vuong, Q., Kollar, T., Burchfiel, B., Tedrake, R., Sadigh, D., Levine, S., Liang, P., & Finn, C. (2024). *OpenVLA: An Open-Source Vision-Language-Action Model*. arXiv:2406.09246 (CoRL 2024).
2. Kim, M. J., Finn, C., & Liang, P. (2025). *Fine-Tuning Vision-Language-Action Models: Optimizing Speed and Success*. arXiv:2502.19645 (RSS 2025).
3. Karamcheti, S., Nair, S., Balakrishna, A., Liang, P., Kollar, T., & Sadigh, D. (2024). *Prismatic VLMs: Investigating the Design Space of Visually-Conditioned Language Models*. ICML 2024.
4. Open X-Embodiment Collaboration et al. (2023). *Open X-Embodiment: Robotic Learning Datasets and RT-X Models*. arXiv:2310.08864.
5. Perez, E., Strub, F., De Vries, H., Dumoulin, V., & Courville, A. (2018). *FiLM: Visual Reasoning with a General Conditioning Layer*. AAAI 2018.
6. Zhao, T. Z., Kumar, V., Levine, S., & Finn, C. (2023). *Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware (ACT)*. RSS 2023.
7. Chi, C., Feng, S., Du, Y., Xu, Z., Cousineau, E., Burchfiel, B., & Song, S. (2023). *Diffusion Policy: Visuomotor Policy Learning via Action Diffusion*. RSS 2023 / IJRR.
