# RDT-1B（Robotics Diffusion Transformer）深度技术解析

> 本文基于 ICLR 2025 论文 *RDT-1B: A Diffusion Foundation Model for Bimanual Manipulation*（Liu et al., 清华大学 TSAIL 实验室, 2024-10）与本地克隆仓库 `open_repos/VLA/RoboticsDiffusionTransformer/` 的真实源码撰写，深入拆解 1.2B 双臂扩散基础模型的架构创新、128 维物理可解释统一动作空间、交替图文条件注入（ACI）与跨 46 个数据集的百万轨迹预训练体系。

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *RDT-1B: A Diffusion Foundation Model for Bimanual Manipulation* |
| **arXiv / 发表** | arXiv:2410.07864（2024-10，**ICLR 2025**） |
| **核心机构** | 清华大学计算机系 TSAIL 实验室（Songming Liu, Lingxuan Wu, Hang Su, Jun Zhu 等） |
| **开源仓库** | [`thu-ml/RoboticsDiffusionTransformer`](https://github.com/thu-ml/RoboticsDiffusionTransformer)（本地：`open_repos/VLA/RoboticsDiffusionTransformer`） |
| **GitHub Stars（2026-12）** | **1,826** |
| **参数规模** | **1.2B**（28 层、隐藏维 2048、32 头 DiT 骨干 + 条件适配器；外挂冻结的 SigLIP 视觉编码器与 T5-XXL 语言编码器） |
| **预训练 / 微调数据** | 预训练：**46 个跨机器人数据集、1M+ 轨迹、21 TB**；微调：自采 **6,000+ 条**多任务 ALOHA 双臂轨迹 |
| **核心定位** | **首个面向双臂灵巧操作的 1B 级大规模扩散基础模型（Diffusion Foundation Model）** |
| **核心贡献** | 1) **面向物理量的 DiT 三大改造**：QKNorm + RMSNorm 防大规模预训练崩溃、非线性 MLP 解码器拟合高频动力学、交替图文条件注入（ACI）防长视觉序列淹没短文本指令；2) **128 维物理可解释统一动作空间**：为双臂关节/夹爪/末端6D位姿/速度/底盘预留固定物理槽位，打通单臂到双臂的跨本体知识迁移；3) **5 步 DPM-Solver++ 快速采样** + 64 步长动作分块 + 控制频率显式条件化；4) 实现未见物体/场景零样本泛化、1-shot 叠短裤与 5-shot 双手交接 |

---

## 1. 问题动机与范式定位

双臂操作（Bimanual Manipulation）是机器人走向家庭与工业通用任务的关键形态，但相比单臂操作存在两重本质难点：
1. **高维自由度与强多模态动作分布**：单臂通常仅 7 维动作空间，而双臂（如 ALOHA 14 维）不仅维度翻倍，更面临显著的多模态协调歧义（例如抓同一块方块可左臂先上、右臂先上或双臂协同，见 Paper Fig. 2b）。确定性回归（MSE/L1）或离散化近似极易在多模态场景下产生“动作均值坍塌”或精度不足。
2. **双臂数据极度稀缺与跨机器人负迁移**：双臂硬件与遥操作成本昂贵，单一平台通常仅有数千条轨迹（远低于基础模型所需的百万级规模）；而直接混训异构机器人数据集时，不同机器人的动作维数、坐标系与控制频率迥异，粗暴零填充容易引发严重的负迁移（Negative Transfer）。

RDT-1B 与同期基于 VLM 主干的 VLA（OpenVLA、$\pi_0$）走出了一条极具代表性的**“纯大扩散主干（Pure Scalable DiT）+ 冻结多模态编码器 + 物理统一动作空间”**技术路线：把算力和 1.2B 参数量全部押注在专门为机器人高维连续动力学定制的 DiT 去噪网络上，并通过物理槽位对齐将 46 个单臂/移动/双臂数据集（1M+ 轨迹）融为一体。

---

## 2. 整体架构拆解

### 2.1 双臂多模态挑战与 RDT-1B 总览

![RDT-1B 整体概览](../figures/rdt1b/fig1_p2.png)
*原图来源：RDT-1B Paper Fig. 1, PDF 第 2 页（46 个数据集 1M 轨迹预训练 → 6K 自采双臂微调，实现零样本泛化、1-shot/5-shot 少样本学习与精密双臂控制）*

