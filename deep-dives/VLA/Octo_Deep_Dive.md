# Octo（首个开源跨本体通用扩散机器人策略）深度技术解析

> 本文基于 RSS 2024 论文 *Octo: An Open-Source Generalist Robot Policy*（Octo Model Team, UC Berkeley / Stanford / CMU / Google DeepMind, 2024-05）与本地克隆仓库 `open_repos/VLA/octo/` 的真实 JAX/Flax 源码撰写，深入拆解其模块化多模态 Tokenizer、基于被动 Readout Token 的块级因果注意力机制、轻量级 MLP 扩散动作头以及面向新传感器/新动作空间的跨本体微调范式。

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *Octo: An Open-Source Generalist Robot Policy* |
| **arXiv / 发表** | arXiv:2405.12213（2024-05，**RSS 2024**） |
| **核心机构** | UC Berkeley, Stanford University, CMU, Google DeepMind（Dibya Ghosh, Homer Walke, Karl Pertsch, Kevin Black, Oier Mees, Chelsea Finn, Sergey Levine 等） |
| **开源仓库** | [`octo-models/octo`](https://github.com/octo-models/octo)（本地：`open_repos/VLA/octo`） |
| **GitHub Stars（2026-12）** | **1,864** |
| **参数规模** | **Octo-Small 27M**（ViT-S: 12 层, $D=384$, 6 头）；**Octo-Base 93M**（ViT-B: 12 层, $D=768$, 12 头）；另挂冻结 `t5-base` (111M) 文本编码器 |
| **预训练数据** | Open X-Embodiment 精选 **25 个数据集（`oxe_magic_soup`）**，共 **800k 条真机轨迹**（TPU v4-128 仅训 14 小时） |
| **核心定位** | **首个面向多本体开源预训练、支持任意增删观测/任务/动作空间的通用扩散策略（GRP）奠基之作** |
| **核心贡献** | 1) **块级因果注意力 + 被动 Readout Token**：将输入观测、任务条件与下游动作读出彻底解耦，支持下游微调时零破坏插入新相机/力矩传感器或替换新动作空间；2) **单次主干 + 轻量 3 层 MLP 扩散头**：仅跑一次 Transformer 主干、20 步 DDPM 去噪全在极小 MLPResNet 内完成，兼顾多模态精度与 50Hz+ 极速推理；3) **双条件统一接口**：同时支持自然语言指令与事后重标记目标图（Goal Image）；4) 单张 24GB 消费级 GPU 5 小时微调即可在 6 大新域超越从头训练与 VC-1 **+52%** |

---

## 1. 问题动机与范式定位

在 Octo（2024 年 5 月）之前，机器人预训练策略陷入两难：
1. **闭源大策略接口僵化**：RT-1-X、RT-2-X 虽然证明了跨本体训练的潜力，但它们假设下游机器人与预训练具有完全相同的输入输出接口（固定单目第三人称图像 + 7 维末端执行器增量动作），且未开源模型与微调管线。
2. **真实科研场景的“异构接口”难题**：每个实验室的新机器人往往有独特的传感器组合（如新增腕部相机、6 轴力/力矩传感器、本体关节角）和不同的控制空间（如关节位置控制而非末端增量，或双臂 14 维动作）。如果每次换传感器或动作空间都要重写网络或从头训练，通用策略就失去了“基座初始化”的意义。

Octo 的核心定位并非基于十亿级互联网 VLM，而是**“Transformer-First 的极简跨本体策略基座（<100M）”**——它以高度模块化的 `PrefixGroup / TimestepGroup / Readout Token` 抽象与轻量扩散头，确立了开源通用机器人策略（Generalist Robot Policy）的工程范式，其 OXE 数据混合配方（`oxe_magic_soup`）与 RLDS 数据管线更直接被后续 OpenVLA 等重型 VLA 继承沿用。

---

## 2. 整体架构拆解

### 2.1 Octo 模块化跨本体架构总览

![Octo 跨本体通用策略概览](../figures/octo/fig1_p1.png)
*原图来源：Octo Paper Fig. 1, PDF 第 1 页（800k OXE 轨迹预训练，支持语言/目标图双任务定义、多视角/本体灵活观测、关节/末端灵活微调）*

![Octo 模型架构与块级因果注意力](../figures/octo/fig2_p3.png)
*原图来源：Octo Paper Fig. 2, PDF 第 3 页（左：模块化任务/观测 Tokenizer + 块级因果掩码 + 被动 Readout Token；右：下游微调无缝接入新观测 Tokenizer 与新动作头）*