![ALOHA 双臂系统与动作多模态示意图](../figures/rdt1b/fig2_p3.png)
*原图来源：RDT-1B Paper Fig. 2, PDF 第 3 页（左：三视角相机+双臂 ALOHA 结构；右：双臂抓取方块的强多模态轨迹分布示意）*

### 2.2 核心模块拆解

1. **多模态异构条件编码器（冻结主干 + 可训练 GELU MLP 适配器）**：
   - **视觉条件（`img_c`）**：接收 **3 路相机 × 2 帧历史（`num_cameras=3, img_history_size=2`，共 6 张图像）**——即第三人称主视角、左腕与右腕的 $t-1$ 和 $t$ 帧。使用冻结的 **SigLIP**（`img_token_dim=1152`）提取高密度视觉 Patch Token，经 2 层 GELU MLP（`img_adaptor`）投射至 2048 维，并叠加多维正弦位置编码。
   - **语言条件（`lang_c`）**：使用冻结的 **T5-XXL**（`lang_token_dim=4096`，最大长度 1024）编码自然语言指令，经 2 层 GELU MLP（`lang_adaptor`）映射至 2048 维；训练时对多模态条件施加**随机独立掩码（Stochastic Independent Masking）**，防止策略过度依赖主视角而忽视腕部细节或语言指令。
   - **低维物理输入（`x`, `freq`, `t`）**：
     - 将当前本体状态 $\mathbf{z}_t \in \mathbb{R}^{128}$ 与 $H=64$ 步带噪动作块 $\tilde{\mathbf{a}}_{t:t+63} \in \mathbb{R}^{64 \times 128}$ 分别与对应的 128 维二值有效掩码 `action_mask` 拼接为 **256 维**，经共享的 3 层 GELU MLP（`state_adaptor`）映射至 2048 维；
     - 扩散时间步 $k$ 与机器人**控制频率标量 $c$**（例如 5Hz / 25Hz / 50Hz，用于跨数据集消除速度歧义）各自经 `TimestepEmbedder`（正弦频率编码 + 2 层 SiLU MLP）投射为 1 个 Token，拼接成长度为 $1 + 1 + 1 + 64 = 67$ 的去噪主序列 `[t, freq, state, a_0, ..., a_63]`。
2. **1.2B RDT 主干（28 层 `RDTBlock`，`hidden_size=2048`, `num_heads=32`）的三大关键改造**：
   - **QKNorm + RMSNorm**：针对机器人物理量数值范围剧烈波动易导致 1B 级模型梯度爆炸的问题，在 Self-Attention 与 Cross-Attention 中全面开启 `qk_norm=True`，并将原版 DiT 的 LayerNorm 全部替换为**无中心化偏移的 `RmsNorm`**（论文指出 LayerNorm 的减均值操作会破坏时间序列对称性并引发 Attention Shift）。
   - **交替条件注入（Alternating Condition Injection, ACI）**：视觉条件（6 张图 × 729 Patch ≈ 4,374 Token）的长度远大于语言条件（几十 Token），若同层拼接注入，视觉 Token 会彻底淹没语言指令。RDT-1B 在 28 层 Block 中严格按奇偶层交替注入：`偶数层 Cross-Attention 注入 lang_c，奇数层 Cross-Attention 注入 img_c`（见 `model.py`: `conds = [lang_c, img_c]; c, mask = conds[i%2], masks[i%2]`），既避免信息压缩损失又显著提升指令遵循。
   - **非线性 MLP 最终解码器（`FinalLayer`）**：弃用原版 DiT 的单层线性输出头，改用 `RmsNorm -> Linear(2048, 2048) -> GELU -> Linear(2048, 128)`（末层零初始化）捕捉机器人高阶非线性动力学。
3. **128 维物理可解释统一动作空间（`configs/state_vec.py`）**：
   将本体状态 $\mathbf{z}_t$ 与动作 $\mathbf{a}_t$ 统一于同一个 128 维物理语义向量，各物理量占据固定槽位（单臂机器人的关节/末端自动复用右臂槽位），实现单臂→双臂零冲突迁移：
   - `[0..9]` / `[50..59]`：右臂 / 左臂关节位置（最多支持 10 DoF/臂）；
   - `[10..14]` / `[60..64]`：右夹爪 / 左夹爪关节位置（`[10]` / `[60]` 为开合度别名）；
   - `[15..29]` / `[65..79]`：右 / 左臂及夹爪关节速度；
   - `[30..38]` / `[80..88]`：右 / 左末端执行器 3D 位置 $(x,y,z)$ + 连续 6D 旋转表征；
   - `[39..44]` / `[89..94]`：右 / 左末端线速度与角速度；
   - `[100..102]`：移动底盘线速度 $(v_x, v_y)$ 与角速度 $\omega$；其余槽位保留扩展。

### 2.3 RDT-1B 架构与交替条件注入数据流图（Mermaid）

```mermaid
flowchart LR
    subgraph Cond["冻结多模态编码 + 可训练 MLP 适配器"]
        IMG["3相机 x 2帧历史 RGB<br/>(6张图像)"] --> SIGLIP["SigLIP (冻结, 1152d)"] --> I_ADP["img_adaptor (2x GELU MLP)<br/>+ img_cond_pos_embed"]
        TXT["语言指令 (最大1024 tok)"] --> T5["T5-XXL (冻结, 4096d)"] --> L_ADP["lang_adaptor (2x GELU MLP)<br/>+ lang_cond_pos_embed"]
    end

    subgraph Phys["128D 物理统一动作空间 + 控制频率"]
        ST["本体状态 z_t (128D) || mask (128D)"] --> S_ADP["state_adaptor<br/>(3x GELU MLP, 256->2048)"]
        ACT["带噪动作块 a_t^k (64x128) || mask"] --> S_ADP
        TF["扩散步 k & 控制频率 c"] --> TEMB["t_embedder & freq_embedder"]
    end

    subgraph DiT["1.2B RDT Backbone (28层, hidden=2048, 32 heads, RMSNorm + QKNorm)"]
        SEQ["主序列 [t, freq, state, a_0..a_63]<br/>长度 67 + x_pos_embed"]
        B_EVEN["偶数层 Block (0,2,...,26)<br/>Self-Attn -> Cross-Attn(lang_c) -> FFN"]
        B_ODD["奇数层 Block (1,3,...,27)<br/>Self-Attn -> Cross-Attn(img_c) -> FFN"]
        FIN["FinalLayer (RMSNorm + 2层 GELU MLP)<br/>切片后 64 个动作 Token -> x_0 预测"]
    end

    S_ADP --> SEQ
    TEMB --> SEQ
    SEQ --> B_EVEN
    L_ADP -->|"ACI 偶数层注入"| B_EVEN
    B_EVEN --> B_ODD
    I_ADP -->|"ACI 奇数层注入"| B_ODD
    B_ODD -->|"循环 14 轮 (共 28 层)"| FIN
    FIN -->|"5步 DPM-Solver++ 去噪 x action_mask"| OUT["去噪双臂动作块 (64 x 128)"]
```

---

## 3. 核心算法与数学公式

### 3.1 直接预测干净样本（$x_0$-Prediction）的条件去噪扩散

不同于原始 DDPM 预测噪声 $\boldsymbol{\epsilon}$，RDT-1B 在 `configs/base.yaml` 中将调度器配置为 **`prediction_type: sample`**（直接预测干净动作块 $\mathbf{a}_{t:t+T_a}$），配合余弦噪声调度 `squaredcos_cap_v2`（$K_{\text{train}} = 1000$）：
1. **前向加噪**：
   $$\tilde{\mathbf{a}}_{t:t+T_a}^{(k)} = \sqrt{\bar{\alpha}_k}\,\mathbf{a}_{t:t+T_a} + \sqrt{1 - \bar{\alpha}_k}\,\boldsymbol{\epsilon}, \qquad \boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I}), \quad k \sim \mathcal{U}\{0, \dots, 999\}$$