Octo 由三大松耦合组件构成：
1. **模块化任务与观测 Tokenizer（`octo/model/components/tokenizers.py`）**：
   - **任务 Tokenizer（Prefix）**：语言指令经冻结 `t5-base`（111M）编码为 16 个文本 Token；目标图像（Goal Image）经浅层 CNN Patch 编码（在默认配置 `ImageTokenizer` 中通过通道堆叠 `obs_stack_keys` 与 `task_stack_keys` 直接送入 `SmallStem16`）。训练时随机置空语言或目标图（Hindsight Goal Relabeling），让模型无语言标注的数据也能自监督学习。
   - **观测 Tokenizer（Timestep）**：采用 **Transformer-First** 理念，弃用重型 ResNet-50，仅用极浅卷积干（`SmallStem16`）切分 $16\times 16$ Patch：第三人称主相机（$256\times 256$）产出 **256 Token**，腕部相机（$128\times 128$）产出 **64 Token**；历史窗口 `window_size = 2` 帧；缺失相机或语言对应的 Token 直接在掩码中置零跳过。
   - **下游微调零阻力扩展**：添加新模态（如力矩传感器 `proprio`）只需注册一个新 `observation_tokenizer` 产出新 Token Group，预训练 Transformer 权重丝毫不受影响。
2. **块级因果注意力主干（`BlockTransformer` + 被动 `Readout Tokens`）**：
   序列按 `[Task Prefix | t=0 (Obs Tokens, Readout) | t=1 (Obs Tokens, Readout)]` 排布，由声明式规则 `AttentionRule` 精确控制可见性：
   - **Task Tokens（`task_*`, `timestep=-1`）**：仅互看 `task_*`，不看观测与 Readout；
   - **Observation Tokens（`obs_*`）**：看所有 `task_*` 以及当前及过去时间步（`other.timestep <= self.timestep`）的 `obs_*`（同一时间步内的主相机与腕部相机可双向交互），**绝对不看 Readout Tokens**；
   - **Readout Tokens（`readout_action`）**：输入为零向量加可学习位置编码（类似 BERT `[CLS]`），可读取所有 `task_*` 与当前/过去 `obs_*`，但**不会反向影响任何观测与任务 Token 的内部表征**！因此微调时更换新的动作头或新增 Value Readout 完全不会干扰主干计算图。
3. **轻量级条件扩散动作头（`DiffusionActionHead`）**：
   - **关键效率设计**：Transformer 主干每步控制**只跑一次前向传播**得到紧凑的 Readout 向量 $e_t$；随后的 **20 步 DDPM 迭代去噪**全部在极轻量的 **3 层残差 MLP（`MLPResNet`, `hidden_dim=256`, LayerNorm, Swish）** 中完成，一次性输出展平的 $H=4$ 步动作块（$4 \times 7 = 28$ 维）。

### 2.2 Octo 块级掩码与轻量扩散数据流图（Mermaid）

```mermaid
flowchart LR
    subgraph Tok["模块化 Tokenizers (微调可任意增删)"]
        LANG["语言指令 (max_len=16)"] --> T5["t5-base (冻结, 111M)"]
        IMG1["主相机 (256x256, 2帧历史)<br/>+ 可选 Goal Image"] --> CNN1["SmallStem16 浅CNN<br/>256 tokens/帧"]
        IMG2["腕部相机 (128x128, 2帧历史)"] --> CNN2["SmallStem16 浅CNN<br/>64 tokens/帧"]
        NEW["微调可选新模态<br/>(力矩/关节本体)"] -.->|"热插拔"| BT
        RO["Readout Action Token<br/>(零向量 + 可学习 PosEmb)"]
    end

    subgraph BT["BlockTransformer (Octo-Base 93M: 12层, 768d, 12头)"]
        direction TB
        RULE["声明式 AttentionRule 掩码:<br/>1) task_* -> 仅看 task_*<br/>2) obs_* -> 因果看 task_* & obs_*(<=t), 不看 readout<br/>3) readout_action -> 被动读取 task_* & obs_*(<=t)"]
        EMB["单次前向输出 Readout 向量 e_t (768d)"]
        RULE --> EMB
    end

    subgraph Diff["轻量级 DiffusionActionHead (仅在极小 MLP 内跑 20 步去噪)"]
        direction TB
        TIME["扩散步 k -> 可学习 FourierFeatures (32d) -> MLP"]
        SCORE["ScoreActor: concat([cond_t, e_t, x_k])<br/>-> 3-Block MLPResNet (hidden=256, Swish+LN)"]
        LOOP["20步 Cosine DDPM 反向去噪<br/>x_{k-1} = alpha*(x_k - gamma*eps + sigma*z)"]
        TIME --> SCORE --> LOOP --> ACT["连续动作块 (H=4 x D=7/14)"]
    end

    T5 --> BT
    CNN1 --> BT
    CNN2 --> BT
    RO --> BT
    EMB --> SCORE
```

---

## 3. 核心算法与数学公式

### 3.1 块级因果注意力规则形式化（`block_transformer.py`）

记每个 Token 所属组元数据为 $m = (\text{name}, t, \mathcal{R})$（前缀组 $t = -1$，观测与读出组 $t \in \{0, \dots, W-1\}$）。Token $i$ 能否关注 Token $j$ 由通配符匹配规则 `fnmatch(m_j.name, pattern)` 决定：
$$\mathcal{M}_{i,j} = \mathbb{I}\!\left[ \text{rule}(m_i, m_j) = \text{CAUSAL} \;\wedge\; t_j \le t_i \right]$$
默认规则集合为：
- $\mathcal{R}_{\text{task}} = \{\texttt{"task\_*"} \mapsto \text{CAUSAL}\}$；
- $\mathcal{R}_{\text{obs}} = \{\texttt{"task\_*"} \mapsto \text{CAUSAL},\; \texttt{"obs\_*"} \mapsto \text{CAUSAL}\}$；
- $\mathcal{R}_{\text{readout}} = \{\texttt{"task\_*"} \mapsto \text{CAUSAL},\; \texttt{"obs\_*"} \mapsto \text{CAUSAL},\; \texttt{"readout\_*"} \mapsto \text{CAUSAL}\}$。

由于 $\text{obs}$ 与 $\text{task}$ 的规则表中不包含 `readout_*`（默认回退 `AttentionRule.NEVER`），数学上严格保证 Readout Token 对主干隐藏态零写入干扰。

### 3.2 条件 DDPM 轻量扩散动作头（Paper Eq. 1 & `action_heads.py`）

将单步未来 $H=4$ 个动作展平为向量 $\mathbf{x}_0 = \text{flatten}(\mathbf{a}_{t:t+H-1}) \in \mathbb{R}^{H \cdot D}$（截断至 $[-5, 5]$），采用 Cosine Beta 调度（$K=20$ 步，$s=0.008$，见 `diffusion.py:cosine_beta_schedule`）：
1. **前向加噪与噪声预测 MSE 目标**：
   $$\mathbf{x}_k = \sqrt{\bar{\alpha}_k}\,\mathbf{x}_0 + \sqrt{1 - \bar{\alpha}_k}\,\boldsymbol{\epsilon}, \qquad k \sim \mathcal{U}\{0, \dots, 19\},\; \boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$$
   $$\mathcal{L}_{\text{Octo}}(\theta) = \mathbb{E}_{k, \boldsymbol{\epsilon}, (\tau, o, \mathbf{x}_0)} \left[ \left\| \mathbf{M}_{\text{pad}} \odot \left(\boldsymbol{\epsilon}_\theta(\mathbf{x}_k,\; \mathbf{e}_t,\; k) - \boldsymbol{\epsilon}\right) \right\|_2^2 \right]$$
   其中 `ScoreActor` 将可学习傅里叶时间特征 `FourierFeatures(k)` 经 2 层 MLP 编码后的 `cond_enc`、主干 Readout 嵌入 $\mathbf{e}_t$ 与带噪动作 $\mathbf{x}_k$ 直接拼接，送入 3 个 `MLPResNetBlock`（内部 `Dense(256*4) -> Swish -> Dense(256)` 残差连接）预测噪声 $\boldsymbol{\epsilon}_\theta$。
2. **20 步反向去噪采样（Eq. 1）**：
   从 $\mathbf{x}_K \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ 出发，迭代 $k = K-1, \dots, 0$：
   $$\mathbf{x}_{k-1} = \alpha_k^{-\frac{1}{2}} \left(\mathbf{x}_k - \frac{1 - \alpha_k}{\sqrt{1 - \bar{\alpha}_k}} \boldsymbol{\epsilon}_\theta(\mathbf{x}_k, \mathbf{e}_t, k)\right) + \sigma_k \mathbf{z}, \quad \mathbf{z} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$$

---

## 4. 源码深度剖析

### 4.1 本地仓库目录结构