2. **扩散样本重建 MSE 损失**：
   将有效维度掩码 $\mathbf{m} \in \{0,1\}^{128}$ 拼接至输入（`[state_action, action_mask]`），使网络显式知晓当前机器人激活的物理维度；优化预测干净动作块与真值的均方误差：
   $$\mathcal{L}_{\text{RDT}}(\theta) = \mathbb{E}_{k, \boldsymbol{\epsilon}, (\ell, o_t, \mathbf{a})}\left[ \left\| f_\theta\!\left(\tilde{\mathbf{a}}_{t:t+T_a}^{(k)},\; \mathbf{z}_t,\; \mathbf{m},\; c,\; k,\; \mathbf{c}_{\text{lang}},\; \mathbf{c}_{\text{img}}\right) - \mathbf{a}_{t:t+T_a} \right\|_2^2 \right]$$
   *(源码细节：`rdt_runner.py:compute_loss` 对整段 128 维直接计算 `F.mse_loss(pred, target)`，其中无效槽位在数据预处理阶段填 0 并由输入中的 `action_mask` 提示，推理末步再乘以 `action_mask` 严格归零。)*
3. **5 步 DPM-Solver++ 高速推理（无 CFG）**：
   测试时使用 `DPMSolverMultistepScheduler` 仅迭代 **`num_inference_timesteps = 5`** 步即可从纯高斯噪声生成 64 步连续双臂轨迹。论文 Appendix F 特别记录：**不使用 Classifier-Free Guidance（CFG）**，因为实测发现 CFG 不会提升成功率反而会诱发机械臂剧烈抖动与不稳定行为。

### 3.2 交替条件注入（ACI）与 RMSNorm + QKNorm

在每一层 `RDTBlock`（$i = 0, \dots, 27$）中，给定主序列隐状态 $\mathbf{X}^{(i)} \in \mathbb{R}^{67 \times 2048}$ 与交替条件 $\mathbf{C}^{(i)} = \mathbf{c}_{\text{lang}}$（$i$ 为偶）或 $\mathbf{c}_{\text{img}}$（$i$ 为奇）：
$$\begin{aligned}
\mathbf{X}' &= \mathbf{X}^{(i)} + \text{MultiHeadAttn}_{\text{QKNorm}}\!\left(\text{RMSNorm}(\mathbf{X}^{(i)})\right), \\
\mathbf{X}'' &= \mathbf{X}' + \text{CrossAttn}_{\text{QKNorm}}\!\left(\text{RMSNorm}(\mathbf{X}'),\; \mathbf{C}^{(i)},\; \mathbf{M}^{(i)}\right), \\
\mathbf{X}^{(i+1)} &= \mathbf{X}'' + \text{MLP}_{\text{GELU}}\!\left(\text{RMSNorm}(\mathbf{X}'')\right).
\end{aligned}$$
其中 QKNorm 对每个注意力头的 $Q, K$ 施加 `RmsNorm(head_dim)`，限制注意力点积熵值，确保 28 层 1.2B 扩散模型在 `bfloat16` 下训练 1M 步不发生梯度爆炸。

---

## 4. 源码深度剖析

### 4.1 本地仓库目录结构

```text
open_repos/VLA/RoboticsDiffusionTransformer/
├── configs/
│   ├── base.yaml                       # 核心配置: 28层/2048d/32头, H=64, 3相机x2帧, DDPM 1000步->5步, sample预测
│   ├── state_vec.py                    # STATE_VEC_IDX_MAPPING: 128维物理可解释统一动作空间映射表
│   ├── pretrain_datasets.json          # 46个跨本体预训练数据集清单与采样权重 (pretrain_sample_weights.json)
│   └── zero2.json                      # DeepSpeed ZeRO-2 分布式训练配置
├── models/
│   ├── rdt/
│   │   ├── model.py                    # RDT: t/freq嵌入、多模态位置编码、28层奇偶交替注入 forward
│   │   └── blocks.py                   # RDTBlock (RmsNorm+QKNorm+CrossAttention) / TimestepEmbedder / FinalLayer
│   ├── rdt_runner.py                   # RDTRunner: 3类条件适配器 + DDPM训练(compute_loss) + DPM-Solver++ 5步推理
│   └── multimodal_encoder/             # siglip_encoder.py / t5_encoder.py (冻结视觉与语言编码器)
├── data/
│   ├── producer.py / vla_dataset.py    # 400GB+ 磁盘环形缓冲区生产者-消费者异步数据管线
│   └── preprocess_scripts/             # 50+ 个主流开源数据集(OXE/Bridge/DROID/ALOHA/Agilex等)向128D统一空间转换脚本
├── train/
│   ├── train.py                        # Accelerate + DeepSpeed 训练主循环
│   └── dataset.py / image_corrupt.py   # 在线图像扰动、本体 40dB 高斯噪声增强
└── scripts/
    ├── agilex_inference.py             # 真机双臂 Agilex/ALOHA 部署推理脚本
    └── encode_lang.py                  # T5-XXL 指令预编码脚本（微调/推理零额外显存开销）
```