```text
open_repos/VLA/octo/
├── octo/
│   ├── model/
│   │   ├── octo_model.py                       # OctoModel: HF 权重加载、推理封装 sample_actions & 输入 Spec 校验
│   │   ├── octo_module.py                      # OctoTransformer + OctoModule: 组装 Tokenizer/Readout/Heads
│   │   └── components/
│   │       ├── block_transformer.py            # AttentionRule / PrefixGroup / TimestepGroup / BlockTransformer
│   │       ├── tokenizers.py                   # ImageTokenizer / LanguageTokenizer / LowdimObsTokenizer
│   │       ├── vit_encoders.py                 # SmallStem16 浅卷积 Patch 编码器
│   │       ├── action_heads.py                 # DiffusionActionHead / ContinuousActionHead (MSE/L1) / DiscreteActionHead
│   │       └── diffusion.py                    # ScoreActor / FourierFeatures / MLPResNet / cosine_beta_schedule
│   └── data/
│       ├── oxe/oxe_dataset_mixes.py            # oxe_magic_soup 25数据集混合配方 (后续被 OpenVLA 直接沿用)
│       ├── oxe/oxe_standardization_transforms.py # 跨本体动作/夹爪对齐 (+1开, 0关)
│       └── utils/goal_relabeling.py            # Hindsight Goal Image 未来帧均匀重标记
├── scripts/
│   ├── train.py / finetune.py                  # JAX/Flax 预训练与下游微调入口
│   └── configs/octo_pretrain_config.py         # 官方预训练完整配置 (SmallStem16, t5-base, Diffusion H=4, window=2)
└── examples/
    ├── 02_finetune_new_observation_action.py   # 教科书级范例: 微调新增观测模态与动作空间
    └── 06_pytorch_oxe_dataloader.py            # 独立 PyTorch OXE 数据加载器
```

### 4.2 核心前向、训练与推理代码链路追踪

1. **序列组装与掩码生成（`octo/model/octo_module.py:OctoTransformer.__call__` → `block_transformer.py:BlockTransformer`）**：
   - 遍历 `self.task_tokenizers` 生成 `PrefixGroup`，遍历 `self.observation_tokenizers` 生成 `TimestepGroup`（自动经 `nn.Dense(token_embedding_size)` 对齐维度并叠加独立可学习位置编码）；当某数据集缺少某传感器时，Tokenizer 返回 `None` 自动跳过。
   - **可选任务重复（`repeat_task_tokens=True`，`octo_pretrain_config.py` 默认开启）**：将语言任务 Token 复制拼接到每个时间步的观测组中，强化每个时间步与语言指令的跨模态交互。
   - 生成全零 `readout_action` Token 并加上位置编码后，全部送入 `BlockTransformer`：先 `assemble_input_tokens()` 展平 `horizon` 维拼成 `(B, total_tokens, D)`，再调用 `generate_attention_mask()` 按 `TokenMetadata.should_attend_to()` 构建 `(B, 1, N, N)` 掩码并运行标准 `Transformer`，最后 `split_output_tokens()` 按组还原字典返回给 `OctoModule.heads`。
2. **扩散头训练与采样（`octo/model/components/action_heads.py:DiffusionActionHead`）**：
   - `loss()`：将 `(B, window, 4, 7)` 展平为 `(B, window, 28)` 并截断至 `[-5, 5]`；从 `[0, 20)` 随机采样整数扩散步 `time` 与高斯噪声 `noise`，加噪后调用 `self.diffusion_model(embeddings, noisy_actions, time)`（`embeddings` 为 `readout_action` 经均值池化或可选 `MAPHead` 多头注意力池化后的向量），计算带 `timestep_pad_mask & action_pad_mask` 的 MSE 损失并乘以 `action_dim` 保持量纲一致。
   - `predict_action()`：仅取滑动窗口最后一个时间步 `[:, -1]` 的 Readout 嵌入，在轻量 `ScoreActor` 内循环 20 步 DDPM 去噪返回 `(batch, 4, 7)` 动作块；支持 `embodiment_action_dim` 屏蔽无效填充维度。
3. **跨本体数据工程（`octo/data/oxe/` + `octo_pretrain_config.py`）**：
   - 采用高达 **500,000 帧的 `shuffle_buffer_size`** 帧级跨数据集混洗（论文 Appendix E 强调：若仅用 20k 小缓冲或轨迹级交替，25 个数据集的零样本性能会严重退化）；
   - 通过 `delete_and_rephrase`（以 0.5 概率使用 `rail-berkeley/OXE_paraphrases` 同义改写指令）与统一夹爪极性（`+1` 开、`0` 关）大幅增强多本体泛化。

---

## 5. 实验结果与关键消融

### 5.1 9 大真机平台（4 所高校/机构）零样本与高效微调评测

1. **零样本多机器人控制（Out-of-the-Box，WidowX / UR5 / RT-1 Robot）**：
   - 在 3 个预训练覆盖平台（WidowX BridgeV2、UR5 Tabletop、Google RT-1 Robot）的分布内但新物体位置/光照/干扰物评测中，**Octo-Base (93M) 平均成功率超越 RT-1-X (35M) +29%**，并在 WidowX 与 RT-1 Robot 上与参数大近 **600× 的闭源 RT-2-X (55B)** 表现相当。
   - **目标图 vs 语言条件**：在 WidowX 上使用目标图条件（Goal Image）比语言指令条件成功率进一步高出 **+25%**，体现多模态任务接口的价值。
2. **新域/新传感器/新动作空间高效微调（Paper Table I，6 大全新平台，各仅 ~100 条演示、单卡 A5000 <5h 微调，每域 20 trials）**：

| 目标新域（~100 demos） | 关键接口变化 | ResNet+Transformer (Scratch) | VC-1 预训练视觉表征 | **Octo-Base 微调 (Ours)** |
|---|---|---:|---:|---:|
| **Berkeley Insertion** | **新增力/力矩本体输入**（New Obs） | 10% | 5% | **70%** |
| **Stanford Coffee** | 长程咖啡机操作 | 45% | 0% | **75%** |
| **CMU Baking** | 烘焙场景操作 | 25% | 30% | **50%** |
| **Berkeley Pick-Up** | **改为关节位置控制**（New Action） | 0% | 0% | **60%** |
| **Berkeley Coke** | 新平台抓取可乐罐 | 20% | 10% | **100%** |
| **Berkeley Bimanual** | **新双臂本体 + 关节控制**（New Emb & Action） | 20% | 50% | **80%** |
| **6 域综合均值** | 统一超参（50k steps） | 20% | 15% | **72% (+52%)** |

### 5.2 核心架构、数据与目标消融（Paper Table II & Fig. 6，WidowX 40 trials）

| 消融分组 | 实验变体（均基于 Octo-Small） | WidowX 综合成功率 (%) | 核心结论 |
|---|---|---:|---|
| **基准** | **Octo-Small（完整版：ViT + Diffusion + 25 集 OXE）** | **83%** | 极简 27M 模型即可在四项任务取得 83% |
| **数据规模** | 缩减为 RT-X 11 数据集子集 | 60% (-23%) | 扩大跨本体数据集多样性（11→25 集）带来巨幅收益 |
| **数据规模** | 仅单机器人数据（BridgeData） | 43% (-40%) | 跨本体正迁移显著优于单域训练 |
| **动作头目标** | 连续动作 MSE 回归头 | 35% (-48%) | MSE 均化多模态动作，行为犹豫不决 |
| **动作头目标** | 256-bin 离散动作交叉熵头 | 18% (-65%) | 小容量非 VLM 策略中离散化精度损失严重 |
| **视觉主干** | ResNet-50 + 小 Transformer | 70% (-13%) | 大数据下 Transformer-First (Shallow CNN+ViT) 扩展性更强 |
| **模型尺度（Fig. 6）** | Tiny (10M) → Small (27M) → Base (93M) | UR5 & WidowX 单调上升 | Base 版空间感知更稳健，大幅减少提前空抓错误 |

---

## 6. 同类 VLA 横向对比表