### 4.2 前向、训练与推理代码链路追踪

1. **生产者-消费者磁盘缓冲数据管线（`configs/base.yaml` + `data/producer.py`）**：
   面对 21 TB / 46 个异构数据集的随机打乱难题，RDT 实现了一个独立的磁盘缓冲区（512 chunks × 512 samples，约 400GB）：`producer.py` 后台持续从各源数据集按权重采样并转译进 128D 统一空间写入缓冲块，训练消费者进程则高速随机读取并由生产者实时覆写已消费块，彻底打通跨数据集随机混排瓶颈；单条轨迹长度过滤在 $[32, 2048]$ 帧之间。
2. **训练前向链路（`models/rdt_runner.py:RDTRunner.compute_loss()`）**：
   - 随机采样 `timesteps = torch.randint(0, 1000)` 与噪声 `noise`，调用 `self.noise_scheduler.add_noise(action_gt, noise, timesteps)` 生成 `noisy_action`；
   - 沿序列维拼接当前状态与 64 步带噪动作 `state_action_traj = torch.cat([state_tokens, noisy_action], dim=1)`（长度 65），再沿特征维拼上 `action_mask`（128 → 256 维）；
   - 调用 `adapt_conditions()` 经 `lang_adaptor`、`img_adaptor`、`state_adaptor` 统一对齐至 2048 维；
   - 调用 `RDT.forward()`：前置 `t` 与 `freq` 两个 Token（总长 67），加上由 `get_multimodal_cond_pos_embed()` 构造的模态感知位置编码 `x_pos_embed`，顺序流过 28 个 `RDTBlock`（按 `i % 2` 交替注入 `lang_c` 和 `img_c`），`FinalLayer` 输出后切片 `x[:, -self.horizon:]`，与 `target = action_gt` 计算 `F.mse_loss`。
3. **推理采样链路（`RDTRunner.predict_action()` → `conditional_sample()`）**：
   - `lang_tokens` 与 `img_tokens` 及当前 `state_tokens` 仅在循环外编码投影 **1 次**；
   - 初始化标准高斯 `noisy_action` 形状 `(B, 64, 128)`，设定 `DPMSolverMultistepScheduler.set_timesteps(5)`；
   - 循环 5 步：每步将 `(noisy_action, action_mask)` 过 `state_adaptor` 后拼接在固定 `state_traj` 之后，送入 `self.model(...)` 预测干净样本，调用 `noise_scheduler_sample.step(...)` 更新 `noisy_action`；
   - 末步乘以 `action_mask` 将未激活维度严格清零后输出 64 步动作块。

---

## 5. 实验结果与关键消融

### 5.1 预训练/微调算力与真机 ALOHA 七大高难任务评测（Paper Table 3）

- **训练规格**：48 × NVIDIA H100 80GB，Batch Size $32 \times 48 = 1,536$，AdamW 恒定学习率 $10^{-4}$（500 步 warmup，BF16），预训练达 1M 步（微调从 500K 步权重出发，在 6K+ 双臂自采数据集上微调 130K 步）。
- **七大真机双臂评估维度（总计覆盖零样本未见物体、未见房间、精准指令跟随、1/5-Shot 少样本与高灵巧度控制）**：