| 维度 | **Octo-Base (93M)** | **OpenVLA (7B)** | **OpenVLA-OFT+ (7.5B)** | **$\pi_0$ (3.3B)** | **SmolVLA (450M)** | **RDT-1B (1.2B)** |
|---|---|---|---|---|---|---|
| **是否基于预训练 VLM** | **否**（从头 ViT + 冻结 T5-base） | 是（Prismatic 7B） | 是（Prismatic 7B + FiLM） | 是（PaliGemma 3B） | 是（截半 SmolVLM2） | 否（冻结 SigLIP + T5-XXL） |
| **参数规模** | **27M / 93M（最轻）** | 7.5B | 7.5B | 3.3B | 450M | 1.2B |
| **动作生成机制** | **单次主干 + 3 层 MLP DDPM (20步)** | 256-bin 自回归 | 双向并行 + L1 MLP | MoT 300M Flow (10步) | 100M 交错专家 Flow | 1.2B DiT DPM++ (5步) |
| **任务条件模态** | **语言指令 + 目标图像（双支持）** | 仅语言 | 仅语言 | 仅语言 | 仅语言 | 仅语言 |
| **增删新传感器灵活性** | **极高（原生 Readout + TokenGroup）** | 低（固定单图） | 中（需加 Projector） | 中（固定3图+32D） | 中（32D 填充） | 中（128D 静态槽位） |
| **预训练算力门槛** | **极低（TPU v4-128 仅 14h）** | 64×A100 14 天 | 复用 OpenVLA | 数万 GPU 小时 | 单/多卡社区集 200k 步 | 48×H100 1M 步 |
| **强语义 OOD 泛化** | 较弱（Bridge 复杂 OOD 20%） | 强（Bridge 70.6%） | 极强（LIBERO 97.1%） | 极强（50Hz 双臂） | 强（LIBERO 87.3%） | 强（双臂零样本） |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **缺乏互联网规模 VLM 开放世界语义先验**：由于视觉编码器与 93M 主干均只在 800k 机器人轨迹上从头训练，Octo 在面对开放词汇新物体（例如“把可乐移到 Taylor Swift 照片旁”）、复杂多物体干扰与精细语言接地测试时明显落后于互联网 VLM 底座的 VLA（在 OpenVLA 论文的强 OOD Bridge / Google Robot 评测中，Octo 仅得 20.0% / 26.7%，远低于 OpenVLA 的 70.6% / 85.0%）。
2. **仅 $H=4$ 短视野分块与较浅视觉表征**：`SmallStem16` 浅层 CNN 在小数据集从头训练时甚至弱于 ResNet，且 $H=4$ 的短动作块在 50Hz 双臂高速灵巧操作中不如 $H=25\sim 50$ 平滑。
3. **JAX/Flax 生态与早期 TFDS/RLDS 依赖**：虽然附带了独立 PyTorch 数据加载器，但模型主体深度绑定 JAX/Flax + TensorFlow Datasets，在以 PyTorch/LeRobot 为绝对主流的 2025–2026 社区中二次开发活跃度已逐渐让位于 OpenPI、LeRobot 和 GR00T。

### 7.2 实践启示
- **被动 Readout Token + 声明式块级注意力掩码仍是跨模态扩展的教科书设计**：若业务机器人需频繁接入非标准传感器（触觉阵列、力/力矩、点云 Token），直接借鉴 `BlockTransformer` + `AttentionRule` 可在不破坏预训练主干分布的前提下优雅扩展接口。
- **“主干跑一次、小扩散头迭代 20 步”在轻量策略中极具性价比**：对于百兆参数级边缘策略，无需让整个 Transformer 反复参与去噪循环，将扩散压缩至 3 层 `MLPResNet` 即可在保持 50Hz+ 推理速度的同时碾压 MSE 与离散分类头（83% vs 35% vs 18%）。
- **跨数据集训练必须重视帧级大 Shuffle Buffer**：混训数十个异构机器人数据集时，必须保证数十万帧级别的全局随机混洗，否则批次分布偏移会直接摧毁零样本泛化。

### 7.3 完整参考文献
1. Octo Model Team (Ghosh, D., Walke, H., Pertsch, K., Black, K., Mees, O., Dasari, S., Hejna, J., Kreiman, T., Doshi, R., Xu, C., Luo, J., Tan, Y. L., Chen, L. Y., Sanketi, P., Vuong, Q., Xiao, T., Sadigh, D., Finn, C., & Levine, S.). (2024). *Octo: An Open-Source Generalist Robot Policy*. RSS 2024 (arXiv:2405.12213).
2. Open X-Embodiment Collaboration et al. (2023). *Open X-Embodiment: Robotic Learning Datasets and RT-X Models*. arXiv:2310.08864.
3. Chi, C., Feng, S., Du, Y., Xu, Z., Cousineau, E., Burchfiel, B., & Song, S. (2023). *Diffusion Policy: Visuomotor Policy Learning via Action Diffusion*. RSS 2023.
4. Brohan, A., et al. (2023). *RT-2: Vision-Language-Action Models Transfer Web Knowledge to Robotic Control*. CoRL 2023 (arXiv:2307.15818).
5. Kim, M. J., et al. (2024). *OpenVLA: An Open-Source Vision-Language-Action Model*. CoRL 2024 (arXiv:2406.09246).