| 任务与评测维度 | 细分指标 | ACT (%) | OpenVLA (%) | Octo (%) | RDT (scratch) (%) | **RDT-1B (ours) (%)** |
|---|---|---:|---:|---:|---:|---:|
| **Wash Cup（未见物体，24 trials）** | Seen / Unseen 1 / Unseen 2 完整成功率 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | **50.0 / 75.0 / 50.0** |
| **Pour Water（未见 3 房间，24 trials）** | Room 1 / Room 2 / Room 3 完整成功率 | 0 / 37.5 / 12.5 | 0 / 0 / 0 | 12.5 / 0 / 0 | 25.0 / 75.0 / 25.0 | **62.5 / 100.0 / 62.5** |
| **Pour Water-L-1/3 & R-2/3（未见水量指令）** | 完整成功率 (L-1/3 \| R-2/3) | N/A | 0 \| 0 | 0 \| 0 | 62.5 \| 25.0 | **100.0 \| 87.5** |
| **Pour Water 水量控制子项** | 精准倒出 1/3 \| 2/3 水量 | N/A | 0 \| 0 | 0 \| 0 | 62.5 \| 12.5 | **100.0 \| 75.0** |
| **Fold Shorts（1-Shot 新技能，25 trials）** | 仅 1 条演示学习叠短裤 | 0.0 | 0.0 | 4.0 | 40.0 | **68.0** |
| **Handover（5-Shot 新技能，25 trials）** | 仅 5 条演示学习双手交接放笔 | 0.0 | 0.0 | 0.0 | 16.0 | **40.0** |
| **Robot Dog（高灵巧，25 trials）** | 推遥控杆让机器狗走直线（完整 / 直线） | 32.0 / 32.0 | 0.0 / 0.0 | 4.0 / 0.0 | 64.0 / 32.0 | **76.0 / 48.0** |
| **全维度综合均值（Fig. 1）** | 跨 5 大泛化维度平均 | 12.2 | 1.7 | 1.6 | 34.8 | **68.2 (+33.4% 预训练增益)** |

> 特别观察：在指令跟随实验中，训练数据仅含 `"little"`, `"half"`, `"full"` 三种水量描述，从未出现 `"one-third"` 或 `"two-thirds"`，但 RDT-1B 借助 T5-XXL 语义编码与多模态预训练实现了 **100% / 75%** 的零样本定量控制。

### 5.2 核心消融实验（Paper Table 2 & Fig. 4）

| 消融变体 | Unseen Object (`Wash Cup` U2) | Unseen Scene (`Pour Water` R3) | Instruction Following (`Pour L-1/3` 水量) | 结论 |
|---|---:|---:|---:|---|
| **RDT-1B (完整版)** | **50.0%** | **62.5%** | **100.0%** | 完整扩散 + 1.2B 大容量 + 1M 预训练三者缺一不可 |
| RDT (regress，去扩散改回归) | 12.5% | 50.0% | 12.5% | 确定性回归无法捕捉双臂多模态，物体泛化与精细水量暴跌 |
| RDT (small，缩至 166M) | 37.5% | 62.5% | 25.0% | 容量不足严重损害复杂指令跟随（-75%） |
| RDT (scratch，去百万预训练) | **0.0%** | 25.0% | 62.5% | 无预训练彻底丧失未见物体泛化（综合均分 34.8% vs 68.2%） |

- **结构消融（Fig. 4）**：去掉 QKNorm & RMSNorm 导致 1.2B 预训练 Loss 剧烈震荡甚至发散；去掉非线性 MLP Decoder 导致 `Robot Dog` 精细推杆大幅下滑；去掉交替条件注入（ACI）导致语言指令被长视觉 Token 淹没，水量指令跟随显著退化。

---

## 6. 同类 VLA 横向对比表

| 维度 | **RDT-1B (1.2B)** | **$\pi_0$ (3.3B)** | **OpenVLA-OFT+ (7.5B)** | **Isaac GR00T N1.7 (3B)** | **SmolVLA (450M)** | **LingBot-VLA (4B)** |
|---|---|---|---|---|---|---|
| **架构范式** | **纯 1.2B DiT + 冻结 SigLIP/T5-XXL** | PaliGemma VLM + 300M MoT 专家 | Prismatic 7B 双向并行 + L1 MLP | Qwen3-VL System 2 + 16层 DiT | 截半 SmolVLM2 + 100M 交错专家 | Qwen2.5-VL + MoT + 深度对齐 |
| **生成建模机制** | DDPM ($x_0$ 预测) + 5 步 DPM-Solver++ | 10 步 Flow Matching | 单步并行 L1 回归 | 4 步 Flow Matching + RTC | 10 步 Flow Matching | 10 步 Flow Matching |
| **跨本体动作空间** | **128D 物理语义固定槽位** | 32D 零填充 | 按平台独立微调 | 132D Relative EEF + 32 槽 MLP | 32D 零填充 | 75D 统一双臂空间 |
| **视觉历史与控制频率** | **2 帧历史 × 3 相机 + 显式 `freq` Token** | 单帧 × 3 相机 | 单帧 × 3 相机 | 单帧多相机 | 单帧多相机 | 单帧多相机 + 深度几何先验 |
| **推理效率（ALOHA A100）** | **84.1 Hz / 297 ms**（预测 64 步，截 25 步对比） | 291.6 Hz / 86 ms (JAX) | 77.9 Hz / 321 ms | ~40 Hz (TRT) | 异步实时 | 高吞吐 chunk 推理 |
| **强项与短板** | 强双臂多模态/物理槽位对齐；缺乏端到端解冻 VLM 与开放世界推理 | 兼具 VLM 语义与高频流匹配；自研数据闭源 | 微调极简高效；单臂预训练底座 | 跨本体与边缘 TRT 部署强 | 极致轻量平民化 | 20k 小时真机+深度空间对齐 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **冻结编码器的视觉语义天花板**：为了在 1.2B DiT 上节省显存，RDT-1B 全程冻结了 SigLIP 与 T5-XXL，缺乏端到端 VLM 的图文深度联合推理能力；在第三方 OpenVLA-OFT 的实机 ALOHA 评测中（如 `scoop X into bowl`），RDT-1B 表现出偶尔过度依赖本体状态而忽略视觉反馈的倾向（例如碗未到位仍朝空处倾倒，得分 73.33 vs $\pi_0$ 93.33 / OFT+ 100.0）。
2. **仅覆盖带夹爪机械臂的 128D 静态槽位**：`state_vec.py` 针对双臂+夹爪+轮式底盘手工划分了固定索引，对于五指多自由度灵巧手（20+ DoF/手）或双足人形全身全身动力学控制，固定槽位会迅速捉襟见肘。
3. **预训练算力与数据吞吐门槛高**：48×H100 跑 1M 步 + 400GB 磁盘缓冲区属于重资产投入，且后续社区生态已逐步从纯冻结编码器 + DDPM 转向端到端 VLM + Flow Matching。

### 7.2 实践启示
- **大规模扩散策略必须配 QKNorm + RMSNorm**：在 `bfloat16` 下扩展 DiT 至十亿参数训练连续物理轨迹时，QKNorm 抑制注意力 logits 爆炸、RMSNorm 消除时间序列去中心化偏移，是极易被忽视但决定能否收敛的工程基石。
- **跨模态条件长度极度失衡时，优先使用交替注入（ACI）**：当视觉 Patch 数千而文本仅数十 Token 时，隔层交替 Cross-Attention 是一种零额外参数却立竿见影的防指令遗忘机制。
- **跨机器人混训应显式注入控制频率 $c$ 与物理掩码 $\mathbf{m}$**：将不同采样率（3Hz–50Hz）的轨迹混合训练时，传入控制频率标量嵌入能让模型区分“快动作”与“慢采样”，值得所有跨本体 VLA 借鉴。

### 7.3 完整参考文献
1. Liu, S., Wu, L., Li, B., Tan, H., Chen, H., Wang, Z., Xu, K., Su, H., & Zhu, J. (2025). *RDT-1B: A Diffusion Foundation Model for Bimanual Manipulation*. ICLR 2025 (arXiv:2410.07864).
2. Peebles, W., & Xie, S. (2023). *Scalable Diffusion Models with Transformers (DiT)*. ICCV 2023.
3. Chi, C., Feng, S., Du, Y., Xu, Z., Cousineau, E., Burchfiel, B., & Song, S. (2023). *Diffusion Policy: Visuomotor Policy Learning via Action Diffusion*. RSS 2023.
4. Lu, C., Zhou, Y., Bao, F., Chen, J., Li, C., & Zhu, J. (2022). *DPM-Solver++: Fast Solver for Guided Sampling of Diffusion Probabilistic Models*. arXiv:2211.01095.
5. Henry, A., Dachapally, P. R., Pawar, S., & Chen, Y. (2020). *Query-Key Normalization for Transformers*. Findings of EMNLP 2020.
6. Kim, M. J., Finn, C., & Liang, P. (2025). *Fine-Tuning Vision-Language-Action Models: Optimizing Speed and Success (OpenVLA-OFT)*. arXiv:2502.19645.
