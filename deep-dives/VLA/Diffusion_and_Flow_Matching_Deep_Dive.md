# Diffusion 与 Flow Matching 深度解析：从生成式数学基石到 VLA 连续动作控制与单步实时加速

> **零基础先走这里**：[从噪声到动作 · 15 个零基础双语交互实验（4 大阶段 · 含 2D 粒子流与机械臂闭环动画，中文 / EN 单文件离线）](./Diffusion_Flow_Lab.html) · [Pages 在线打开](https://hyfine.github.io/embodied-world-models-atlas/deep-dives/VLA/Diffusion_Flow_Lab.html)。先看动画、拖滑块、猜结果，再逐层展开零跳步公式推导和自测。下文的步数是示例配置，不是算法的硬性要求。

> **专题定位**：系统贯通 **Diffusion（扩散模型）** 与 **Flow Matching（流匹配）** 两大连续生成范式的数学本质、主干架构演进与具身智能 VLA / WAM 工程落地全链路。  
> **覆盖核心文献**：13 篇奠基与加速经典论文（DDPM / DDIM / Score SDE / EDM / Rectified Flow / Flow Matching / DiT / Consistency Models / Consistency Policy / Shortcut Models / MeanFlow / FPO / Drift-WAM） + 6 篇 VLA 动作生成里程碑（Diffusion Policy / Octo / RDT-1B / $\pi_0$ & $\pi_{0.5}$ / Isaac GR00T N1 / SmolVLA）。  
> **发布时间**：2026-12-23 ｜ **核心 arXiv**：[`2006.11239`](https://arxiv.org/abs/2006.11239) · [`2210.02747`](https://arxiv.org/abs/2210.02747) · [`2303.04137`](https://arxiv.org/abs/2303.04137) ｜ **所属方向**：`VLA` ｜ **术语速查**：[第 9 章：全文方法名与缩略词全称精讲词典](#9-全文方法名与缩略词全称精讲词典)

---

## 0. 一页核心结论与经典论文谱系

- **一句话主旨**：机器人绕盒子取杯，左右都可能合理。Diffusion 和 Flow Matching 学的是**如何根据画面、指令和状态，从许多可能的动作块中生成一个候选**。扩散可以学去噪，再推导采样方向；流匹配可以直接学方向。路线是否安全、来不来得及执行，还要单独检查。

### 0.1 零基础路线：先分清三只钟

| 钟 | 数的是什么 | 用例 |
|---|---|---|
| 物理时间 $j$ | 机器人记录或执行到哪一帧 | 20 Hz 下每帧 50 ms，先执行 3 帧覆盖 150 ms |
| 生成时间 $k$ 或 $t$ | **整块**动作从乱到清晰的进度 | DDPM 从 $k=T$ 退到 0；本文 FM 从 $t=0$ 走到 1；OpenPI 的时钟反过来 |
| 训练迭代 | 优化器改了多少次网络参数 | 一次迭代可让批内每个样本各抽一个噪声水平，并不需要先跑完整条采样链 |

**四阶段交互学习路线（零基础 → 数学通透 → VLA 工程落地）**：

1. **阶段一 · 零基础起跑与离散扩散**：[01 动作分布与均值坍塌](./Diffusion_Flow_Lab.html#action) → [02 马尔可夫加噪与 Linear/Cosine 日程](./Diffusion_Flow_Lab.html#markov) → [03 ELBO 证据下界与权重曲线 $w_k$](./Diffusion_Flow_Lab.html#elbo)。分清 $q$（人为设定的前向加噪规则）与 $p_\theta$（靠参数 $\theta$ 学习的反向生成规则）。读完回 §2.1。
2. **阶段二 · 微分方程 SDE / ODE 及其变体与跳步加速**：[04 微分方程 × Diffusion 直接桥梁（$\sqrt{\Delta t}$）](./Diffusion_Flow_Lab.html#bridge) → [05 SDE 七大变体与 PF-ODE](./Diffusion_Flow_Lab.html#sde) → [06 ODE 八大变体与 Euler / Heun / RK4 等 NFE 对决](./Diffusion_Flow_Lab.html#euler) → [07 千步 DDPM → DDIM 跳步动画](./Diffusion_Flow_Lab.html#skip)。彻底分清“微分方程（定义轨迹）”与“数值求解器（怎么迈步）”，步数与调用次数（NFE）分开算。读完回 §2.2–2.4。
3. **阶段三 · Flow Matching 与 Rectified Flow 极其细致深潜**：[08 2D 粒子流与实时速度场箭头动画](./Diffusion_Flow_Lab.html#flow2d) → [09 条件路径与速度标签](./Diffusion_Flow_Lab.html#pair) → [10 边缘速度场与连续性方程通量实时核算](./Diffusion_Flow_Lab.html#field) → [11 CFM 梯度等价与 $\pi_0$ Beta 时间步采样](./Diffusion_Flow_Lab.html#cfm) → [12 2D Rectified Flow 解交叉与 Reflow 拉直](./Diffusion_Flow_Lab.html#reflow)。先亲眼看见 96 颗粒子绕障分流，再回 §3.4–3.6 逐行核对 Lipman 定理 1–2 与 Reflow 证明。
4. **阶段四 · 从千步到单步竞速与 VLA 全链路闭环**：[13 五代采样算法同屏竞速台](./Diffusion_Flow_Lab.html#arena) → [14 单步核心原理（Consistency / Shortcut / MeanFlow）](./Diffusion_Flow_Lab.html#one) → [15 Action Experience → Action Expert → 可扰动杯子闭环模拟器](./Diffusion_Flow_Lab.html#expert)。彻底分清“一次网络调用”和“一帧物理控制”。回 §6 对照加速范式，再读 [Action Expert §6](./Action_Expert_Deep_Dive.md)、[OpenPI §3.1](./Pi0_OpenPI_Deep_Dive.md) 和 [SmolVLA §3.1](./LeRobot_SmolVLA_Deep_Dive.md)。

**正文内嵌 4 张零基础原理可视化总图（SVG 矢量 + 2× 超清 PNG，无需打开额外网页即可顺读）**：

| 原理总图 | 所在章节 | 核心可视化知识点 |
|---|---|---|
| **图解 ① · 马尔可夫链与 ELBO 直觉** | [§2.1 DDPM 零基础推导](#21-ddpm马尔可夫加噪简化噪声预测-loss-与训练伪代码ho-et-al-neurips-2020) | 前向一步闭式跳跃手算、为何反向 DDPM 必走 50–1000 步、ELBO 三张 KL 账单、高斯拔河后验与 $w_k$ 权重曲线 |
| **图解 ② · 微分方程与 Diffusion 直接桥梁** | [§2.3 Score SDE & 微分方程专题](#23-score-based-sde-与-probability-flow-ode-song-et-al-iclr-2021) | DDPM→VP-SDE 泰勒展开、$\sqrt{\Delta t}$ 方差守恒、SDE 七大变体轨迹、Fokker–Planck $-g^2S$ vs $-\frac{1}{2}g^2S$、Euler vs Heun |
| **图解 ③ · Flow Matching 六步全景** | [§3.5 Flow Matching 核心原理](#35-核心数学原理连续性方程lipman-定理-1-与-cfm-梯度等价定理对应-lab-08--lab-10--lab-11) | 条件直线速度标签、2D 绕障边缘速度场、连续性方程水箱通量、CFM 两条平行抛物线、前向欧拉 $N=1$ vs $10$、Rectified Flow 拉直 |
| **图解 ④ · 五代采样演进与 VLA 闭环** | [§6.0 五代采样算法演进全景](#60-从501000-步随机马尔可夫采样到1-步直出五代采样算法演进全景对应-lab-13-竞速台) | 50–1000 步 DDPM → DDIM 跳步 → 高阶 ODE → Flow/2-RF → 单步直出；切线 vs 弦几何；Action Experience → Action Expert 闭环 |

**换模型，先问这个随机变量代表什么。** [Octo](./Octo_Deep_Dive.md) 用轻量头预测动作噪声，[RDT-1B](./RDT_1B_Deep_Dive.md) 预测干净动作，[OpenVLA-OFT](./OpenVLA_and_OFT_Deep_Dive.md) 还有不迭代去噪的并行回归方案。同样的数学用在 [DIAMOND](../WM/DIAMOND_Deep_Dive.md) 可以生成未来画面；[UWM](../WAM/UWM_Unified_World_Models_Deep_Dive.md) 给画面与动作各设一只生成钟。预测画面不等于给出控制指令。
- **四个必须分清的核心维度**：
  1. **数学目标**：离散噪声预测（DDPM） → 连续得分/概率流 ODE（Score SDE / EDM） → 条件速度场回归（CFM / Rectified Flow） → 区间平均速度与自一致性映射（Consistency / Shortcut / MeanFlow）。
  2. **网络主干与条件注入**：1D Temporal U-Net + FiLM → Cross-Attention DiT + adaLN-Zero → 与 VLM 共享注意力的 **Mixture-of-Transformers (MoT)** + `adaRMSNorm`。
  3. **具身动作接口**：单步离散动作 token（RT-2 / OpenVLA） vs 连续动作块（Action Chunking，$H=16\text{–}50$）+ 滚动时域执行（Receding-Horizon Control，$T_a < T_p$）。
  4. **适用边界**：Diffusion / Flow Matching 在多模态灵巧操作（绕障、双臂叠衣、插拔）中优势显著，但并非所有控制都必须多步去噪——在低维单峰或超低延迟场景，并行 L1 回归（OpenVLA-OFT）、频域离散压缩（FAST）或单步模型可能具备更高性价比。

### 核心经典论文谱系总览

| 阶段 | 经典论文 / 方法 | 年份 / 载体 | arXiv 原始链接 | 核心数学对象与历史地位 | 本地书架位置（Workspace） |
|---|---|---|---|---|---|
| **扩散奠基** | **DDPM** (Ho et al.) | 2020 · NeurIPS | [`2006.11239`](https://arxiv.org/pdf/2006.11239) | 马尔可夫加噪与简化噪声预测 $\epsilon_\theta(x_t, t)$，确立扩散训练范式 | `papers/Diffusion_FlowMatching/200619_DDPM_...pdf` |
| **确定性跳步** | **DDIM** (Song et al.) | 2021 · ICLR | [`2010.02502`](https://arxiv.org/pdf/2010.02502) | 非马尔可夫推理族，$\eta=0$ 确定性隐式采样提速 10× | `papers/Diffusion_FlowMatching/201006_DDIM_...pdf` |
| **连续统一** | **Score-Based SDE** (Song et al.) | 2021 · ICLR | [`2011.13456`](https://arxiv.org/pdf/2011.13456) | 用 VP/VE-SDE 与 **Probability Flow ODE** 统一 DDPM 与得分匹配 | `papers/Diffusion_FlowMatching/201126_ScoreSDE_...pdf` |
| **工程预条件** | **EDM** (Karras et al.) | 2022 · NeurIPS | [`2206.00364`](https://arxiv.org/pdf/2206.00364) | 解耦噪声日程、$c_{\text{skip}}/c_{\text{out}}/c_{\text{in}}$ 预条件与 Heun 二阶求解器 | `papers/Diffusion_FlowMatching/220601_EDM_...pdf` |
| **直线流匹配** | **Rectified Flow** (Liu et al.) | 2023 · ICLR | [`2209.03003`](https://arxiv.org/pdf/2209.03003) | 线性插值 ODE 自动“解交叉（Rewiring）”+ Reflow 迭代拉直轨迹 | `papers/Diffusion_FlowMatching/220907_RectifiedFlow_...pdf` |
| **条件流匹配** | **Flow Matching / CFM** (Lipman et al.) | 2023 · ICLR | [`2210.02747`](https://arxiv.org/pdf/2210.02747) | 证明条件速度场回归与边缘流等价，确立 Gaussian OT 直线路径 | `papers/Diffusion_FlowMatching/221006_FlowMatching_...pdf` |
| **可扩展主干** | **DiT** (Peebles & Xie) | 2023 · ICCV | [`2212.09748`](https://arxiv.org/pdf/2212.09748) | 用 Transformer + **adaLN-Zero** 取代 U-Net，成为 VLA/WAM 动作头蓝本 | `papers/Diffusion_FlowMatching/221219_DiT_...pdf` |
| **具身破局** | **Diffusion Policy** (Chi et al.) | 2023 · RSS | [`2303.04137`](https://arxiv.org/pdf/2303.04137) | 首次将条件动作扩散 + 滚动时域控制引入视觉运动策略，平均提分 46.9% | `papers/EAI-3/230307_Diffusion Policy_...pdf` |
| **VLA 流匹配** | **$\pi_0$ / $\pi_{0.5}$** (Black et al.) | 2024–25 · RSS/CoRL | [`2410.24164`](https://arxiv.org/pdf/2410.24164) | PaliGemma VLM + 311M **MoT Flow Matching** 动作专家，确立现代 VLA 范式 | `papers/EAI-2/241031_π0_...pdf` |
| **具身蒸馏加速** | **Consistency Models & Consistency Policy** | 2023–24 · ICML/RSS | [`2303.01469`](https://arxiv.org/pdf/2303.01469) · [`2405.07503`](https://arxiv.org/pdf/2405.07503) | 沿 PF-ODE 强制自一致性映射，实现 1–3 步机器人高速推理（提速 10×） | `papers/Diffusion_FlowMatching/240513_ConsistencyPolicy_...pdf` |
| **单阶段步长自举** | **Shortcut Models** (Frans et al.) | 2025 · ICLR | [`2410.12557`](https://arxiv.org/pdf/2410.12557) | 以步长 $d$ 为条件，$d=0$ 做 CFM、$2d$ 拼接自举，免蒸馏单阶段少步生成 | `papers/Diffusion_FlowMatching/241016_ShortcutModels_...pdf` |
| **平均速度单步** | **MeanFlow** (Geng et al.) | 2025 · arXiv | [`2505.13447`](https://arxiv.org/pdf/2505.13447) | 建模区间平均速度 $u(z,r,t)$，由 MeanFlow Identity + JVP 原生单步生成 | `papers/Diffusion_FlowMatching/250519_MeanFlow_...pdf` |
| **流策略在线 RL** | **FPO** (Lyu et al.) | 2026 · ICRA | [`2510.09976`](https://arxiv.org/pdf/2510.09976) | 用 CFM 损失差构造无似然策略比率代理，突破流匹配 VLA 无法算 $\log\pi$ 的 RL 瓶颈 | `papers/Diffusion_FlowMatching/251011_FPO_...pdf` |
| **单步世界动作** | **Drift-WAM** (Koo et al.) | 2026-12 · arXiv | [`2612.29867`](https://arxiv.org/pdf/2612.29867) | FVA 单次前向未来特征对齐 + 逐分量漂移损失，45.5 ms/chunk 达 92.6% RoboTwin 2.0 | `papers/Diffusion_FlowMatching/261218_DriftWAM_...pdf` |

---

## 1. 整体技术架构：为什么现代 VLA 收敛到 Diffusion / Flow Matching？

### 1.1 机器人动作生成的四大核心矛盾

在真实物理操作（如桌面推杯、绕过障碍物抓取、双臂折叠衣物、柔性插拔）中，模仿学习需要建模条件分布 $p(\mathbf{A}_t \mid \mathbf{O}_t, \ell_t)$，其中 $\mathbf{A}_t = (a_t, a_{t+1}, \dots, a_{t+H-1}) \in \mathbb{R}^{H \times D}$ 是一段连续动作块。传统策略表示在以下四个维度上会依次撞墙：

1. **多模态动作分布（Multimodality）与均值坍塌**：等概率左绕、右绕时，单值 MSE 回归的条件均值可能直指障碍。逐坐标 L1 的最优解是中位数，不一定是均值；两点等权时中间整个区间都最优。
2. **高频动作自相关与离散化坍塌**：将每维动作切分为 256 个离散 bin 并用自回归预测（RT-2、原版 OpenVLA）在 3–5 Hz 低频有效，但在 20–50 Hz 高频控制下，相邻时间步动作高度相似，Next-Token Prediction 会退化为“复制上一帧动作”的平凡捷径，且串行解码 $H \times D$ 个 Token 延迟极高（例如 $50 \times 14 = 700$ 步串行解码）。
3. **隐式能量模型（IBC）的训练不稳定**：Implicit Behavioral Cloning（Florence et al., 2021）通过能量函数 $E_\theta(\mathbf{O}, \mathbf{a})$ 绕开了均值坍塌，但需要构造负样本估计配分函数 $Z(\mathbf{O})$，在高维动作序列空间中极易训练发散。
4. **动作时序一致性与高频闭环延迟**：单步预测易产生抖动与模态切换（前一帧想左绕、后一帧想右绕导致停滞），必须一次生成**连续动作块（Action Chunk）**并配合滚动时域控制，同时整个去噪/积分过程必须在 20–100 ms 内完成。

![Explicit vs Implicit vs Diffusion Policy 表示对比](../figures/diffusion_flow_matching/fig06_diffusion_policy_representations.png)
*原图来源：Chi et al., **Diffusion Policy**, [`arXiv:2303.04137v5`](https://arxiv.org/pdf/2303.04137v5#page=1), Fig. 1, PDF 第 1 页。*

> **原图解读（Fig. 1）**：左栏 (a) 展示了显式策略（标量回归 / 高斯混合 / 离散分类），难以兼顾高维连续精度与任意多模态；中栏 (b) 隐式策略（IBC）直接拟合能量曲面 $E_\theta(\mathbf{o}, \mathbf{a})$ 并求解 $\arg\min_{\mathbf{a}} E$，需要昂贵的负采样；右栏 (c) **Diffusion Policy 直接学习动作分布对数密度的梯度场（得分函数 $\nabla_{\mathbf{a}} \log p(\mathbf{a}\mid \mathbf{o}) \propto -\epsilon_\theta$）**，完全绕过配分函数估计，推理时只需沿梯度场对高斯噪声迭代去噪 $K$ 步，即可稳定收敛到圆弧状多模态流形上的某一个有效解。

### 1.2 现代 VLA 中 Diffusion / Flow Matching 的宏观系统架构

从 2023 年的 Diffusion Policy 到 2024–2026 年的 $\pi_0$ / $\pi_{0.5}$ / Isaac GR00T N1 / RDT-1B / SmolVLA / LingBot-VLA，现代连续动作 VLA 已收敛为高度清晰的**“双速 / 双专家（System 2 VLM 前缀 + System 1 生成式动作专家后缀）”**宏观架构：

![pi0 Flow Matching VLA 整体框架](../figures/diffusion_flow_matching/fig08_pi0_flow_vla_overview.png)
*原图来源：Black et al., **$\pi_0$: A Vision-Language-Action Flow Model for General Robot Control**, [`arXiv:2410.24164v4`](https://arxiv.org/pdf/2410.24164v4#page=4), Fig. 3, PDF 第 4 页。*

> **原图解读（$\pi_0$ Fig. 3）**：左侧大规模互联网多模态预训练权重初始化 VLM 骨干（如 SigLIP + Gemma 2B），编码多视角相机图像与语言指令（`"fold shirt"`）；右侧挂载轻量级 **Action Expert（~300M）**，接收本体状态 $q_t$ 与初始高斯噪声，通过条件流匹配（Flow Matching）输出 14-DoF 双臂、18-DoF 移动操作器或 7-DoF 单臂的连续动作块 $\mathbf{a}_{t:t+H}$。关键工程设计在于**分块因果注意力（Blockwise Causal Mask）**：VLM 前缀对整个去噪/积分循环仅前向计算 **1 次并缓存 KV Cache**，10 步 ODE 迭代只反复运行轻量级动作专家，从而实现 50 Hz 级灵巧控制。

```mermaid
flowchart LR
    subgraph S2["System 2 · 语义与视觉条件前缀 (每控制周期仅前向 1 次 + KV Cache)"]
        OBS["多视角 RGB / 深度观测 O_t"] --> VENC["视觉编码器<br/>(SigLIP / DINOv2 / ViT)"]
        CMD["自然语言指令 / 高层子任务 l_t"] --> VLM["预训练 VLM 骨干<br/>(PaliGemma / Eagle / Qwen2.5-VL)"]
        VENC --> VLM
        PROP["本体状态 q_t<br/>(关节角 / 末端位姿 / 夹爪)"] -.->|"连续投影或离散文本"| VLM
    end

    subgraph S1["System 1 · Diffusion / Flow Matching 动作专家 (迭代 N 步或单步直出)"]
        NOISE["初始先验噪声<br/>x_0 ~ N(0, I) ∈ R^(H×D)"] --> NET["去噪 / 速度场网络<br/>1D U-Net (FiLM) / DiT (adaLN-Zero)<br/>或 MoT Action Expert (adaRMSNorm)"]
        TIME["时间步嵌入 t (与可选步长 d / r)"] --> NET
        VLM -->|"Prefix KV Cache / Cross-Attn"| NET
        NET -->|"预测 ε_θ / v_θ / u_θ"| SOLVER["数值积分 / 单步映射<br/>DDPM / DDIM / Euler ODE / Heun / 1-Step"]
        SOLVER -->|"循环 N-1 步 (N=1..10)"| NET
    end

    subgraph CTRL["闭环执行 · 滚动时域控制 (Receding-Horizon Control)"]
        SOLVER --> CHUNK["预测连续动作块 A_t (长度 H=T_p)"]
        CHUNK --> EXEC["仅执行前 T_a 步 (或异步队列拼接)<br/>低层控制器 20–200 Hz"]
        EXEC -->|"重新采集真实观测 O_{t+T_a}"| OBS
    end
```

### 1.3 Diffusion 与 Flow Matching 动作头的五轴设计空间

在阅读任何一篇 VLA / WAM 论文的动作生成模块时，都可以迅速按以下五个正交维度拆解：

| 设计轴 | 典型工程选项 | 代表模型 | 关键权衡 |
|---|---|---|---|
| **1. 数学与损失目标** | DDPM $\epsilon$-pred / $x_0$-pred / $v$-pred vs **CFM 直线速度场 $v_\theta$** vs **单步目标**（CTM / Shortcut / MeanFlow / Drifting） | Diffusion Policy, RDT-1B (DDPM) vs $\pi_0$, GR00T N1, SmolVLA (CFM) vs Consistency Policy, Drift-WAM (1-step) | CFM 路径笔直、4–10 步即稳；单步目标最省延迟但对训练稳定性与多模态覆盖提出更高要求 |
| **2. 时间步采样分布** | 均匀分布 $U(0,1)$ vs **Beta 分布（偏重高噪声）** vs Logit-Normal | $\pi_0$/GR00T N1（Beta 采样偏重噪点端）、SD3/FLUX（Logit-Normal） | 在动作生成中，**高噪声区间决定动作模态选择（左绕还是右绕）**，加权采样显著提升决策精度 |
| **3. 动作专家主干** | 1D Temporal U-Net vs Decoder-only / Cross-Attn DiT vs **MoT 共享注意力专家** | DP-CNN (U-Net) · RDT-1B / GR00T N1 (DiT) · $\pi_0$ / $\pi_{0.5}$ / LingBot-VLA (MoT) | MoT 在每层共享联合自注意力、深度融合 VLM 细粒度视觉 Token；独立 DiT 模块解耦更易替换底座 |
| **4. 条件注入机制** | FiLM（通道缩放平移） vs Cross-Attention vs **adaLN-Zero / adaRMSNorm** | DP-CNN (FiLM) · RDT-1B (交替 Cross-Attn + adaLN) · $\pi_{0.5}$ (`adaRMSNorm`) | `adaLN-Zero` / `adaRMSNorm` 的零初始化门控让深层残差块训练极稳，已成行业事实标准 |
| **5. 采样器与后训练** | 100 步 DDPM → 10 步 DDIM/DPM-Solver → 10 步 Euler ODE → 1 步蒸馏/直训 + **在线 RL（FPO / RECAP）** | DDIM · Euler · Heun · CTM · FPO (`2510.09976`) | 模仿学习受限于示范上限，结合 FPO 等无似然 RL 后训练正在打破数据天花板 |

---

## 2. 扩散模型全景解剖：DDPM、DDIM、Score SDE 与 EDM 的网络结构、层构成、数据格式、训练与 Loss

在进入数学公式之前，先回答初学者最关心的四个工程本质问题：**Diffusion Model 的训练数据是什么格式？网络内部究竟是什么结构、由哪些层构成？输入与输出分别是什么？训练和推理究竟如何跑起来？**

---

### 2.0 工程全景：训练数据格式、精确输入/输出与底层 U-Net 逐层结构

#### （1）训练数据是什么格式？

Diffusion Model 的训练本质上是**“自监督加噪-去噪监督学习”**——不需要为每个去噪步人工标注标签，原始干净数据本身就是监督真值：

| 应用场景 | 原始训练数据格式 | 预处理与归一化（极关键！） | 条件 $c$ 的配对格式 |
|---|---|---|---|
| **经典图像扩散**（DDPM / Score SDE / EDM） | 干净图像张量 $x_0 \in \mathbb{R}^{B \times C \times H \times W}$（如 CIFAR-10 为 $3\times 32\times 32$，ImageNet 为 $3\times 256\times 256$；LDM 经冻结 VAE 压为 $4\times 32\times 32$） | 像素值 `[0, 255]` 线性缩放至 **`[-1, 1]`**（EDM 中对应 $\sigma_{\text{data}} \approx 0.5$） | 无条件为空；类条件为整数类别 ID $y$；文生图为 CLIP/T5 文本 Token 嵌入 |
| **具身 VLA 动作扩散**（Diffusion Policy / RDT-1B / Consistency Policy） | 专家遥操作轨迹切片成的**连续动作块** $x_0 = \mathbf{A}_{t:t+H} \in \mathbb{R}^{B \times H \times D}$（如 $H=16, D=7\text{–}14$；RDT-1B 为 $64\times 128$） | 逐维按训练统计量做 Min-Max 或 1%/99% 分位数归一化至 **`[-1, 1]`**（推理必须用同一份 `norm_stats` 反归一化！） | 与动作块时间对齐的观测窗口 $c = (\mathbf{O}_{t-T_o+1:t}^{\text{RGB}}, q_t^{\text{state}}, \ell_t^{\text{text}})$ |

#### （2）输入与输出分别是什么？（单步网络 vs 训练期 vs 推理期）

| 阶段 | 输入（Inputs）与张量形状 | 输出（Outputs）与张量形状 | 常见误区辨析 |
|---|---|---|---|
| **去噪神经网络单次前向**（$\epsilon_\theta / s_\theta / D_\theta$） | ① **加噪后的中间态样本** $x_t$（与干净数据同形：图像 $B\times C\times H\times W$，动作 $B\times H\times D$）<br>② **噪声时间步/水平** $t$（离散整数或连续 $\sigma \in \mathbb{R}^B$）<br>③ **可选条件** $c$（图像观测特征 + 语言 + 本体状态） | **与 $x_t$ 严格同形状的预测张量**（取决于参数化）：<br>• DDPM/DDIM：预测噪声 $\hat{\epsilon} = \epsilon_\theta(x_t, t, c)$<br>• Score SDE：预测得分 $\hat{s} = s_\theta(x_t, t, c) \approx \nabla_{x_t}\log p_t$<br>• EDM / RDT-1B：预测干净样本 $\hat{x}_0 = D_\theta(x_t; \sigma, c)$ | **去噪网络从不直接吃“纯随机噪声一步变图像”**（单步模型除外），它在每一步只负责回答“当前 $x_t$ 里混了多少噪声 / 往哪个方向走一步更干净”。 |
| **训练期（Training）** | 一批干净样本 $x_0$ + 条件 $c$；每步在线随机采样 1 个时间步 $t$ 与标准高斯噪声 $\epsilon \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ 现场合成 $x_t$ | 标量加权 MSE 损失 $\mathcal{L}(\theta)$ → 反向传播更新 $\theta$ + 更新 **EMA 权重** | **训练期没有 $T$ 步去噪循环！** 每个样本一次前向只随机抽 1 个时刻 $t$，完全并行高效。 |
| **推理期（Inference）** | 纯高斯白噪声 $x_T \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ + 实时条件 $c$ | 迭代调用同一套共享权重的去噪网络 $S$ 次（DDPM 50–1000 步 / DDIM 10–20 步 / EDM Heun 18–35 步），最终输出干净样本 $\hat{x}_0$ | 整个采样链共享**同一套网络参数 $\theta$**，靠每步传入不同的 $t$（或 $\sigma$）告知网络当前处于粗轮廓阶段还是精修细节阶段。 |

#### （3）DDPM / DDIM / Score SDE / EDM 内部究竟是什么结构？由哪些层构成？

**核心事实**：DDPM、DDIM、Score SDE 与 EDM **不是四种互不相干的网络拓扑，而是共享同一大类「时间步条件化 U-Net（后演进至 DiT）」作为底层函数逼近器**，区别在于**残差块细节、时间/条件注入层、预条件包装与数学采样器**：

![Diffusion Model 逐层完整模型架构图（DDPM / DDIM / Score SDE / EDM / 1D U-Net & DiT）](../figures/diffusion_flow_matching/diffusion_model_architecture.png)
*自绘三栏电路级总图（[打开无限放大矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/diffusion_model_architecture.svg)）：精确核验自 DDPM (`2006.11239` App. B)、DDIM (`2010.02502`)、Score SDE (`2011.13456` §4.4/App. H)、EDM (`2206.00364` §5/Table 1)、Diffusion Policy (`2303.04137`) 与 DiT (`2212.09748`) 一手论文。**中央自下而上**完整展示多尺度对称 U-Net（Encoder 下采样 → Bottleneck → Decoder 上采样 + 左侧蓝色多尺度 Skip Connections + 右外侧绿色 S 步迭代去噪环 + 可选 EDM 输入/输出预条件壳）；**左侧 A–D** 逐一放大核心 `ResBlock`（DDPM vs BigGAN `1/√2` + FIR）、`16×16` Self-Attention / Cross-Attention + CFG、时间/噪声编码器（SinCos vs Random Fourier）以及具身 VLA 两大主干变体（1D Temporal U-Net + FiLM vs DiT）；**右侧 E–H** 剖析 EDM 预条件壳电路、单步无循环训练与四大精确 Loss、四大采样器加速公式，以及图像/具身训练数据格式与工程总对照表。*

```mermaid
flowchart TB
    IN["输入：加噪样本 x_t<br/>图像 (B,C,H,W) 或 动作块 (B,H,D)"] --> STEM["Input Conv (2D 3×3 / 1D k=3)"]
    T_IN["噪声时间步 t 或 σ"] --> TEMB["Sinusoidal PE / Fourier Features<br/>→ Linear → SiLU → Linear → e_t"]
    C_IN["条件 c (视觉观测 O_t + 语言 + 本体)"] --> CEMB["条件编码器 → FiLM (scale, shift) / Cross-Attn KV"]

    subgraph ENC["编码器下采样路径 (4–6 级分辨率, 如 32→16→8→4)"]
        direction TB
        E1["Level 1: 2× ResBlock (GroupNorm → SiLU → Conv + e_t/FiLM → Dropout → Conv + Skip)"]
        E2["Downsample (Stride-2 Conv / AvgPool / FIR 抗混叠滤波)"]
        E3["Level 2 (如 16×16): 2× ResBlock + Multi-Head Self-Attention"]
        E1 --> E2 --> E3
    end

    subgraph MID["底部瓶颈层 Bottleneck (最低分辨率, 如 4×4)"]
        M1["ResBlock → Global Self-Attention → ResBlock"]
    end

    subgraph DEC["解码器上采样路径 (带 Skip Connection 通道拼接)"]
        direction TB
        D1["Upsample (Nearest/FIR + Conv) + Concat(Encoder Skip)"]
        D2["2× ResBlock (+ 16×16 Self-Attention) + e_t/FiLM 注入"]
        D1 --> D2
    end

    STEM --> E1
    E3 --> M1 --> D1
    TEMB -.->|"加性偏置或 FiLM 注入每一层 ResBlock"| E1
    TEMB -.-> M1
    TEMB -.-> D2
    CEMB -.->|"FiLM / Cross-Attention"| E3
    CEMB -.-> D2
    D2 --> OUT["Output Head: GroupNorm → SiLU → Zero-Init Conv<br/>输出同形状张量 ε_θ / s_θ / D_θ"]
```

##### 四代扩散主干网络逐层构成对照表（精确核验自原论文附录）

| 主干版本 | 对应代表论文 | 编码器 / 解码器层级 | 核心基础块（Block）内部构成 | 时间步 $t$ & 条件 $c$ 注入层 | 采样与注意力设计 |
|---|---|---|---|---|---|
| **PixelCNN++ Wide-ResNet U-Net** | **DDPM** (`2006.11239`, App. B) & **DDIM** (`2010.02502`) | 32×32 用 **4 级**（32→16→8→4）；256×256 用 **6 级**；每级 2 个残差块 | `GroupNorm → SiLU(Swish) → 3×3 Conv → (+ Time MLP) → GroupNorm → SiLU → Dropout → 3×3 Conv + Residual` | Transformer **Sinusoidal Position Embedding** → 2 层 MLP 线性投影后加到每个 ResBlock 中间特征图 | 仅在 **16×16 分辨率**与瓶颈层插入 **Self-Attention**；全时间步共享同一套权重 |
| **DDPM++ / NCSN++** | **Score SDE** (`2011.13456`, Sec. 4.4 & App. H) & **EDM** (`2206.00364`, F_θ) | 多尺度对称 U-Net；EDM 将最底层删减并加倍高分辨率层容量 | 升级为 **BigGAN 风格残差块** + **残差连接按 $1/\sqrt{2}$ 缩放**防深层方差爆炸；NCSN++ 额外引入**渐进式多尺度输入残差分支** | VP 用 Sinusoidal PE；连续 VE (NCSN++) 改用 **Random Gaussian Fourier Features** 编码连续 $\log \sigma$ | 上下采样引入 **FIR（有限脉冲响应）低通抗混叠滤波器**，显著压低 CIFAR-10 FID 至 2.45→1.79 |
| **1D Temporal U-Net (FiLM)** | **Diffusion Policy (CNN)** (`2303.04137`) & **Consistency Policy** (`2405.07503`) | 沿**动作时间维 $H$**（如 16→8→4）做 3 级 1D 卷积下/上采样 | `1D Conv(k=5) → GroupNorm → Mish/SiLU → FiLM(scale·h + shift) → 1D Conv + Residual` | 把时间步嵌入 $e_t$ 与视觉观测特征 $e_o$ 拼接后经线性层输出通道级 **`FiLM (γ, β)`** 注入每层 1D 卷积 | 无需 2D 空间注意力，局部时序卷积天然保证动作轨迹平滑 |
| **DiT (Diffusion Transformer)** | **DiT** (`2212.09748`) / **RDT-1B** / **GR00T N1** / **CogACT** | 纯 Transformer 堆叠 $N$ 层（12–28 层），彻底取消下采样/上采样 U-Net | `LN → adaLN-Zero → MHSA → (+α₁) → [可选 Cross-Attn] → LN → adaLN-Zero → 4×FFN → (+α₂)` | `adaLN-Zero` / `adaRMSNorm` 回归 6 组调制参数 + 零初始化门控（完整逐层解剖见 [`Embodied_Action_Expert_Architectures_Deep_Dive.md`](./Embodied_Action_Expert_Architectures_Deep_Dive.md) §1.5） | 全序列全局 Self-Attention，天然适配变长多视角视频与跨本体动作 Token |

---

### 2.1 DDPM：马尔可夫加噪、简化噪声预测 Loss 与训练伪代码（Ho et al., NeurIPS 2020）

![DDPM 专属模型架构全景（PixelCNN++ Wide-ResNet 2D U-Net + 马尔可夫链 + L_simple）](../figures/diffusion_flow_matching/arch_01_ddpm_unet.png)
*自绘 DDPM 专属电路结构图（[打开高清矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/arch_01_ddpm_unet.svg)）：逐层展开 4 级对称 2D U-Net、`GroupNorm+SiLU+Zero-Init Conv` ResBlock、16×16 & 4×4 Self-Attention、Sinusoidal PE、前向闭式采样、ELBO→$\mathcal{L}_{\text{simple}}$ 推导以及 $\epsilon/x_0/v$ 三种等价目标。*

![DDPM 马尔可夫前向与逆向扩散图模型](../figures/diffusion_flow_matching/fig01_ddpm_graphical_model.png)
*原图来源：Ho et al., **Denoising Diffusion Probabilistic Models**, [`arXiv:2006.11239`](https://arxiv.org/pdf/2006.11239#page=2), Fig. 2, PDF 第 2 页。*

> **原图解读（DDPM Fig. 2）**：有向图模型清晰标示了两条互逆的马尔可夫链——自右向左的**前向扩散过程 $q(x_t \mid x_{t-1})$** 无需参数，逐步向原始样本 $x_0$（在 VLA 中即真实专家动作块 $\mathbf{A}^0$）注入微小高斯噪声直至变为标准正态噪声 $x_T \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$；自左向右的**逆向去噪过程 $p_\theta(x_{t-1} \mid x_t)$** 由共享参数的 U-Net 神经网络学习，逐步还原清晰数据。

1. **前向过程与任意时刻闭式采样**：
   给定线性方差日程 $\{\beta_t\}_{t=1}^T$（原论文 $T=1000, \beta_1=10^{-4}\to\beta_T=0.02$；Diffusion Policy 常用 $T=100$ 余弦日程），令 $\alpha_t = 1 - \beta_t$，$\bar{\alpha}_t = \prod_{s=1}^t \alpha_s$：
   $$q(x_t \mid x_{t-1}) = \mathcal{N}\!\left(x_t;\, \sqrt{1-\beta_t}\, x_{t-1},\, \beta_t \mathbf{I}\right)$$
   利用高斯可加性，训练时无需逐步迭代，可直接一步采样任意噪声时刻 $t$ 的样本：
   $$x_t = \sqrt{\bar{\alpha}_t}\, x_0 + \sqrt{1 - \bar{\alpha}_t}\, \epsilon, \qquad \epsilon \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$$

2. **训练 Loss（ELBO 简化噪声预测损失）**：
   负变分下界包含先验匹配、中间反向转移 KL 和末端重建。将均值改写为噪声预测、重新加权后得到下面的简化目标（不是完整负 ELBO）：
   $$\mathcal{L}_{\text{simple}}(\theta) = \mathbb{E}_{t \sim U\{1,\dots,T\},\, x_0 \sim q,\, \epsilon \sim \mathcal{N}(\mathbf{0}, \mathbf{I})}\!\left[\left\|\epsilon - \epsilon_\theta\!\left(\sqrt{\bar{\alpha}_t} x_0 + \sqrt{1-\bar{\alpha}_t}\epsilon,\, t,\, c\right)\right\|_2^2\right]$$
   逆向采样单步公式（带随机注入项 $z \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$）：
   $$x_{t-1} = \frac{1}{\sqrt{\alpha_t}}\!\left(x_t - \frac{1 - \alpha_t}{\sqrt{1-\bar{\alpha}_t}}\, \epsilon_\theta(x_t, t, c)\right) + \sigma_t z$$

3. **DDPM 极简训练与采样 PyTorch 伪代码**：
   ```python
   # 训练单步 (无时间循环！每个 batch 随机采样 1 个 t)
   def ddpm_train_loss(unet, x0, cond, alpha_bar, T=100):
       t   = torch.randint(0, T, (x0.shape[0],), device=x0.device)
       eps = torch.randn_like(x0)                                  # 真值噪声 (B, H, D)
       ab  = alpha_bar[t].view(-1, 1, 1)
       xt  = torch.sqrt(ab) * x0 + torch.sqrt(1.0 - ab) * eps      # 一步闭式加噪
       pred_eps = unet(xt, t, cond)                                # U-Net/DiT 输出同形状预测噪声
       return F.mse_loss(pred_eps, eps)                            # L_simple

   # 推理采样 (循环 T 步，每步复用同一套 EMA 权重)
   @torch.no_grad()
   def ddpm_sample(unet, cond, shape, alpha, alpha_bar, sigma, T=100):
       x = torch.randn(shape, device=cond.device)                  # 从纯高斯噪声 x_T 出发
       for t in reversed(range(T)):
           eps_hat = unet(x, t, cond)
           mean = (x - (1 - alpha[t]) / torch.sqrt(1 - alpha_bar[t]) * eps_hat) / torch.sqrt(alpha[t])
           x = mean + (sigma[t] * torch.randn_like(x) if t > 0 else 0.0)
       return x                                                    # 还原干净样本 x_0
   ```

4. **三种等价预测目标（机器人工程必知）**：
   已知 $x_t = \sqrt{\bar{\alpha}_t}x_0 + \sqrt{1-\bar{\alpha}_t}\epsilon$，预测以下三者在代数上可互相转换，但在动作空间中的数值表现截然不同：
   - **$\epsilon$-prediction**（预测噪声）：从噪声估计反推 $x_0$ 时，误差放大倍数为 $\sqrt{(1-\bar\alpha_t)/\bar\alpha_t}$，在高噪声端尤其大。
   - **$x_0$-prediction**（直接预测干净动作块，又叫 `sample` prediction）：**RDT-1B** 明确采用 $x_0$-prediction，因为机器人动作维度低（$D=7\text{–}128$）且物理范围有界，直接预测目标动作轨迹比预测高频白噪声更易保持平滑与低方差。
   - **$v$-prediction**（Salimans & Ho, 2022，$v_t = \sqrt{\bar{\alpha}_t}\epsilon - \sqrt{1-\bar{\alpha}_t}x_0$）：在极高/极低信噪比两端均保持信噪比平衡，广泛用于视频扩散世界模型。

---

#### 零基础完整数学推导：从马尔可夫采样 → ELBO 证据下界 → 贝叶斯高斯后验 → $\mathcal{L}_{\text{simple}}$（对应 [Lab 02](./Diffusion_Flow_Lab.html#markov) & [Lab 03](./Diffusion_Flow_Lab.html#elbo)）

![马尔可夫链加噪/去噪与 ELBO 证据下界零基础可视化图解](../figures/diffusion_flow_matching/visual_01_markov_elbo_intuition.png)
*自绘原理图解 ①（[打开无限放大矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/visual_01_markov_elbo_intuition.svg)）：四联图直观拆解 **Part A** 前向马尔可夫加噪与一步闭式跳跃手算、**Part B** 反向大步双峰撞盒 vs 微小步单高斯近似、**Part C** ELBO“保底分数线”与贝叶斯高斯拔河后验 $\tilde{\mu}_k$、**Part D** 原始 ELBO 偏态权重 $w_k$ 曲线与 $\mathcal{L}_{\text{simple}}$ 平权洞见。*

> **先用白话搞懂两个名词再看公式**：
> - **什么是“马尔可夫采样（Markov Sampling）”？** 想象跳格子游戏——下一步往哪跳**只看当前站在哪一格 $x_{k-1}$，完全忘记之前是怎么走过来的**，这就是马尔可夫性 $q(x_k \mid x_{0:k-1}) = q(x_k \mid x_{k-1})$。前向加噪是给动作一点点掺沙子，反向去噪是从沙堆里一粒粒挑出动作。
> - **手算一次一步闭式加噪（见图解 ① Part A）**：设真实动作 $x_0 = +2.0$（右绕），随机抽到标准噪声 $\epsilon = -0.5$，某时刻累积保留率 $\bar\alpha_k = 0.36$，则 $x_k = \sqrt{0.36}\times(+2.0) + \sqrt{1-0.36}\times(-0.5) = 0.6\times 2.0 + 0.8\times(-0.5) = +0.80$。注意 $0.6^2 + 0.8^2 = 1.00$，这意味着无论加噪到第几步，信号与噪声的总方差始终守恒，绝不爆炸！
> - **什么是“ELBO（证据下界）”？** 我们想让模型给真实专家动作 $x_0$ 打出最高概率 $\log p_\theta(x_0)$，但要把所有可能的中间去噪路径积分求和根本算不动；ELBO 就像一条**可以精确计算、且严格不高于真实分数的“保底分数线”**（$\log p_\theta(x_0) \ge \text{ELBO}$），不断把保底分数线往上推，就能稳定把真实似然顶上去！

1. **为什么前向马尔可夫能“一步跳到第 $k$ 格”，反向 DDPM 却被迫走 50–1000 步？（见图解 ① Part B）**
   - **前向一步闭式归纳**：把 $x_1 = \sqrt{\alpha_1}x_0 + \sqrt{\beta_1}z_1$ 代入 $x_2 = \sqrt{\alpha_2}x_1 + \sqrt{\beta_2}z_2$，两个独立高斯的方差直接相加：$\alpha_2\beta_1 + \beta_2 = \alpha_2(1-\alpha_1)+(1-\alpha_2)=1-\alpha_2\alpha_1=1-\bar\alpha_2$，故可用单个 $\epsilon\sim\mathcal{N}(\mathbf{0},\mathbf{I})$ 合并；数学归纳到任意 $k$ 即得 $x_k = \sqrt{\bar\alpha_k}x_0 + \sqrt{1-\bar\alpha_k}\epsilon$。
   - **反向为何不能一步跳回**：推理时**不知道干净样本 $x_0$**！当步子很大时，真实反向分布 $q(x_{k-1}\mid x_k)$ 是严重的多峰分布（既可能左绕 $-2$ 也可能右绕 $+2$），单个高斯分布只能画一个山包，强行拟合必然把均值压在正中 $x=0$（直接撞上障碍盒！）；只有当每一步的噪声增量极小（$\beta_k \to 0$）时，Feller（1949）定理保证反向转移才局部近似单高斯——这就是原始 DDPM 必须走 50–1000 步随机马尔可夫采样的数学根源。

2. **第 1 步 · Jensen 不等式推出 ELBO（Evidence Lower Bound，证据下界，见图解 ① Part C）**：
   训练想最大化真实动作的对数似然 $\log p_\theta(x_0) = \log \int p_\theta(x_{0:T})\,\mathrm{d}x_{1:T}$，但对所有中间噪声路径积分算不出来。乘除已知前向链 $q(x_{1:T}\mid x_0)$，利用对数函数的凹性（Jensen 不等式 $\log\mathbb{E}[Y] \ge \mathbb{E}[\log Y]$）：
   $$\log p_\theta(x_0) = \log \mathbb{E}_{q(x_{1:T}\mid x_0)}\!\left[\frac{p_\theta(x_{0:T})}{q(x_{1:T}\mid x_0)}\right] \ge \mathbb{E}_{q(x_{1:T}\mid x_0)}\!\left[\log \frac{p_\theta(x_{0:T})}{q(x_{1:T}\mid x_0)}\right] \triangleq \text{ELBO}$$
   最小化负 ELBO 并按反向条件概率分解联合分布（Ho et al., App. A），得到**三张可读的 KL 账单**：
   $$-\text{ELBO} = \underbrace{D_{\text{KL}}\!\big(q(x_T\mid x_0)\,\|\,p(x_T)\big)}_{L_T\text{：无参数常数}} + \sum_{k=2}^{T}\underbrace{\mathbb{E}_{q}\!\Big[D_{\text{KL}}\!\big(q(x_{k-1}\mid x_k, x_0)\,\|\,p_\theta(x_{k-1}\mid x_k)\big)\Big]}_{L_{k-1}\text{：逐步去噪监督项}} - \underbrace{\mathbb{E}_q\!\big[\log p_\theta(x_0\mid x_1)\big]}_{L_0\text{：末端一步重建}}$$

3. **第 2 步 · 贝叶斯公式 + 配方法精确解出真实高斯后验 $q(x_{k-1}\mid x_k, x_0)$（“拔河中心” $\tilde{\mu}_k$）**：
   训练期我们手里有示范答案 $x_0$！此时上一步 $x_{k-1}$ 既要离当前噪点 $x_k$ 不太远，又要受真值答案 $x_0$ 牵引——就像**$x_k$ 和 $x_0$ 之间的一场加权拔河**，绳结停住的位置就是解析后验均值 $\tilde{\mu}_k$。令 $y = x_{k-1}$（$k\ge 2$），由马尔可夫性与贝叶斯公式 $q(y\mid x_k,x_0) \propto q(x_k\mid y)\,q(y\mid x_0)$，省略与 $y$ 无关的常数 $C$：
   $$-2\log q(y\mid x_k,x_0) = \frac{\|x_k-\sqrt{\alpha_k}\,y\|^2}{\beta_k} + \frac{\|y-\sqrt{\bar\alpha_{k-1}}\,x_0\|^2}{1-\bar\alpha_{k-1}} + C$$
   把两个平方展开，整理 $y$ 的二次项系数 $\frac{\alpha_k}{\beta_k}+\frac{1}{1-\bar\alpha_{k-1}} = \frac{\alpha_k(1-\bar\alpha_{k-1})+\beta_k}{\beta_k(1-\bar\alpha_{k-1})} = \frac{1-\bar\alpha_k}{\beta_k(1-\bar\alpha_{k-1})}$（这就是后验方差的倒数 $1/\tilde\beta_k$！），再对一次项配方即得解析后验分布 $q(x_{k-1}\mid x_k, x_0) = \mathcal{N}(\tilde\mu_k,\, \tilde\beta_k \mathbf{I})$：
   $$\tilde\beta_k = \frac{1-\bar\alpha_{k-1}}{1-\bar\alpha_k}\beta_k, \qquad \tilde\mu_k(x_k, x_0) = \tilde\beta_k\!\left(\frac{\sqrt{\alpha_k}}{\beta_k}x_k + \frac{\sqrt{\bar\alpha_{k-1}}}{1-\bar\alpha_{k-1}}x_0\right)$$

4. **第 3 步 · 用 $\epsilon$ 消去未知的 $x_0$，推导出权重 $w_k$ 与 $\mathcal{L}_{\text{simple}}$**：
   把前向闭式公式反解出的 $x_0 = \frac{1}{\sqrt{\bar\alpha_k}}\!\left(x_k - \sqrt{1-\bar\alpha_k}\,\epsilon\right)$ 代入 $\tilde\mu_k$，通分约去后化简到极致：
   $$\tilde\mu_k(x_k, \epsilon) = \frac{1}{\sqrt{\alpha_k}}\!\left(x_k - \frac{\beta_k}{\sqrt{1-\bar\alpha_k}}\,\epsilon\right)$$
   设模型反向分布均值采用完全相同的结构 $\mu_\theta(x_k,k,c)=\frac{1}{\sqrt{\alpha_k}}\!\left(x_k - \frac{\beta_k}{\sqrt{1-\bar\alpha_k}}\epsilon_\theta(x_k,k,c)\right)$、固定方差为 $\sigma_k^2$，则两同方差高斯之间的 KL 散度（仅含均值差项）严格化为：
   $$L_{k-1}^{\text{mean}} = \frac{\|\tilde\mu_k - \mu_\theta\|^2}{2\sigma_k^2} = \underbrace{\frac{\beta_k^2}{2\sigma_k^2\alpha_k(1-\bar\alpha_k)}}_{w_k}\,\left\|\epsilon - \epsilon_\theta(x_k, k, c)\right\|_2^2$$
   **关键工程洞见**（见 [ELBO 交互权重曲线](./Diffusion_Flow_Lab.html#elbo)）：当 $k$ 很小时 $(1-\bar\alpha_k)\to 0$，导致 $w_k$ 比大 $k$ 暴涨 **10× 以上**——原始 ELBO 把绝大部分梯度都砸在了肉眼几乎看不出噪声的微调步上！Ho et al. 果断**删去偏态权重 $w_k$**（令所有时刻平权为 1），既大幅简化了实现，又让网络把容量倾斜给决定动作模态与全局结构的中高噪声步，这便是 $\mathcal{L}_{\text{simple}}$！（$k=1$ 单独处理重建项，不除以零。）

### 2.2 DDIM：零重训、共享 DDPM 结构与 Loss 的确定性跳步加速（Song et al., ICLR 2021）

![DDIM 专属模型架构全景（共享 DDPM 权重 + 非马尔可夫确定性跳步 + DDIM Inversion）](../figures/diffusion_flow_matching/arch_02_ddim.png)
*自绘 DDIM 专属电路结构图（[打开高清矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/arch_02_ddim.svg)）：完整展示三分支确定性跳步更新电路（$\hat{x}_0$ 终点投影 + 确定性指向 + $\eta=0$ 随机项归零）、100% 复用 DDPM 权重原理、非马尔可夫图模型对比、ODE 连续极限、DDIM Inversion 双向编码以及 12 行核心 PyTorch 代码。*

> **核心辨析**：**DDIM 并不是一种新网络结构，也不是新训练 Loss！** 它直接加载用 DDPM $\mathcal{L}_{\text{simple}}$ 训好的 **100% 相同 U-Net/DiT 权重**，只修改了推理阶段的采样公式。

逐格 DDPM 慢在每一步只定义了相邻转移；马尔可夫性本身不禁止跳步。[DDIM](https://arxiv.org/pdf/2010.02502) 利用简化训练目标只需单时刻边缘 $q(x_t\mid x_0)$ 的性质，构造共享这些边缘的非马尔可夫前向过程，在稀疏子序列 $\tau = [\tau_1, \dots, \tau_S]$ 上更新：
$$x_{\tau_{i-1}} = \sqrt{\bar{\alpha}_{\tau_{i-1}}}\,\underbrace{\left(\frac{x_{\tau_i} - \sqrt{1-\bar{\alpha}_{\tau_i}}\,\epsilon_\theta(x_{\tau_i}, \tau_i, c)}{\sqrt{\bar{\alpha}_{\tau_i}}}\right)}_{\text{预测干净样本 } \hat{x}_0} + \underbrace{\sqrt{1 - \bar{\alpha}_{\tau_{i-1}} - \sigma_{\tau_i}^2}\,\epsilon_\theta(x_{\tau_i}, \tau_i, c)}_{\text{指向 } x_{\tau_i} \text{ 的确定性方向}} + \sigma_{\tau_i} z$$

- 从 $k$ 跳到 $s<k$ 时，$\sigma^2=\eta^2\frac{1-\bar\alpha_s}{1-\bar\alpha_k}(1-\bar\alpha_k/\bar\alpha_s)$。当 $\eta=1$ 且逐格走，才回到采用 $\tilde\beta_k$ 的 DDPM。
- 当 $\eta=0$ 时，给定初始噪声、条件与确定性网络，后续轨迹确定。跳到 $s=0$ 仅剩 $\hat x_0$；高噪声处直接这样跳可能得到多个模态之间的均值。用 [Lab 07 DDPM→DDIM 实验](./Diffusion_Flow_Lab.html#skip) 比较 1、10、50 步，不要把某一任务的可用步数当成质量保证。

---

### 2.3 Score-Based SDE 与 Probability Flow ODE（Song et al., ICLR 2021）

![Score-Based SDE 专属模型架构全景（DDPM++/NCSN++ + BigGAN/FIR + Fourier Features + PC/PF-ODE）](../figures/diffusion_flow_matching/arch_03_score_sde_ncsnpp.png)
*自绘 Score-Based SDE 专属电路结构图（[打开高清矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/arch_03_score_sde_ncsnpp.svg)）：逐层拆解 **NCSN++ / DDPM++** 增强 U-Net（BigGAN 残差块 + FIR 抗混叠 + $1/\sqrt{2}$ 缩放 + 右侧渐进式多尺度输入金字塔）、Random Gaussian Fourier Features、VP/VE/sub-VP 三大连续 SDE、Weighted DSM 损失、Predictor-Corrector vs PF-ODE 与零重训条件控制。*

![Score-Based SDE 前向 SDE、逆向 SDE 与概率流 ODE 统一视图](../figures/diffusion_flow_matching/fig02_score_sde_overview.png)
*原图来源：Song et al., **Score-Based Generative Modeling through Stochastic Differential Equations**, [`arXiv:2011.13456`](https://arxiv.org/pdf/2011.13456#page=4), Fig. 2, PDF 第 4 页。*

> **原图解读（Score SDE Fig. 2）**：这是连接整个扩散与流匹配理论的“总枢纽图”。从左侧复杂数据分布 $p_0(x)$ 到右侧高斯先验 $p_T(x)$ 的加噪过程是**前向随机微分方程（Forward SDE）**；只需用连续时间得分网络 $s_\theta(x_t, t) \approx \nabla_x \log p_t(x)$（对应 **DDPM++** 或 **NCSN++** U-Net 结构，注意 $\epsilon_\theta \approx -\sigma_t s_\theta$），就可以沿**逆向 SDE**（Predictor-Corrector 采样器）随机采样，或沿共享相同边缘密度 $p_t(x)$ 的**确定性概率流 ODE（PF-ODE）**平滑积分回数据分布。

1. **连续时间前向 SDE 与 PF-ODE**：
   $$\text{Forward SDE: } \mathrm{d}x = f(x, t)\,\mathrm{d}t + g(t)\,\mathrm{d}w \qquad \Longrightarrow \qquad \text{PF-ODE: } \mathrm{d}x = \left[f(x, t) - \frac{1}{2}g(t)^2 \nabla_x \log p_t(x)\right]\mathrm{d}t$$
   其中 DDPM 对应 **VP-SDE**（$f=-\frac{1}{2}\beta(t)x, g=\sqrt{\beta(t)}$），SMLD 对应 **VE-SDE**（$f=0, g=\sqrt{\frac{\mathrm{d}[\sigma^2(t)]}{\mathrm{d}t}}$）。
2. **连续时间训练 Loss（加权去噪得分匹配，Weighted DSM）**：
   从连续区间 $t \sim \mathcal{U}(0, T]$ 均匀采样时间步，由转移核 $p_{0t}(x_t \mid x_0) = \mathcal{N}(x_t; \mu_t x_0, \sigma_t^2 \mathbf{I})$ 直接采样 $x_t$，最小化：
   $$\mathcal{L}_{\text{DSM}}(\theta) = \mathbb{E}_{t \sim \mathcal{U}(0, T],\, x_0 \sim p_0,\, x_t \sim p_{0t}(\cdot\mid x_0)}\!\left[\lambda(t)\,\left\|s_\theta(x_t, t) - \nabla_{x_t}\log p_{0t}(x_t \mid x_0)\right\|_2^2\right]$$
   因高斯核对数梯度有解析解 $\nabla_{x_t}\log p_{0t}(x_t\mid x_0) = -\frac{x_t - \mu_t x_0}{\sigma_t^2} = -\frac{\epsilon}{\sigma_t}$，令权重 $\lambda(t) \propto \sigma_t^2$ 即自然等价回 DDPM 的稳定量级回归！
3. **为什么 PF-ODE 对 VLA 和后续 Flow Matching 具有决定性意义？**
   - 在 VP 日程下，把状态和时间改成 $y=x/\sqrt{\bar\alpha}$、$r=\sqrt{(1-\bar\alpha)/\bar\alpha}$。把 §2.2 的确定性更新两边除以 $\sqrt{\bar\alpha_s}$，就得到 $y_s=y_k+(r_s-r_k)\hat\epsilon_k$。这正是在新坐标里用当前位置斜率做一次前向欧拉；有限大步并非精确积分。
   - 可以比较通用积分器（Euler、Heun、RK45）与利用扩散结构的专用求解器。要匹配日程和预测类型，比如 [RDT-1B](./RDT_1B_Deep_Dive.md) 用干净样本预测与 DPM-Solver++。比较时固定调用预算，而非只数循环次数。
   - 也可以换训练目标：学同一条轨迹的终点（Consistency），或者选定一条概率路径后直接学速度（Flow Matching）。后者不要求先训练扩散网络。

#### 零基础专题精讲：微分方程（SDE / ODE 及其全部变体）与 Diffusion 的直接关系（对应 [Lab 04](./Diffusion_Flow_Lab.html#bridge) · [Lab 05](./Diffusion_Flow_Lab.html#sde) · [Lab 06](./Diffusion_Flow_Lab.html#euler)）

![微分方程（SDE / ODE 及其变体）与 Diffusion 算法的直接关系全景可视化](../figures/diffusion_flow_matching/visual_02_sde_ode_diffusion_bridge.png)
*自绘原理图解 ②（[打开无限放大矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/visual_02_sde_ode_diffusion_bridge.svg)）：**Part A** 一行泰勒展开打通离散 DDPM → 连续 VP-SDE 及 $\sqrt{\Delta t}$ 总方差守恒柱状图；**Part B** 实算 VP / sub-VP / VE-SDE 轨迹包络与四大反向 SDE 变体；**Part C** Fokker–Planck 方程直观力学图示（为何 PF-ODE 得分系数必须减半为 $-\frac{1}{2}g^2 S$）；**Part D** 一阶前向欧拉 vs 二阶 Heun 曲线截断误差对决与“换求解器 vs 修直路径”双加速视角。*

> **一句话先搞懂：为什么 Diffusion 非要扯上微分方程？**
> 原始 DDPM 只是一张写死 $T=1000$ 步的“离散做菜步骤表”，想换步数、想提速、想算精确似然都非常别扭。**微分方程与 Diffusion 的直接关系，就是把离散步骤表在 $\Delta t \to 0$ 极限下写成一条连续物理定律**：① 离散加噪步 = SDE 的 Euler–Maruyama 数值离散；② 借助物理学的 **Fokker–Planck 方程**，可以零重训把随机扩散变成共享相同边缘分布 $p_t(x)$ 的确定性 **Probability Flow ODE**；③ 一旦写成 ODE，百年数值分析积累的 **Euler / Heun / RK4 / DPM-Solver++** 全都能直接拿来跳步提速；④ 更进一步，既然最终都可以用 ODE 采样，那就可以彻底抛弃弯曲的 SDE，直接训练一条笔直的 **Flow Matching / Rectified Flow ODE**！

##### （1）零基础直觉：什么是 ODE 和 SDE？为什么布朗运动必须乘 $\sqrt{\Delta t}$？

- **常微分方程（ODE）**只是一条确定性局部规则：“告诉我现在在哪（$x$）和几点（$t$），我告诉你瞬时变化率 $\frac{\mathrm{d}x}{\mathrm{d}t} = f(x, t)$”（像无风的滑梯轨道，起点定死，终点唯一）。
- **随机微分方程（SDE）**是在确定性漂移 $f(x, t)\,\mathrm{d}t$ 之外，每瞬间再加上一粒微小随机布朗抖动 $g(t)\,\mathrm{d}W$（像微风中漂浮的花粉）：
  $$\mathrm{d}x = \underbrace{f(x, t)\,\mathrm{d}t}_{\text{确定性漂移 (Drift)}} + \underbrace{g(t)\,\mathrm{d}W}_{\text{随机扩散 (Diffusion)}}$$
- **为什么离散噪声项是 $\sqrt{\Delta t}\,z$ 而不是 $\Delta t\,z$？（在 [Lab 04](./Diffusion_Flow_Lab.html#bridge) 亲手验证！）**：
  把时间区间 $[0, 1]$ 切成 $N = 1/\Delta t$ 段，每段注入独立高斯抖动 $\sigma_{\text{step}}\,z_i$（$z_i \sim \mathcal{N}(0, 1)$）。由于独立随机变量相加时是**方差相加**，总方差为 $N \cdot \sigma_{\text{step}}^2$。要让切分加密到连续极限（$N \to \infty, \Delta t \to 0$）时物理总噪声方差保持恒定常数 $g^2$，必须满足 $N \cdot \sigma_{\text{step}}^2 = g^2 \implies \sigma_{\text{step}} = g/\sqrt{N} = g\sqrt{\Delta t}$！如果误写成 $g\Delta t$，总方差 $g^2\Delta t \to 0$，连续极限下随机性会凭空消失！

##### （2）一行泰勒展开：DDPM 离散加噪链如何直接变成连续 VP-SDE？

回顾 §2.1 的 DDPM 单步加噪 $x_k = \sqrt{1 - \beta_k}\,x_{k-1} + \sqrt{\beta_k}\,z_k$。令连续加噪时钟 $s \in [0, 1]$、步长 $h = \Delta s = 1/T > 0$，且每步方差 $\beta_k = \beta(s)h$。对信号收缩系数做一阶泰勒展开 $\sqrt{1 - \beta h} = 1 - \frac{1}{2}\beta h + O(h^2)$，移项立得：
$$x_{s+h} - x_s \simeq -\frac{1}{2}\beta(s)\,x_s\,h + \sqrt{\beta(s)}\,\sqrt{h}\,z, \qquad z \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$$
这正是 **VP-SDE 的一阶 Euler–Maruyama 离散化**！令 $h \to 0$ 就得到连续 VP-SDE；反过来，把任意连续 SDE/ODE 按步长 $h$ 离散化，就得到计算机可执行的采样循环——这就是**微分方程与 Diffusion 算法的直接等价桥梁**：
$$\text{离散 DDPM} \xrightarrow{\Delta s \to 0} \text{前向 / 逆向 SDE} \xrightarrow{\text{Fokker–Planck}} \text{概率流 PF-ODE} \xrightarrow{\text{抛弃 SDE，直学直线速度}} \text{Flow Matching ODE}$$

##### （3）Fokker–Planck 方程完整推导：为什么 Reverse SDE 是 $-g^2 S$，而 PF-ODE 是 $-\frac{1}{2}g^2 S$？

令 $p = p_s(x\mid c)$ 表示时刻 $s$ 的边缘概率密度，**得分函数** $S = \nabla_x \log p = \frac{\nabla_x p}{p}$（指向高密度山顶的指南针向量）。前向 SDE 推动整团粒子密度满足 **Fokker–Planck 方程**：确定性漂移产生平流通量 $-\nabla\cdot(fp)$，布朗随机抖动抹平尖峰产生热扩散项 $+\frac{1}{2}g^2 \Delta p$（$\Delta p = \nabla\cdot(\nabla p)$ 为拉普拉斯算子）。利用恒等式 $\nabla p = pS$ 把热扩散项改写回散度形式：
$$\frac{\partial p}{\partial s} = -\nabla\cdot(fp) + \frac{1}{2}g^2 \Delta p = -\nabla\cdot(fp) + \frac{1}{2}g^2 \nabla\cdot(pS) = -\nabla\cdot\!\Big[\big(f - \tfrac{1}{2}g^2 S\big)\,p\Big]$$
**一秒看懂系数差一半的数学秘密**：倒放时间（$\mathrm{d}s = -h$）时，我们希望密度变化率精确反号为 $-\partial_s p$：
- **Probability Flow ODE（确定性，不加新噪声）**：没有额外热扩散，只需沿速度场 $-(f - \frac{1}{2}g^2 S)$ 倒走即可精确还原每个时刻的边缘分布 $p_s(x)$：$x_{s-h} \approx x_s - h\!\left(f - \frac{1}{2}g^2 S\right)$；
- **Anderson Reverse-Time SDE（随机，每步继续注入 $g\sqrt{h}\,z$）**：新注入的布朗噪声会再次产生**正的 $+\frac{1}{2}g^2\Delta p$** 热扩散，因此确定性漂移必须额外再多出半份得分去抵消它（$\frac{1}{2} + \frac{1}{2} = 1$ 份完整得分）：$x_{s-h} \approx x_s - h\!\left(f - g^2 S\right) + g\sqrt{h}\,z$！
> ⚠️ 因此**绝不能直接把 Reverse SDE 里的噪声项删掉当成 ODE**——删噪声却保留 $-g^2 S$ 会导致样本过度坍缩到高密度均值，必须同步把得分系数减半为 $-\frac{1}{2}g^2 S$！在 [Lab 05](./Diffusion_Flow_Lab.html#sde) 中可实时切换 VP / sub-VP / VE / PC 亲眼对照。

##### （4）SDE 七大核心变体全景对照表

| SDE 变体 | 数学方程形式 | 噪声/方差行为与扩散算法对应关系 |
|---|---|---|
| **VP-SDE**（Variance Preserving） | $\mathrm{d}x = -\frac{1}{2}\beta(s)x\,\mathrm{d}s + \sqrt{\beta(s)}\,\mathrm{d}W$ | **DDPM 的连续极限**：信号按 $\sqrt{\bar\alpha}$ 收缩、总方差保持有界，末端收敛至 $\mathcal{N}(\mathbf{0}, \mathbf{I})$ |
| **VE-SDE**（Variance Exploding） | $\mathrm{d}x = \sqrt{\frac{\mathrm{d}\sigma^2(s)}{\mathrm{d}s}}\,\mathrm{d}W$（$f=0$） | **SMLD / NCSN 的连续极限**：不缩小原信号均值，仅持续叠加噪声方差 $\sigma^2(s)$ |
| **sub-VP SDE** | $\mathrm{d}x = -\frac{1}{2}\beta x\,\mathrm{d}s + \sqrt{\beta(1-e^{-2\int\beta})}\,\mathrm{d}W$ | 全程边缘方差严格小于 VP-SDE，早期加噪更平缓，似然估计（NLL）与 PF-ODE 更优 |
| **Reverse-Time SDE**（Anderson 1982） | $\mathrm{d}x = [f - g^2\nabla_x\log p_s]\,\mathrm{d}s + g\,\mathrm{d}\bar W$ | 前向 SDE 的精确时间反演；随机抖动帮助样本逃离微小得分误差，但需较多步数 |
| **Langevin Dynamics**（朗之万动力学） | $x \leftarrow x + \varepsilon \nabla_x\log p(x) + \sqrt{2\varepsilon}\,z$ | 固定噪声尺度的 MCMC 采样器，沿得分上坡并借随机项保持正确方差 |
| **Predictor-Corrector (PC)** | Reverse SDE 预测步 + $M$ 步 Langevin 校正 | Song et al. (2021) 提出：先按 SDE 跨一步，再用朗之万拉回目标流形，精度最高 |
| **EDM Stochastic Churn SDE** | 先小幅增噪 $\hat\sigma = \sigma(1+\gamma)$ 再二阶 Heun ODE | Karras et al. (2022) 解耦随机性与噪声日程，仅在中段注入可控纠偏扰动 |

##### （5）ODE 八大核心变体全景对照表与数值求解器（Euler / Heun / RK4）

| ODE 变体 | 方程形式 | 核心物理意义与代表 VLA / WAM |
|---|---|---|
| **自治 vs 非自治 ODE** | $\frac{\mathrm{d}x}{\mathrm{d}t}=v(x)$ vs $v(x, t)$ | 所有扩散与流匹配均为**非自治 ODE**：同一动作猜测 $x$ 在高噪声与低噪声时刻应朝不同方向走，故必须把时间步 $t$ 注入网络 |
| **Neural ODE & CNF** | $\frac{\mathrm{d}x}{\mathrm{d}t} = f_\theta(x, t)$ | Chen (2018) / FFJORD (2019)：用网络定义连续分布变换，但训练期需伴随法模拟整条 ODE 反传，算力极贵 |
| **Probability Flow ODE (PF-ODE)** | $\mathrm{d}x = [f - \frac{1}{2}g^2\nabla_x\log p_t]\,\mathrm{d}t$ | 与扩散 SDE 共享相同边缘密度 $p_t(x)$ 的确定性 ODE，打通少步求解器与似然计算 |
| **DDIM 信噪比坐标 ODE** | $\frac{\mathrm{d}y}{\mathrm{d}r} = \epsilon_\theta(x, t)$ | 令 $y=x/\sqrt{\bar\alpha}, r=\sqrt{(1-\bar\alpha)/\bar\alpha}$，DDIM ($\eta=0$) 严格是此 ODE 的一阶前向欧拉 |
| **半线性扩散 ODE（DPM-Solver++）** | $\frac{\mathrm{d}x}{\mathrm{d}\lambda} = -x + D_\theta(x, \lambda)$ | 把方程线性衰减部分解析积分、仅对非线性网络项做高阶指数积分，**RDT-1B 仅需 5 步** |
| **EDM $\sigma$-时间 ODE** | $\frac{\mathrm{d}x}{\mathrm{d}\sigma} = \frac{x - D_\theta(x; \sigma)}{\sigma}$ | 以噪声标准差 $\sigma$ 为自变量的直线化 PF-ODE，配二阶 Heun，**DIAMOND / Consistency Policy** 底座 |
| **Flow Matching (OT-CFM) ODE** | $\frac{\mathrm{d}x}{\mathrm{d}t} = v_\theta(x, t, c)$ | 直接回归从噪声到数据的 OT 直线速度场，完全免除 SDE 日程；**$\pi_0$ / $\pi_{0.5}$ / GR00T N1 / SmolVLA** 标配 |
| **Rectified Flow ($k$-RF) ODE** | $\frac{\mathrm{d}x}{\mathrm{d}t} = v_\theta^{(k)}(x, t)$ | 通过 Reflow 迭代重配端点把流线逼近常速度直线（$x''\to 0$），让 1–2 步前向欧拉也精准 |

**一阶前向欧拉 vs 高阶数值求解器（见图解 ② Part D，或在 [Lab 06](./Diffusion_Flow_Lab.html#euler) 同屏对比等 NFE 预算！）**：
- **一阶前向欧拉（Forward Euler，1 NFE/步）**：$x_{t+h} = x_t + h\,v(x_t, t)$。白话讲就是**“只看脚下这一刻的切线方向，闭着眼直走步长 $h$”**。由泰勒展开 $x(t+h) = x(t) + h v + \frac{1}{2}h^2 x'' + O(h^3)$，每步丢弃 $\frac{1}{2}h^2 x''$ 弯曲项（局部截断误差），走完 $N=1/h$ 步后累积全局误差为 $N\cdot O(h^2) = O(h)$。当路径越直（如 Flow Matching / 2-RF 使 $x''\approx 0$）时，欧拉误差趋近于零，因此 $\pi_0$ / GR00T 只需 4–10 步欧拉。
- **二阶 Midpoint / Heun（2 NFE/步，EDM 标配）**：Heun 先用欧拉试走一步到 $\tilde x = x_t + h k_1$ 测得终点斜率 $k_2 = v(\tilde x, t+h)$，再按首尾斜率均值更新 $x_{t+h} = x_t + \frac{h}{2}(k_1 + k_2)$，恰好消去 $\frac{1}{2}h^2 x''$ 弯曲项，全局误差降至 **$O(h^2)$**。
- **四阶 Runge–Kutta（RK4，4 NFE/步）与 DPM-Solver++**：RK4 融合起、中、终四处斜率，全局误差达 **$O(h^4)$**；DPM-Solver++ 更是利用扩散 ODE 的半线性结构把线性衰减部分解析积掉，只对非线性网络输出做高阶指数积分（RDT-1B 仅需 5 步）。
- **10 秒手算体会截断误差（以真实曲线 $x(t)=t^2$ 为例，速度 $v(t)=2t$，从 $t=0$ 积到 $t=1$，真值 $x(1)=1.000$，取步长 $h=0.5$ 走 2 步）**：
  - **2 步一阶前向欧拉（2 NFE）**：第 1 步 $x_{0.5} = 0 + 0.5\times 0 = 0.00$；第 2 步 $x_1 = 0 + 0.5\times(2\times 0.5) = \mathbf{0.50}$（**误差高达 0.50**，因为每步只用起点切线，严重滞后于加速弯道！）。
  - **2 步二阶 Heun（4 NFE）**：第 1 步首尾平均斜率 $\frac{0+1}{2}=0.5 \Rightarrow x_{0.5}=0.25$；第 2 步 $\frac{1+2}{2}=1.5 \Rightarrow x_1 = 0.25 + 0.5\times 1.5 = \mathbf{1.000}$（**零误差精准命中**！）。
  - **如果把轨道拉直成匀速直线 $x(t)=t$（$v(t)\equiv 1, x''=0$）**：连 **1 步前向欧拉（1 NFE）** 都能 $0 + 1\times 1 = \mathbf{1.000}$ 零误差命中！这正是从 DDPM → EDM Heun → Flow Matching → Rectified Flow 全部演进的底层数学主线。

---

### 2.4 EDM：解耦设计空间、预条件包装与完整训练 Loss（Karras et al., NeurIPS 2022）

![EDM 专属模型架构全景（四系数预条件包装壳 + Log-Normal 采样 + 二阶 Heun ODE）](../figures/diffusion_flow_matching/arch_04_edm_preconditioned.png)
*自绘 EDM 专属电路结构图（[打开高清矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/arch_04_edm_preconditioned.svg)）：完整展开 $D_\theta(x;\sigma) = c_{\text{skip}} x + c_{\text{out}} F_\theta(c_{\text{in}} x; c_{\text{noise}})$ 预条件壳电路、第一性原理推导、Log-Normal `(-1.2, 1.2²)` + $\lambda(\sigma)$ 均衡 Loss、Algorithm 2 随机 $S_{\text{churn}}$ 纠偏采样、PyTorch 核心代码及在 DIAMOND / Consistency Policy 中的继承应用。*

Karras et al.（[`arXiv:2206.00364`](https://arxiv.org/pdf/2206.00364)）直接复用了 Score SDE 的 **DDPM++ / NCSN++ U-Net（在机器人中可直接换成 1D U-Net 或 DiT）**作为裸网络 $F_\theta$，但在外部包了一层堪称工程教科书的**预条件壳（Preconditioning Wrapper）**，将前向过程极简地统一为**直接加性噪声 $x = y + n,\; n \sim \mathcal{N}(\mathbf{0}, \sigma^2 \mathbf{I})$**（$\sigma(t) = t$），对应极简 PF-ODE：$\frac{\mathrm{d}x}{\mathrm{d}t} = \frac{x - D_\theta(x; t)}{t}$。

1. **网络结构包装（Preconditioning，Paper Sec. 5 & Table 1）**：
   $$D_\theta(x; \sigma) = c_{\text{skip}}(\sigma)\, x + c_{\text{out}}(\sigma)\, F_\theta\!\Big(c_{\text{in}}(\sigma)\, x;\; c_{\text{noise}}(\sigma)\Big)$$
   四个解析缩放系数（$\sigma_{\text{data}} = 0.5$ 为数据集标准差）：
   $$c_{\text{skip}}(\sigma) = \frac{\sigma_{\text{data}}^2}{\sigma^2 + \sigma_{\text{data}}^2},\quad c_{\text{out}}(\sigma) = \frac{\sigma\cdot\sigma_{\text{data}}}{\sqrt{\sigma^2 + \sigma_{\text{data}}^2}},\quad c_{\text{in}}(\sigma) = \frac{1}{\sqrt{\sigma^2 + \sigma_{\text{data}}^2}},\quad c_{\text{noise}}(\sigma) = \frac{1}{4}\ln(\sigma)$$
   **直观物理意义**：当噪声 $\sigma \to 0$ 时，$c_{\text{skip}} \to 1, c_{\text{out}} \to 0$（直接透传干净输入 $x$，避免网络微小误差破坏细节）；当 $\sigma \to \infty$ 时，$c_{\text{skip}} \to 0$（完全靠网络去噪）；且无论 $\sigma$ 从 $0.002$ 变到 $80$，进入裸网络 $F_\theta$ 的输入方差与学习目标方差**严格恒定为 1**！
2. **EDM 噪声采样分布与完整训练 Loss**：
   EDM 抛弃了均匀采样，改为从 **Log-Normal 分布**集中采样中段关键噪声区间 $\ln(\sigma) \sim \mathcal{N}(P_{\text{mean}}, P_{\text{std}}^2)$（默认 $P_{\text{mean}}=-1.2, P_{\text{std}}=1.2$），并配备有效权重 $\lambda(\sigma) = \frac{\sigma^2 + \sigma_{\text{data}}^2}{(\sigma\cdot\sigma_{\text{data}})^2} = \frac{1}{c_{\text{out}}(\sigma)^2}$，使不同噪声水平的梯度期望严格均衡：
   $$\mathcal{L}_{\text{EDM}}(\theta) = \mathbb{E}_{y \sim p_{\text{data}},\, \sigma \sim p_{\text{log-normal}},\, n \sim \mathcal{N}(\mathbf{0}, \sigma^2 \mathbf{I})}\!\left[\lambda(\sigma)\,\left\|D_\theta(y + n;\, \sigma) - y\right\|_2^2\right]$$
   展开 $D_\theta$ 后等价于裸网络 $F_\theta$ 的**单位方差无权 MSE**：$\left\|F_\theta(c_{\text{in}} x;\, c_{\text{noise}}) - \frac{y - c_{\text{skip}} x}{c_{\text{out}}}\right\|_2^2$！
3. **推理求解器**：配合多项式噪声网格（$\rho=7$）与**二阶 Heun 预测-校正 ODE 求解器**（Algorithm 1/2），在 CIFAR-10 上仅 35 NFE 即刷新 FID 1.79，也是 **DIAMOND 扩散世界模型**与 **Consistency Policy** 教师模型的标准底层框架。

---

### 2.5 四大经典 Diffusion 框架一站式工程总对照

| 对比维度 | DDPM (2020) | DDIM (2021) | Score-Based SDE (2021) | EDM (2022) |
|---|---|---|---|---|
| **典型网络主干** | 2D Wide-ResNet U-Net（PixelCNN++）<br>具身：1D Temporal U-Net / DiT | **100% 复用 DDPM 权重与结构** | **DDPM++ (VP)** / **NCSN++ (VE)**（BigGAN ResBlock + FIR 滤波） | DDPM++/NCSN++/1D U-Net/DiT 外包 **Preconditioning 壳** |
| **核心组成层** | `GroupNorm + SiLU + Conv + 16×16 Self-Attn + Sinusoidal PE` | 同 DDPM | `+ BigGAN ResBlock + 1/√2 残差缩放 + FIR 上下采样 + Fourier Features` | `+ c_skip / c_out / c_in / c_noise` 四系数预条件层 |
| **训练数据格式** | 归一化至 `[-1, 1]` 的图像或动作块 $x_0$ + 条件 $c$ | **无需重训** | 同左（连续时间加噪样本 $x_t$） | 同左（直接加性高斯噪声 $x = y + n, \sigma_{\text{data}}=0.5$） |
| **网络输入 → 输出** | $(x_t, t, c) \to \hat{\epsilon}$（或 $\hat{x}_0, \hat{v}$） | 同 DDPM | $(x_t, t, c) \to \hat{s} \approx \nabla_{x_t}\log p_t$ | $(c_{\text{in}} x, \frac{1}{4}\ln\sigma, c) \to F_\theta \Rightarrow D_\theta \approx \hat{y}$ |
| **时间/噪声采样** | 离散均匀 $t \sim U\{1,\dots,T\}$ | 推理跳步子序列 $\tau$ | 连续均匀 $t \sim \mathcal{U}(0, T]$ | **Log-Normal** $\ln\sigma \sim \mathcal{N}(-1.2, 1.2^2)$ |
| **训练 Loss** | $\mathcal{L}_{\text{simple}} = \|\epsilon_\theta - \epsilon\|_2^2$ | 同 DDPM | $\mathcal{L}_{\text{DSM}} = \lambda(t)\|s_\theta + \epsilon/\sigma_t\|_2^2$ | $\mathcal{L}_{\text{EDM}} = \lambda(\sigma)\|D_\theta(y+n;\sigma) - y\|_2^2$ |
| **推理步数与求解器** | 50–1000 步随机马尔可夫采样 | **10–20 步确定性跳步**（$\eta=0$） | 逆向 SDE（PC 采样）或 PF-ODE（RK45） | **18–35 步二阶 Heun ODE**（确定/随机） |
| **具身代表应用** | Diffusion Policy (训练), RDT-1B ($x_0$-pred), Octo | Diffusion Policy (真机 10Hz 部署), HybridVLA (4步) | 连续扩散理论底座与 DPM-Solver++ | **DIAMOND 世界模型**, **Consistency Policy 教师** |

---

## 3. Flow Matching 全景深度拆解：是什么、出自哪里、输入输出、架构、训练与核心原理

如果说 Score SDE 揭示了“扩散的本质可以是解一条概率流 ODE”，那么 **Flow Matching（流匹配）** 则彻底抛弃了复杂的随机微分方程（SDE）与非线性方差日程 $\beta_t$，直接回答了一个最本质的问题：**如何以最直、最快、最稳定且免模拟（Simulation-Free）的方式，把一团标准高斯噪声“搬运”成复杂的机器人连续动作分布？**

---

### 3.1 Flow Matching 是什么？最早出自哪里？

#### 一句话直观理解（物理流体视角）
把标准高斯噪声 $p_0=\mathcal N(0,I)$ 想象成一团点，每个点代表**整段动作的一次猜测**。目标 $p_1=q(\mathbf A\mid c)$ 是示范的分布，例如左绕、右绕两簇。
- **速度场** $v_t(x)$ 像随时间更换的路标，输入当前猜测，告诉你每个数该怎样改。**流**是跟着路标走所产生的映射。这里的速度不是机械臂每秒移动几米。
- **Flow Matching** 训练网络 $v_\theta(x_t,t,c)$ 拟合路标。训练用可直接构造的中间点和速度标签，不必解 ODE；推理才从噪声开始积分。场的拟合误差、步长和数据覆盖都会影响结果。

#### 最早出自哪里？（精确学术溯源）

| 历史阶段 | 里程碑论文与作者机构 | 提交 / 发表时间 | 核心原创贡献 |
|---|---|---|---|
| **思想前身（需要数值模拟反传）** | **Neural ODE** (Chen et al., U of Toronto, [`arXiv:1806.07366`](https://arxiv.org/abs/1806.07366)) & **FFJORD / CNF** (Grathwohl et al., [`arXiv:1810.01367`](https://arxiv.org/abs/1810.01367)) | 2018 NeurIPS / 2019 ICLR | 首次提出用神经网络定义连续时间 ODE 来变换概率分布（Continuous Normalizing Flows, CNF）；但训练时必须跑完完整 ODE 求解器并做伴随反向传播，算力开销极大、难以扩展到高维数据。 |
| **同期奠基 ①：Rectified Flow** | **Xingchao Liu, Chengyue Gong, Qiang Liu** (UT Austin), *Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow* ([`arXiv:2209.03003`](https://arxiv.org/abs/2209.03003)) | **2022-09-07** (arXiv) / ICLR 2023 | 独立提出用噪声与数据的线性插值直接训练 ODE 速度场，证明 ODE 自动“解交叉（Rewiring）”并提出 **Reflow** 迭代拉直路径。 |
| **同期奠基 ②：Stochastic Interpolants** | **Michael S. Albergo & Eric Vanden-Eijnden** (NYU), *Building Normalizing Flows with Stochastic Interpolants* ([`arXiv:2209.15571`](https://arxiv.org/abs/2209.15571)) | **2022-09-30** (arXiv) / ICLR 2023 | 从一般随机插值器视角严格建立了连续传输流与得分/扩散模型之间的统一数学框架。 |
| **同期奠基 ③：正式命名 Flow Matching (FM / CFM)** | **Yaron Lipman, Ricky T. Q. Chen, Heli Ben-Hamu, Maximilian Nickel, Matt Le** (**Meta AI / FAIR**), *Flow Matching for Generative Modeling* ([`arXiv:2210.02747`](https://arxiv.org/abs/2210.02747)) | **2022-10-06** (arXiv) / ICLR 2023 | **正式确立 “Flow Matching (FM)” 与 “Conditional Flow Matching (CFM)” 术语与通用免模拟定理**，证明任意高斯条件路径（特别是 **Optimal Transport 直线路径**）均可免模拟回归，使 CNF 训练效率首次超越扩散模型。 |
| **大规模视觉与视频爆发** | **Stable Diffusion 3** (Esser et al., [`2403.03206`](https://arxiv.org/abs/2403.03206))、**FLUX**、**Movie Gen**、**Wan2.1/2.2** | 2024–2025 | 全面采用 Rectified Flow / OT-CFM + MMDiT/DiT 取代传统 DDPM，确立工业界生成基座新标准。 |
| **具身智能 VLA 里程碑落地** | **$\pi_0$** (Black et al., Physical Intelligence, [`arXiv:2410.24164`](https://arxiv.org/abs/2410.24164))，随后 **Isaac GR00T N1**、**SmolVLA**、**$\pi_{0.5}\sim\pi_{0.7}$** | **2024-10** → 2026 | 将 Conditional Flow Matching 首次大规模引入 3B–5B 通用机器人 VLA 动作块生成，实现 10 步 ODE / 50 Hz 灵巧控制，彻底取代慢速自回归与 100 步 DDPM。 |

---

### 3.2 输入与输出是什么？（训练期 vs 推理期精确张量拆解）

初学者最容易把 Flow Matching 的**「神经网络单步输入/输出」**与**「整个系统的输入/输出」**混淆。以现代 VLA（如 $\pi_0$：预测长度 $H=50$ 步、动作维度 $D=32$）为例，精确张量流向如下：

| 阶段 | 角色 | 输入（Inputs）与张量形状 | 输出（Outputs）与张量形状 | 关键辨析 |
|---|---|---|---|---|
| **单次网络前向 $v_\theta$** | 速度场神经网络本体（DiT / MoT Action Expert / U-Net） | ① **当前中间态带噪动作块** $x_t \in \mathbb{R}^{B \times H \times D}$<br>② **当前连续时间步** $t \in \mathbb{R}^{B \times 1}$（范围 $[0, 1]$）<br>③ **多模态观测条件** $c = (\mathbf{O}_t^{\text{img}}, \ell_t^{\text{text}}, q_t^{\text{state}})$（经 VLM 编码为 Prefix KV Cache 或特征序列） | **瞬时速度场向量**<br>$\hat{v} = v_\theta(x_t, t, c) \in \mathbb{R}^{B \times H \times D}$ | **输出既不是噪声 $\epsilon$，也不是最终干净动作 $x_1$**，而是与动作块同形状的**“方向与速率向量”**——告诉采样器此刻 $x_t$ 应该往哪走、走多快！ |
| **训练期（Training）** | 端到端优化参数 $\theta$（单步免模拟，无循环） | ① 真实专家动作块 $x_1 \in \mathbb{R}^{B \times H \times D}$<br>② 对应时刻观测条件 $c$<br>③ 随机采样的噪声 $x_0 \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ 与时间步 $t \sim p(t)$ | **标量 MSE 损失** $\mathcal{L}_{\text{CFM}} = \|\hat{v} - (x_1 - x_0)\|_2^2$ → 梯度更新 $\theta$ | 训练一次前向只随机挑 **1 个时间步 $t$**，无需跑 ODE 循环，和普通回归一样快！ |
| **推理期（Inference）** | 从噪声积分生成真实可执行动作块（$N=4\text{–}10$ 步循环） | ① 实时多视角图像、语言指令与本体状态 $c$<br>② 初始随机高斯噪声 $x_0 \sim \mathcal{N}(\mathbf{0}, \mathbf{I}) \in \mathbb{R}^{1 \times H \times D}$ | **最终干净连续动作块**<br>$\hat{\mathbf{A}}_t = x_1 \in \mathbb{R}^{1 \times H \times D}$（反归一化后截断为机器人真实自由度 $D_{\text{dof}}$ 下发执行） | 条件前缀 $c$ 的 VLM 编码只算 **1 次**并缓存 KV Cache；仅轻量动作专家 $v_\theta$ 迭代 $N$ 步欧拉积分。 |

---

### 3.3 Flow Matching 整体架构图与速度场网络内部结构

![Flow Matching & Rectified Flow 专属超清模型架构全景（8000×6800）](../figures/diffusion_flow_matching/flow_matching_architecture.png)
*自绘 Flow Matching 专属电路级结构总图（**8000×6800 超清 PNG** · [打开无限放大矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/flow_matching_architecture.svg)）：精确核验自 Lipman et al. (`2210.02747`)、Liu et al. Rectified Flow (`2209.03003`)、Shortcut (`2410.12557`)、MeanFlow (`2505.13447`)、FPO (`2510.09976`) 与 `openpi` / `Isaac-GR00T` 源码。**中央自下而上**完整展示直线插值输入 → 速度场网络 $v_\theta(x_t, t, c)$（$N$ 层 `adaRMSNorm + QK-Norm + Joint/Cross-Attn + SwiGLU`）→ $K=4\text{–}10$ 步前向欧拉积分环；**左侧 A–D** 放大 OT-CFM 笔直传输几何、单层速度块电路、连续性方程与 CFM 梯度等价证明，以及 Uniform / Logit-Normal / `Beta(1.5,1)` 三大时间步采样分布；**右侧 E–H** 剖析 Rectified Flow 轨迹解交叉与 2-RF 拉直、完整 PyTorch 代码与 **`openpi` vs `GR00T` 时间符号踩坑对照**、Flow Matching vs Diffusion 全维对比表，以及 Shortcut/MeanFlow/FPO/$\pi_1$ 前沿生态。*

#### （1）训练期 vs 推理期端到端架构图（Mermaid）

```mermaid
flowchart TB
    subgraph TRAIN["训练期 Training（单步免模拟，无需解 ODE）"]
        direction LR
        T_X1["真实专家动作块 x₁<br/>(B, H=50, D=32)"] --> T_INT["线性条件插值<br/>x_t = (1 - t)·x₀ + t·x₁"]
        T_X0["随机高斯噪声 x₀ ~ N(0,I)<br/>(B, H=50, D=32)"] --> T_INT
        T_T["u ~ Beta(1.5,1)<br/>t = 0.999 (1 - u)"] --> T_INT
        T_X1 --> T_TGT["解析目标速度<br/>u_t = x₁ - x₀"]
        T_X0 --> T_TGT

        T_C["多模态观测条件 c<br/>(多视角 RGB + 语言指令 + 本体 q_t)"] --> T_VLM["VLM 条件编码器<br/>(PaliGemma / Gemma 3 / Eagle)"]
        T_INT --> T_NET["速度场网络 v_θ(x_t, t, c)<br/>(DiT / MoT Action Expert)"]
        T_T --> T_NET
        T_VLM -->|"Prefix KV / Cross-Attn"| T_NET
        T_NET -->|"预测速度 v̂ (B, H, D)"| T_LOSS["CFM L2 损失<br/>|| v̂ - u_t ||₂² → 反向传播"]
        T_TGT --> T_LOSS
    end

    subgraph INFER["推理期 Inference（Prefix 1次 + 速度场网络 N=10 步欧拉 ODE 积分）"]
        direction LR
        I_C["实时观测条件 c<br/>(相机 + 指令 + q_t)"] --> I_VLM["VLM 编码 1 次<br/>缓存 Prefix KV Cache"]
        I_X0["初始化纯噪声<br/>x ← x₀ ~ N(0, I), t ← 0"] --> I_NET["速度场网络 v_θ(x, t, KV)"]
        I_VLM -->|"复用 KV Cache"| I_NET
        I_NET -->|"输出速度 v̂"| I_ODE["欧拉积分更新<br/>x ← x + Δt · v̂, t ← t + Δt<br/>(Δt = 1/N = 0.1)"]
        I_ODE -->|"循环 N=10 步直到 t=1"| I_NET
        I_ODE -->|"t = 1 结束"| I_OUT["反归一化输出连续动作块<br/>Â_t ∈ R^(50×D_dof) → 50Hz 执行"]
    end
```

#### （2）速度场网络 $v_\theta(x_t, t, c)$ 内部架构拆解

无论底层采用 **DiT（RDT-1B / Isaac GR00T N1）** 还是 **MoT Action Expert（$\pi_0$ / $\pi_{0.5}$ / $\pi_{0.7}$ / SmolVLA）**，Flow Matching 的速度场网络内部都由五个标准模块组成：
1. **动作输入投影层（`action_in_proj`）**：线性层将带噪动作块 $x_t \in \mathbb{R}^{B \times H \times D}$ 映射为 $H$ 个隐空间 Token $h^{(0)} \in \mathbb{R}^{B \times H \times d_{\text{model}}}$（如 $\pi_0$ 为 $d=1024$）；
2. **连续时间步编码器（Sinusoidal PE + Swish MLP）**：把标量 $t \in [0, 1]$ 编码为高频正弦位置向量，再经两层 MLP 映射为时间条件向量 $e_t$；
3. **条件调制层（`adaLN-Zero` / `adaRMSNorm`）**：由 $e_t$ 回归每层的 `(scale γ, shift β, gate α)`，对归一化后的隐藏状态施加仿射调制与零初始化门控残差；
4. **多模态交互主干（$L$ 层 Transformer Block，如 $L=18$）**：
   - 动作 Token 内部做**全双向自注意力**（保证 50 步动作轨迹前后平滑连贯）；
   - 通过 **Joint Self-Attention（MoT 共享 KV Cache）** 或 **Cross-Attention（独立 DiT）** 读取来自 VLM 的多视角视觉 Patch 与语言指令表征；
5. **速度输出头（`action_out_proj`）**：最终归一化后经线性投影还原为同维度的预测速度场 $\hat{v} \in \mathbb{R}^{B \times H \times D}$。

---

### 3.4 训练流程与推理流程（可直接复现的 PyTorch 伪代码）

```python
# ==============================================================================
# Flow Matching (OT-CFM) in VLA: Training & Inference Minimal PyTorch Pseudocode
# 约定：采用 Lipman / π₀ 论文正向时间约定 (t = 0 为噪声, t = 1 为真实动作)
# ==============================================================================
import torch
import torch.nn.functional as F

def sample_timestep_beta(batch_size, device, s=0.999):
    """π₀ / GR00T N1 核心技巧：Beta(1.5, 1.0) 偏重高噪声区间 (低 t)"""
    beta = torch.distributions.Beta(1.5, 1.0).sample((batch_size, 1, 1)).to(device)
    return s * (1.0 - beta)  # 映射到 [0, s]，更多样本落在接近 0 的高噪声端

def flow_matching_training_loss(vlm_encoder, action_expert, obs_cond, gt_actions):
    """
    obs_cond:   多视角图像 + 语言指令 + 本体状态 (经预处理)
    gt_actions: 归一化后的真实动作块 x_1, shape = (B, H, D)
    """
    B = gt_actions.shape[0]
    x1 = gt_actions                                    # 1. 目标数据样本 (B, H, D)
    x0 = torch.randn_like(x1)                          # 2. 先验高斯噪声 (B, H, D)
    t  = sample_timestep_beta(B, x1.device)            # 3. 采样时间步 t ∈ [0, 0.999]

    xt = (1.0 - t) * x0 + t * x1                       # 4. 线性 OT 插值构造中间态 x_t
    target_v = x1 - x0                                 # 5. 解析条件目标速度 u_t = x_1 - x_0

    prefix_kv = vlm_encoder(obs_cond)                  # 6. 编码多模态观测条件 (KI 配方下此处可 stop_grad)
    pred_v = action_expert(xt, t.squeeze(-1), prefix_kv)  # 7. 预测瞬时速度场 v_θ(x_t, t, c)

    return F.mse_loss(pred_v, target_v)                # 8. L2 回归损失 (单步免模拟!)

@torch.no_grad()
def flow_matching_inference(vlm_encoder, action_expert, obs_cond, H=50, D=32, num_steps=10):
    """推理期：Prefix 仅前向 1 次 + 动作专家 N 步欧拉 ODE 积分"""
    prefix_kv = vlm_encoder(obs_cond)                  # 1. 仅执行 1 次 VLM 编码并缓存 KV
    x = torch.randn(1, H, D, device=obs_cond.device)   # 2. 从纯高斯噪声 x_0 出发
    dt = 1.0 / num_steps                               # 3. 步长 Δt = 0.1

    for i in range(num_steps):
        t = torch.full((1, 1), i * dt, device=x.device)
        v = action_expert(x, t, prefix_kv)             # 4. 查询当前位置与时刻的速度向量
        x = x + dt * v                                 # 5. 欧拉积分推进一步 (或改用 RK2/Midpoint)

    return x                                           # 6. t=1 得到干净动作块 Â_t (1, H, D)
```

---

### 3.5 核心数学原理：速度场、连续性方程、Lipman 定理 1 与 CFM 梯度等价定理（对应 [Lab 08](./Diffusion_Flow_Lab.html#flow2d) · [Lab 10](./Diffusion_Flow_Lab.html#field) · [Lab 11](./Diffusion_Flow_Lab.html#cfm)）

![Flow Matching 与 Rectified Flow 极其细致六步可视化全景](../figures/diffusion_flow_matching/visual_03_flow_matching_deep_visual.png)
*自绘原理图解 ③（[打开无限放大矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/visual_03_flow_matching_deep_visual.svg)）：六联精确解析图彻底打通 Flow Matching 与 Rectified Flow 全链路——**STEP 1** 单样本直线条件路径与恒定目标速度 $u_t=x_1-x_0$；**STEP 2** 精确 2D 双峰障碍场景下的边缘速度场快照（$t=0.52$，靠左粒子拉向左簇、靠右粒子拉向右簇）；**STEP 3** 连续性方程概率质量守恒“水箱模型”；**STEP 4** CFM 与 FM 两条严格平行的抛物线与 2 样本手算证明；**STEP 5** 推理期前向欧拉 $N=1$ 必撞障碍盒 vs $N=10$ 精准分流；**STEP 6** Rectified Flow 随机交叉 → 1-RF 自动解交叉 → 2-RF Reflow 拉直。*

> **零基础 3 分钟白话通关（配合图解 ③ STEP 1–5 & [Lab 08 2D 粒子流动画](./Diffusion_Flow_Lab.html#flow2d)）**：
> 1. **速度场（Velocity Field）到底是什么？** 把整块动作（例如 50 步×14 维关节角）想象成高维空间里的**一颗粒子**。$t=0$ 时，所有粒子随机散落在标准高斯“噪声云”里；$t=1$ 时，它们必须整齐汇入“左绕示范团”或“右绕示范团”。**速度场 $v_\theta(x, t, c)$ 就是布满整个空间、随时间翻页的 GPS 导航箭头**——告诉站在 $(x, t)$ 的粒子下一毫秒该朝哪边挪多快（注意：这是“生成进度 $t$ 上动作猜测的变化率”，不是机械臂每秒多少米！）。
> 2. **连续性方程（Continuity Equation）的“水箱 / 十字路口”直觉（图解 ③ STEP 3）**：想象在动作空间里画一个透明小水箱 $[l, r]$，里面装着的概率质量是 $\int_l^r p_t(x)\,\mathrm{d}x$。既然粒子总数守恒（总概率永远是 100%，粒子不会凭空消失或冒出来），那么**水箱里水位上涨的速度，就一定严格等于“左边流进来的水量 $J(l)=p_t(l)v_t(l)$”减去“右边流出去的水量 $J(r)=p_t(r)v_t(r)$”**！把水箱缩成一个无穷小点，高维空间里的“净流出率”就写作散度 $\nabla\cdot(p_t v_t)$，于是瞬间写出连续性方程：$\partial_t p_t + \nabla\cdot(p_t v_t) = 0$。
> 3. **2 样本手算秒懂 CFM 梯度等价（图解 ③ STEP 4）**：训练时我们手里只有一条条孤立的随机连线 $(x_0, x_1)$，同一空间点 $(x, t)$ 可能被指向左的连线（标签 $U_1 = -1$）和指向右的连线（标签 $U_2 = +3$）同时穿过，所以网络根本不知道“上帝视角”的真实边缘平均速度 $m = \frac{-1+3}{2} = +1$。但把 CFM 损失展开一算：
>    $$\mathcal{L}_{\text{CFM}}(v) = \tfrac{1}{2}\big[(v - (-1))^2 + (v - 3)^2\big] = \tfrac{1}{2}\big[(v^2+2v+1)+(v^2-6v+9)\big] = v^2 - 2v + 5 = \underbrace{(v - 1)^2}_{\mathcal{L}_{\text{FM}}(v)} + \underbrace{4}_{\text{常数方差 } \operatorname{Var}(U\mid Y)}$$
>    **两条抛物线仅仅上下平移了常数 $4$，在任意预测值 $v$ 处的切线斜率（梯度）100% 严格相等**！所以根本不需要提前算出不可算的 $m$，直接拿单样本随机连线 $x_1 - x_0$ 做普通 MSE 回归，梯度下降自然把网络推到精确的边缘速度场 $m$ 上！

先看可手算的解析例子：设左右示范为双峰高斯混合 $p_1 = \frac{1}{2}\mathcal{N}(\boldsymbol{\mu}_1, \sigma_1^2\mathbf{I}) + \frac{1}{2}\mathcal{N}(\boldsymbol{\mu}_2, \sigma_1^2\mathbf{I})$（如 $\boldsymbol{\mu}_{1,2} = (\mp 2, 0),\, \sigma_1=0.28$；退化为点目标时取 $\sigma_1=0$），噪声 $\mathbf{Z}\sim\mathcal{N}(\mathbf{0}, \mathbf{I})$ 独立，直线插值 $\mathbf{X}_t = (1-t)\mathbf{Z} + t\mathbf{A}$：

1. **知道具体模态 $m$ 时（全程无奇点）**：条件方差 $V_t = (1-t)^2 + t^2\sigma_1^2 > 0$，由联合高斯条件期望公式立得：
   $$\mathbf{v}_m(\mathbf{x}, t) = \mathbb{E}[\mathbf{A}-\mathbf{Z} \mid \mathbf{X}_t = \mathbf{x}, m] = \boldsymbol{\mu}_m + \frac{t\sigma_1^2 - (1-t)}{V_t}(\mathbf{x} - t\boldsymbol{\mu}_m)$$
   （当 $\sigma_1=0, t<1$ 时化简为 $\frac{\boldsymbol{\mu}_m - \mathbf{x}}{1-t}$，与单点例子 $U_\pm = (\pm 2 - x)/(1-t)$ 完全一致！）
2. **不知道模态时（贝叶斯后验投票平均局部速度）**：按各模态在当前位置 $\mathbf{x}$ 的密度占比计算后验权重 $w_m(\mathbf{x}, t) \propto \exp\!\left(-\frac{\|\mathbf{x}-t\boldsymbol{\mu}_m\|^2}{2V_t}\right)$，合并得边缘速度场 $\mathbf{v}(\mathbf{x}, t) = w_1\mathbf{v}_1 + w_2\mathbf{v}_2$。**注意：这里平均的是局部瞬间速度，而不是把最终左右动作直接平均！**
3. **为什么 $N=1$ 步前向欧拉必然撞盒子**：代入 $t=0$，有 $V_0=1, w_1=w_2=\frac{1}{2}, \boldsymbol{\mu}_1+\boldsymbol{\mu}_2=\mathbf{0}$，故 $\mathbf{v}(\mathbf{x}, 0) = -\mathbf{x}$！若一脚跨完 $\Delta t = 1$，所有粒子全部落到 $\mathbf{x}_0 + 1\cdot(-\mathbf{x}_0) = \mathbf{0}$，100% 撞进中间障碍；而多步积分（如 $N=10$）在中途不断重算后验权重 $w_m$，左右粒子迅速分流绕障！

下面给出完整、零跳步的一般数学证明（[Lipman 等，定理 1–2](https://arxiv.org/pdf/2210.02747#page=3)）。结论在正则性成立、精确边缘场与精确积分条件下成立；有限网络与有限步数仍受拟合误差与截断误差影响。

1. **概率流与连续性方程（Continuity Equation）推导**：
   设时变向量场 $v_t(x)$ 定义确定性流映射 $\phi_t(x)$：$\frac{\mathrm{d}}{\mathrm{d}t}\phi_t(x) = v_t(\phi_t(x))$，$\phi_0(x) = x$，把先验 $p_0$ 推送（Push-Forward）为时刻 $t$ 的边缘密度 $p_t = [\phi_t]_* p_0$。
   在 1D 任意控制盒子 $[l, r]$ 内，定义**概率通量** $J(x, t) = p_t(x) v_t(x)$（密度 × 流速 = 单位时间跨过 $x$ 截面的概率质量）。左端流入减去右端流出必等于盒内概率质量的增长率（可在 [Lab 10 连续性方程实验](./Diffusion_Flow_Lab.html#field) 中核对到小数点后 4 位严格相等！）：
   $$\frac{\mathrm{d}}{\mathrm{d}t}\int_l^r p_t(x)\,\mathrm{d}x = J(l, t) - J(r, t) = -\int_l^r \frac{\partial J(x,t)}{\partial x}\,\mathrm{d}x$$
   将区间缩为一点并推广至 $D$ 维（用各维偏导之和——散度 $\nabla\cdot$ 替代 $\partial_x$），即得**连续性方程**：
   $$\frac{\partial p_t(x)}{\partial t} + \nabla \cdot \big(p_t(x)\, v_t(x)\big) = 0$$

2. **Lipman 定理 1 零跳步证明：为什么条件速度的后验平均严格生成目标边缘分布？**
   对每个已知数据样本 $x_1$，其解析条件路径 $p_t(x\mid x_1)$ 由条件速度 $u_t(x\mid x_1)$ 生成，故满足条件连续性方程 $\partial_t p_t(x\mid x_1) = -\nabla\cdot\!\big(p_t(x\mid x_1) u_t(x\mid x_1)\big)$。两边乘以数据分布 $q(x_1)$ 并对所有 $x_1$ 积分（利用边缘密度 $p_t(x) = \int p_t(x\mid x_1)q(x_1)\,\mathrm{d}x_1$）：
   $$\begin{aligned}
   \frac{\partial p_t(x)}{\partial t} &= \int \frac{\partial p_t(x\mid x_1)}{\partial t} q(x_1)\,\mathrm{d}x_1 = -\nabla\cdot \int p_t(x\mid x_1)\,u_t(x\mid x_1)\,q(x_1)\,\mathrm{d}x_1 \\
   &= -\nabla\cdot\!\Bigg(p_t(x)\,\underbrace{\int u_t(x\mid x_1)\,\frac{p_t(x\mid x_1)\,q(x_1)}{p_t(x)}\,\mathrm{d}x_1}_{u_t(x) = \mathbb{E}[u_t(x\mid x_1)\mid X_t = x]}\Bigg)
   \end{aligned}$$
   这就严格证明了：边缘密度 $p_t(x)$ 恰好由**后验加权平均速度场 $u_t(x)$** 推动！因此从 $p_0$ 出发沿 $u_t(x)$ 积分到 $t=1$ 必然精确还原多模态目标分布 $p_1 = q$。

3. **Lipman 定理 2 零跳步证明：为什么边缘目标 $\mathcal{L}_{\text{FM}}$ 不可算，而条件目标 $\mathcal{L}_{\text{CFM}}$ 梯度严格等价？**
   记输入 $Y = (X_t, t, c)$，条件标签 $U = u_t(X_t \mid x_1)$，边缘真值 $m = u_t(X_t) = \mathbb{E}[U \mid Y]$。直接回归 $\mathcal{L}_{\text{FM}}(\theta) = \mathbb{E}\|v_\theta(Y) - m\|_2^2$ 无法计算，因为 $m$ 需要对整个数据集求积分。分别展开两个 L2 损失的平方项：
   - $\mathcal{L}_{\text{FM}}(\theta) = \mathbb{E}\big[\|v_\theta(Y)\|^2\big] - 2\,\mathbb{E}\big[\langle v_\theta(Y),\, m\rangle\big] + \underbrace{\mathbb{E}\big[\|m\|^2\big]}_{\text{与 }\theta\text{ 无关}}$
   - $\mathcal{L}_{\text{CFM}}(\theta) = \mathbb{E}\big[\|v_\theta(Y)\|^2\big] - 2\,\mathbb{E}\big[\langle v_\theta(Y),\, U\rangle\big] + \underbrace{\mathbb{E}\big[\|U\|^2\big]}_{\text{与 }\theta\text{ 无关}}$
   对第二式的交叉项套用**全期望公式（Tower Rule）**，先在固定 $Y$ 下对 $U$ 求条件期望：
   $$\mathbb{E}_{Y, U}\big[\langle v_\theta(Y),\, U\rangle\big] = \mathbb{E}_Y\!\Big[\big\langle v_\theta(Y),\; \mathbb{E}[U \mid Y]\big\rangle\Big] = \mathbb{E}_Y\big[\langle v_\theta(Y),\, m\rangle\big]$$
   交叉项 100% 严格相等！因此两条损失曲线只差一个与参数 $\theta$ 无关的常数 $\Delta = \mathbb{E}\big[\|U - m\|^2\big] = \mathbb{E}[\operatorname{Var}(U\mid Y)]$，对 $\theta$ 求梯度立得（可在 [Lab 11 CFM 梯度实验室](./Diffusion_Flow_Lab.html#cfm) 拖动预测值并抽取 Mini-batch 实时核验）：
   $$\nabla_\theta \mathcal{L}_{\text{FM}}(\theta) \equiv \nabla_\theta \mathcal{L}_{\text{CFM}}(\theta), \qquad \mathcal{L}_{\text{CFM}}(\theta) = \mathbb{E}_{t,\, x_1 \sim q,\, x \sim p_t(\cdot \mid x_1)}\!\left[\|v_\theta(x, t) - u_t(x \mid x_1)\|_2^2\right]$$

4. **Gaussian Optimal Transport（OT）最优传输直线路径**：
   在所有合法的高斯条件路径 $p_t(x \mid x_1) = \mathcal{N}(x;\, \mu_t(x_1), \sigma_t(x_1)^2 \mathbf{I})$ 中，选择均值线性移动、标准差线性收缩的 **OT 路径**（$\mu_t(x_1) = t x_1$，$\sigma_t = 1 - (1-\sigma_{\min})t$，取 $\sigma_{\min}=0$）：
   $$x_t = (1 - t) x_0 + t x_1, \qquad u_t(x_t \mid x_0, x_1) = \frac{\mathrm{d}x_t}{\mathrm{d}t} = x_1 - x_0$$
   于是训练损失化简到极致——**直接回归数据点与噪声点的连线向量 $(x_1 - x_0)$**：
   $$\mathcal{L}_{\text{OT-CFM}}(\theta) = \mathbb{E}_{t,\, x_0 \sim \mathcal{N}(\mathbf{0}, \mathbf{I}),\, x_1 \sim q}\!\left[\left\|v_\theta\!\big((1-t)x_0 + t x_1,\; t\big) - (x_1 - x_0)\right\|_2^2\right]$$

![Flow Matching OT 直线路径与 Diffusion 弯曲路径对比](../figures/diffusion_flow_matching/fig03_flow_matching_ot_vs_diffusion.png)
*原图来源：Lipman et al., **Flow Matching for Generative Modeling**, [`arXiv:2210.02747`](https://arxiv.org/pdf/2210.02747#page=6), Fig. 2, PDF 第 6 页。*

> **读图边界**：图中直线描述的是给定终点的条件路径。独立抽取噪声与示范，不等于求得两个整体分布之间的全局最优传输耦合。推理用的是对隐藏终点取条件平均后的边缘场，轨迹仍可能弯曲。对照 [Lab 11 CFM 损失与梯度实验](./Diffusion_Flow_Lab.html#cfm)：两条损失曲线可以相差一个常数，梯度等价指期望，不是每个样本给出的梯度相同。

### 3.6 Rectified Flow：轨迹解交叉（Rewiring）与 Reflow 拉直（Liu et al., ICLR 2023）

![Rectified Flow 线性插值交叉与 ODE 自动解交叉及 Reflow 拉直](../figures/diffusion_flow_matching/fig04_rectified_flow_straightening.png)
*原图来源：Liu et al., **Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow**, [`arXiv:2209.03003`](https://arxiv.org/pdf/2209.03003#page=4), Fig. 2, PDF 第 4 页。*

> **原图解读（Rectified Flow Fig. 2，配套 [Lab 12 2D 解交叉与 Reflow 交互实验](./Diffusion_Flow_Lab.html#reflow)）**：这是理解“为什么 Flow Matching 训练用直线、推理轨迹却仍有弯曲，以及 Reflow 如何把弯路拉直”的最经典几何图示：
> - **图 (a) 独立随机配对（交叉冲突）**：训练时独立抽 $(X_0, X_1) \sim \pi_0 \times \pi_1$，不同配对的连线在空间中剧烈交叉；同一交点同时被要求往左、往右走。
> - **图 (b) 1-Rectified Flow（Picard–Lindelöf 解唯一性自动解交叉）**：如果学到的速度场 $v(z, t) = \mathbb{E}[X_1 - X_0 \mid X_t = z]$ 关于 $z$ 光滑（Lipschitz 连续），则常微分方程经过任意时空点 $(z, t)$ **只能有唯一一条积分曲线**，绝不允许两条流线在同一时刻相撞再交叉分开！因此 1-RF 自动把起终点“重新连线（Rewiring）”并保持边缘分布不变——但代偿是轨迹在原本的交点附近**发生拐弯**，导致 $N=1$ 步欧拉严重偏离。
> - **图 (c) 2-Rectified Flow（Reflow 迭代拉直）**：先用 1-RF 模型多步积分收集重配后的因果端点对 $(Z_0, Z_1 = \phi_1^{(1)}(Z_0))$，再把这批几乎不交叉的新配对重新做一次直线流匹配训练！Liu et al. 证明：每做一轮 Reflow，对任意凸传输代价 $c$，总传输代价 $\mathbb{E}[c(Z_1 - Z_0)]$ 单调不增，路径弯曲度 $S(Z) = \int_0^1 \mathbb{E}\| (Z_1-Z_0) - v(Z_t, t)\|^2\,\mathrm{d}t$ 单调趋近于 $0$——从而让 1–2 步大步长欧拉即可高精度命中！高维真实任务通常做 1–2 轮 Reflow 再接单步蒸馏。

### 3.7 Diffusion vs Flow Matching 数学对照与 VLA 源码中的“时间方向踩坑指南”

| 对比维度 | DDPM / Score Diffusion | Flow Matching / Rectified Flow (OT-CFM) |
|---|---|---|
| **插值公式** | $x_t = \sqrt{\bar{\alpha}_t} x_0 + \sqrt{1-\bar{\alpha}_t}\epsilon$（非线性三角/指数调度） | $x_t = (1-t)x_0 + t x_1$（线性等速插值） |
| **学习目标** | 噪声 $\epsilon$ / 干净样本 $x_0$ / 得分 $\nabla\log p_t$ | 速度场 $v_\theta(x_t, t) \approx x_1 - x_0$（或反向 $\epsilon - a$） |
| **推理求解** | 随机 SDE（DDPM, 50–100步）或 PF-ODE（DDIM/DPM-Solver, 10–20步） | 确定性 ODE（Euler / Midpoint, **4–10 步**；单步变体可至 **1 步**） |
| **路径曲率** | 取决于日程、坐标与分布 | 线性条件路径笔直，边缘流未必笔直 |
| **代表 VLA** | Diffusion Policy, DP3, Octo, RDT-1B | **$\pi_0$, $\pi_{0.5}$, Isaac GR00T N1/N1.7, SmolVLA, LingBot-VLA** |

> **工程高频踩坑提醒（论文约定 vs `openpi` 源码约定）**：
> - **Lipman / $\pi_0$ 论文约定**（$\tau: 0 \to 1$）：$\tau=0$ 为噪声，$\tau=1$ 为真实动作；$A_t^\tau = \tau A_t + (1-\tau)\epsilon$，目标速度 $u = A_t - \epsilon$，推理从 $\tau=0$ 沿 $+\Delta\tau$ 积到 $1$：$A^{\tau+\Delta\tau} = A^\tau + \Delta\tau \cdot v_\theta$。
> - **`openpi` / `lerobot` 源码约定**（$t: 1 \to 0$，延续扩散文献习惯）：$t=1$ 为纯噪声，$t=0$ 为真实动作；$x_t = t\epsilon + (1-t)a$，目标速度 $u_t = \epsilon - a$，推理从 $t=1.0$ 沿 $\mathrm{d}t = -0.1$ 积到 $0.0$：$x_{t+\mathrm{d}t} = x_t + \mathrm{d}t \cdot v_\theta(x_t, t)$。
> - **Beta 时间步采样（$\pi_0$ & GR00T N1 核心技巧）**：与均匀采样 $t\sim U(0,1)$ 不同，$\pi_0$ 令 $s = 0.999$，从 $\text{Beta}(1.5, 1.0)$ 采样并映射至高噪声区间偏重（论文中 $\tau \sim p(\tau) = \text{Beta}(\frac{s-\tau}{s}; 1.5, 1)$）。直观原因在于：**当接近清晰动作时，去噪网络只要做微调即可；真正决定“抓左边还是抓右边、多模态分叉”的关键决策发生在高噪声端**，增加高噪声时间步采样权重可直接提升复杂灵巧任务的成功率。

---

## 4. 主干网络与条件注入：从 1D U-Net (FiLM)、DiT (adaLN-Zero) 到 MoT

数学框架决定“学什么目标”，而**主干架构与条件注入方式**决定了扩散/流匹配模型能否高效吸收 VLM 语义表征、并在高维跨本体动作空间中稳定扩展。

### 4.1 DiT 与 adaLN-Zero：现代动作专家的结构母版（Peebles & Xie, ICCV 2023）

![DiT 专属模型架构全景（纯 Transformer 堆叠 + adaLN-Zero 六路零初始化调制 + 图像/具身映射）](../figures/diffusion_flow_matching/arch_06_dit_transformer.png)
*自绘 DiT 专属电路结构图（[打开高清矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/arch_06_dit_transformer.svg)）：逐层拆解 Patchify / Action Emb + $N$ 层 DiT Block + `adaLN-Zero` 六路调制电路、4 种条件变体对比、Table 1 四档规模表、原版 DDPM+VLB 双损失 vs 现代 Flow 损失、图像 DiT ↔ 具身 Action DiT 逐层映射与完整 PyTorch `DiTBlock` 实现。*

![Diffusion Transformer (DiT) 与 adaLN-Zero 模块架构](../figures/diffusion_flow_matching/fig05_dit_architecture.png)
*原图来源：Peebles & Xie, **Scalable Diffusion Models with Transformers**, [`arXiv:2212.09748`](https://arxiv.org/pdf/2212.09748#page=3), Fig. 3, PDF 第 3 页。*

> **原图解读（DiT Fig. 3）**：Peebles & Xie 系统对比了四种在 Transformer 中注入时间步 $t$ 与条件 $c$ 的方式（In-context token 拼接、Cross-Attention、标准 adaLN、**adaLN-Zero**），实验证明 **adaLN-Zero** 在计算效率与生成质量上全面胜出：
> 1. 用一个轻量 MLP 从 $(t, c)$ 回归出 6 组调制向量 $(\gamma_1, \beta_1, \alpha_1, \gamma_2, \beta_2, \alpha_2)$；
> 2. 在 Self-Attention 与 FFN 之前执行自适应层归一化缩放平移：$\text{LN}(h)\cdot(1+\gamma) + \beta$；
> 3. **Zero-Initialization 门控**：在残差连接汇入主干之前乘以门控 $\alpha$，且初始化时将 MLP 最后一层权重全置 0（$\alpha=0$），令整个 DiT Block 在训练初期退化为**恒等映射（Identity）**，极大稳定了十亿级扩散 Transformer 的深层梯度传播。

在具身智能中，这一设计几乎原封不动地演化为：
- **RDT-1B**：将时间步 $t$ 与控制频率经 MLP 生成 adaLN 参数，同时在每层以**交替多模态交叉注意力（Alternating Cross-Attention）**分别融合视觉 Token 与语言 Token；
- **Isaac GR00T N1**：DiT 动作头通过 Cross-Attention 读取冻结/微调 Eagle VLM 隐状态，用 `adaLN` 注入流匹配时间步，并以 `Embodiment Tag` 路由到对应机器人的 MLP 编解码器；
- **$\pi_{0.5}$**：将 Action Expert 升级为 **adaRMSNorm**（`use_adarms=[False, True]`），即 Gemma RMSNorm 版本的 `adaLN-Zero`，专门负责将 Flow 时间步注入到 MoT 动作专家的 18 层中。

### 4.2 具身动作专家的三代架构演化对比

| 演化代际 | 典型代表 | 动作专家结构 | 观测与语言条件注入方式 | 核心优势与局限 |
|---|---|---|---|---|
| **第一代：纯视觉运动 U-Net** | **Diffusion Policy (CNN)**, DP3 | 1D Temporal Conv U-Net | **FiLM**（每层卷积逐通道 $a\cdot x + b$） | 小数据归纳偏置极强、调参极稳；难以自然接入大语言指令与跨本体变长 Token |
| **第二代：解耦 DiT 动作头** | **Octo**, **RDT-1B**, **Isaac GR00T N1**, CogACT | 独立 Diffusion / Flow Transformer（DiT） | **Cross-Attention** 读取 VLM 特征 + **adaLN-Zero** 注入时间步 | System 2 (VLM) 与 System 1 (DiT) 清晰解耦，易替换底座与多本体适配；跨层细粒度视觉交互弱于逐层联合注意力 |
| **第三代：MoT 联合注意力专家** | **$\pi_0$**, **$\pi_{0.5}$**, **LingBot-VLA**, **SmolVLA** | 与 VLM 同深度、同头数的瘦身专家（Gemma 300M / Qwen Expert） | 每层**联合自注意力（Joint Self-Attention）** + 分块因果掩码 + Prefix KV Cache + `adaRMSNorm` | 动作 Token 在每一层都能直接按需查询全部图像 Patch 与文本 Token，兼顾 VLM 语义保护与 50 Hz 高频控制 |

---

## 5. 经典具身 VLA / 动作生成方法论精讲

### 5.1 Diffusion Policy：动作扩散的开山范式（Chi et al., RSS 2023）

![Diffusion Policy 1D Temporal U-Net 专属模型架构全景（ResNet-18 Spatial Softmax + FiLM + 3级1D时序U-Net + RHC）](../figures/diffusion_flow_matching/arch_05_diffusion_policy_1d_unet.png)
*自绘 Diffusion Policy 1D Temporal U-Net 专属电路结构图（[打开高清矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/arch_05_diffusion_policy_1d_unet.svg)）：完整展示沿动作时间轴 $T_p: 16\to 8\to 4\to 8\to 16$ 的 3 级 1D 卷积 U-Net、`ConditionalResBlock1D + FiLM (γ, β)` 内部电路、ResNet-18 (GroupNorm) + Spatial Softmax 视觉编码器、CNN vs Transformer 变体对照、滚动时域控制（$T_o/T_p/T_a$）与位置控制 vs 速度控制实证。*

![Diffusion Policy 总体架构：滚动时域控制与 CNN/Transformer 双实现](../figures/diffusion_flow_matching/fig07_diffusion_policy_overview.png)
*原图来源：Chi et al., **Diffusion Policy: Visuomotor Policy Learning via Action Diffusion**, [`arXiv:2303.04137v5`](https://arxiv.org/pdf/2303.04137v5#page=3), Fig. 2, PDF 第 3 页。*

> **原图解读（Diffusion Policy Fig. 2）**：
> - **(a) 通用滚动时域公式**：在时刻 $t$ 读取最近 $T_o$ 步观测 $\mathbf{O}_t$，从高斯噪声 $\mathbf{A}_t^K$ 出发迭代去噪 $K$ 步，输出长度为 $T_p$（Prediction Horizon）的动作块 $\mathbf{A}_t^0$，但**仅向机器人下发前 $T_a$ 步（Action Execution Horizon，$T_a \le T_p$）**，随后立刻采集新图像重新规划。这在“长程动作时序一致性（避免模态抖动）”与“闭环抗扰动响应速度”之间取得了黄金平衡。
> - **(b) CNN-based（1D U-Net + FiLM）**：将观测特征 $\mathbf{O}_t$ 通过线性映射生成通道级缩放/偏置 $(a, b)$ 注入每层 1D 卷积，对多数操作任务开箱即用、超参鲁棒。
> - **(c) Transformer-based**：使用带时间因果掩码的 Transformer Decoder，通过 Multi-Head Cross-Attention 注入观测 $\mathbf{O}_t$，在**高频剧烈变化动作**（如快速敲击、多阶段切换）上避免 1D 卷积的过度平滑效应。

**Diffusion Policy 的三项关键实证洞见（对后续所有 VLA 均有深远影响）**：
1. **条件动作扩散 $p(\mathbf{A}_t \mid \mathbf{O}_t)$ vs 联合状态-动作扩散 $p(\mathbf{A}_t, \mathbf{O}_t)$（Diffuser）**：将观测移出扩散输出端、仅作为条件输入，极大降低了采样维度，使视觉编码器端到端联合训练与真机实时推理首次可行。
2. **位置控制（Position Control）显著优于速度控制（Velocity Control）**：论文 Fig. 4 证明，对扩散策略而言，直接预测目标关节/末端位置比预测速度更耐多模态混合与累积漂移。
3. **15 项任务跨 4 大基准平均提升 +46.9%**：在 Push-T、Robomimic（Lift / Can / Square / Transport / Tool Hang）、Block Pushing 与 Franka Kitchen 上全面超越 LSTM-GMM、IBC 与 BeT。

### 5.2 现代 VLA 旗舰的 Diffusion / Flow Matching 工程配方横向对比

| 模型 | 数学范式与目标 | 动作专家主干与规模 | 动作块 $H \times D$ | 时间步采样与求解器 | 关键工程创新 |
|---|---|---|---|---|---|
| **Diffusion Policy** (`2303.04137`) | DDPM $\epsilon$-pred | 1D U-Net (FiLM) / Causal Transformer (~100M) | $16 \times 7\text{–}14$ | 均匀 $k\in[1,100]$；100 步 DDPM / **10–16 步 DDIM** | 确立 Action Chunking + Receding-Horizon Control 范式 |
| **Octo** (`2405.12213`) | DDPM $\epsilon$-pred | 轻量 3 层 Residual MLP 扩散头（接在 93M 块因果 Transformer Readout Token 后） | $4 \times 7$ | 20 步 DDPM / DDIM | 验证了“轻量扩散头 + 跨本体 Transformer 底座”可在单卡快速微调适配新本体 |
| **RDT-1B** (`2410.07864`) | DDPM **$x_0$-pred**（预测干净动作） | **1.2B DiT**（交替视觉/语言 Cross-Attention + QKNorm + RMSNorm） | $64 \times 128$ | 1000 步训练；**5 步 DPM-Solver++** 推理 | 128 维物理可解释统一动作空间 + 非线性动作频率嵌入，攻克双臂精细协同 |
| **$\pi_0$** (`2410.24164`) | **OT-CFM 速度场** | **311M Gemma MoT**（与 PaliGemma 3B 共享 18 层联合 MQA 注意力） | $50 \times 32$ | $\text{Beta}(1.5,1)$ 偏高噪声采样；**10 步欧拉 ODE** | 确立 VLM + MoT Flow Matching 行业标杆；Prefix KV Cache 支撑 50 Hz 叠衣 |
| **$\pi_{0.5}$** (`2504.16054`) | 两阶段：FAST 离散预训练 → **FAST + OT-CFM 联合后训练** | 311M **adaRMSNorm** MoT + 文本离散状态前缀 | $50 \times 32$ | Beta 采样；**10 步欧拉 ODE** + CoT 子任务 | 用 FAST 解决 Flow Matching 预训练收敛慢问题（提速 5×），保留 Flow 的高频灵巧度 |
| **Isaac GR00T N1** (`2503.14734`) | **OT-CFM 速度场** | **~550M DiT**（Cross-Attn 读取 Eagle-2 VLM System 2） | $16 \times 32$ | $\text{Beta}(1.5,1)$ 采样；**4–16 步欧拉 ODE** | Embodiment Tag 路由多构型人形；大规模合成神经轨迹 + 人类视频数据金字塔 |
| **SmolVLA** (`2506.01844`) | **OT-CFM 速度场** | ~100M 交替 Cross/Self-Attention Expert（总参数仅 **450M**） | $50 \times D$ | Beta 采样；**10 步欧拉 ODE** | 消费级单卡可训；客户端-服务端**异步动作队列**消除推理阻塞延迟 |

> **阅读延伸**：上述每个 VLA 模型的完整源码级拆解可跳转本目录对应精读文档——[`Pi0_OpenPI_Deep_Dive.md`](./Pi0_OpenPI_Deep_Dive.md)、[`RDT_1B_Deep_Dive.md`](./RDT_1B_Deep_Dive.md)、[`Isaac_GR00T_N1_Deep_Dive.md`](./Isaac_GR00T_N1_Deep_Dive.md)、[`LeRobot_SmolVLA_Deep_Dive.md`](./LeRobot_SmolVLA_Deep_Dive.md)、[`Octo_Deep_Dive.md`](./Octo_Deep_Dive.md)。

### 5.3 从 Action Experience（动作经验）到 Action Expert（动作专家）：逐模块贯通 VLA 闭环（对应 [Lab 15](./Diffusion_Flow_Lab.html#expert)）

要真正把 Diffusion / Flow Matching 数学放进真实机器人 VLA 里跑通，必须把**“数据怎么来（Action Experience）→ 大脑怎么看（VLM Prefix）→ 小脑怎么画动作（Action Expert）→ 物理世界怎么闭环与进化”**四个模块连成一条闭环（完整结构见下方 §6.0 图解 ④ 右下角 `VLA LOOP` 以及专项手册 [`Action_Expert_Deep_Dive.md`](./Action_Expert_Deep_Dive.md)）：

| 闭环模块 | 核心对象与张量形态 | 关键工程机制 | 如果做错会发生什么？ |
|---|---|---|---|
| **① Action Experience（离线示教经验）** | 遥操作 / 仿真 / 人类视频切成的窗口四元组 $(O_t^{\text{RGB}}, \ell_t, q_t, \mathbf{A}_{t:t+H})$ | ① 按 1%/99% 分位数归一化至 $[-1, 1]$ 并固化 `norm_stats.json`；② 跨本体对齐统一动作槽（如 $\pi_0$ 零填 32D、RDT 128D 物理空间）；③ 以整块 $H=16\text{–}50$ 建模对抗高频自相关 | 漏存反归一化统计量 → 真机剧烈抖动撞限位；单步离散预测 → 高频退化为“复制上一帧”原地停滞 |
| **② System 2 · VLM 语义前缀** | 图像 Patch + 指令文本（+ $\pi_{0.5}$ 离散状态文本） | ① 分块因果掩码让 VLM **每控制周期仅前向 1 次**并缓存 **Prefix KV Cache**；② 训练期用 **Knowledge Insulation (`stop_grad`)** 隔离动作头早期噪声梯度 | 若把 VLM 和动作头放进无掩码双向主干，10 步去噪会让 3B VLM 重复算 10 次，延迟暴涨 5–8× 且洗掉开放世界语言泛化 |
| **③ System 1 · Action Expert（扩散 / 流匹配）** | 100M–860M 轻量专家（1D U-Net / DiT / MoT） | ① 从纯高斯噪声 $x_0\sim\mathcal{N}(0,I)$ 出发，复用 Prefix KV 迭代 $N=4\text{–}10$ 步（或 1 步）；② 输出连续多模态动作块 $\hat{\mathbf{A}}_{t:t+H}$ 经反归一化下发伺服 | 用单值 MSE 回归代替生成式头 → 遇左右绕障直接均值坍塌撞障碍盒 |
| **④ 滚动时域闭环 + 在线 RL 动作经验进化** | 预测 $T_p=50$ 步，仅执行前 $T_a=8\text{–}25$ 步 + 异步 RTC | ① 执行同时采集新帧并重规划（杯子被推偏立即纠偏）；② 真机交互沉淀的成功/失败/优势轨迹作为**新一轮在线 Action Experience**，喂给 **FPO（§6.4）** 或 **RECAP** 持续进化 | 一次性开环执行完 50 步 → 物体滑移 2 cm 就彻底抓空；只做纯离线 BC → 性能永远卡死在人类示教天花板下 |

---

## 6. 迈向 1–2 步实时控制与在线 RL 后训练（2024–2026 前沿突破）

### 6.0 从“50–1000 步随机马尔可夫采样”到“1 步直出”：五代采样算法演进全景（对应 [Lab 13 竞速台](./Diffusion_Flow_Lab.html#arena) & [Lab 14 单步实验](./Diffusion_Flow_Lab.html#one)）

![从 50-1000 步随机马尔可夫采样到 1 步直出的五代演进与 VLA 闭环全景](../figures/diffusion_flow_matching/visual_04_five_gen_sampling_evolution.png)
*自绘原理图解 ④（[打开无限放大矢量 SVG 原图 ↗](../figures/diffusion_flow_matching/visual_04_five_gen_sampling_evolution.svg)）：**上排五联图**同屏对比 50–1000 步 DDPM 布朗折线 → DDIM 确定性弯轨 → EDM/DPM++ 高阶跨步 → Flow Matching / 2-RF 笔直高速 → 1–2 步单箭直达；**左下**精确绘制 $x(t)=t^2$ 揭示“切线 vs 弦 vs 终点”的单步数学本质；**右下**串联 VLA 从 Action Experience → VLM Prefix KV → Action Expert → 滚动时域闭环与在线 RL 回放的完整工程链路。*

**五代采样演进：每一代究竟打破了哪一堵墙？（零基础通俗脉络）**
1. **Gen 1 · 随机马尔可夫采样（DDPM，50–1000 NFE）**：把去噪写成步步随机加抖动的马尔可夫链。受限于 Feller 定理（单步必须极小才能用单高斯近似），轨迹曲折抖动、推理极慢，但奠定了“稳定免配分函数的多模态生成”基石。
2. **Gen 2 · 确定性跳步（DDIM，10–20 NFE）**：发现 DDPM 训练损失只依赖单时刻边缘 $q(x_t\mid x_0)$，于是构造共享边缘的非马尔可夫推理公式；令 $\eta=0$ 彻底关掉中途随机抖动，**100% 复用原 DDPM 权重、零重训**直接跳步提速 **10–50×**（成为 Diffusion Policy 真机 10 Hz 部署标配）。
3. **Gen 3 · 高阶 ODE 跳步求解器（EDM Heun / DPM-Solver++，5–15 NFE）**：既然确定性采样本质是在解连续 Probability Flow ODE，就不再用笨重的一阶欧拉沿起点切线冲偏，而是用二阶 Heun 测终点斜率纠偏，或用 DPM-Solver++ 把线性衰减解析积分——在同样弯曲的扩散轨道上把步数压进 **5–15 步**（如 RDT-1B 仅需 5 步）。
4. **Gen 4 · 换掉弯曲轨道本身（Flow Matching / Rectified Flow，2–10 NFE）**：与其在盘山公路上苦练高阶漂移，不如**直接修一条笔直高速公路**！OT-CFM 用线性插值 $x_t=(1-t)x_0+tx_1$ 取代复杂三角方差日程，Rectified Flow 再用 Reflow 重配无交叉端点把路彻底拉直，让最便宜的 1-NFE 前向欧拉 **4–10 步**即可达到 50 Hz 灵巧控制（$\pi_0\sim\pi_1$、GR00T N1、SmolVLA 全面采用）。
5. **Gen 5 · 把监督对象从“切线”升级为“弦 / 终点”（Consistency / Shortcut / MeanFlow / Drift-WAM，1–2 NFE）**：如图解 ④ 左下所示，哪怕在平滑曲线 $x(t)=t^2$ 上从 $t=1$ 回到 $0$，起点瞬时切线速度是 $v=2$，一阶欧拉单步跨出去直接冲过头落到 $1-2=-1$（丢掉整整 $d^2=1$ 的弯曲误差）；**MeanFlow** 改学区间平均速度弦 $u=1$、**Consistency** 改学轨迹终点 $f_\theta(x_t,t)=x_0$、**Shortcut** 改学步长条件位移 $s_\theta(x_t,t,d)$，从而实现真正 **1–2 步精准直达**！

| 演化代际 | 代表算法 | 典型 NFE | 底层方程与轨迹几何 | 核心提速原理 | 代表 VLA / WAM |
|---|---|---:|---|---|---|
| **Gen 1 · 随机马尔可夫** | **DDPM** (2020) | 50 – 1000 | 离散马尔可夫链 / Reverse VP-SDE，曲折抖动 | 确立去噪扩散范式；反向步长需极小才近似单高斯 | Diffusion Policy（训练） |
| **Gen 2 · 确定性跳步** | **DDIM** (2021) | 10 – 20 | 非马尔可夫推理族（$\eta=0$ 等价 PF-ODE 欧拉） | 100% 复用 DDPM 权重，利用单时刻边缘跳步提速 10–50× | Diffusion Policy（部署）、Octo |
| **Gen 3 · 高阶 ODE 跳步** | **EDM Heun / DPM-Solver++** (2022) | 5 – 15 | 连续 PF-ODE + 二阶梯形校正 / 半线性指数积分 | 消除一阶欧拉的弯曲截断误差，同等 NFE 精度剧增 | **RDT-1B**（5 步 DPM++）、DIAMOND |
| **Gen 4 · 直线流匹配** | **Flow Matching / Rectified Flow** (2023–25) | 2 – 10 | OT 直线插值 ODE + Reflow 二次拉直 | 彻底抛弃弯曲噪声日程，让路径变直使小步数欧拉精准 | **$\pi_0 / \pi_{0.5} / \pi_1$、GR00T N1、SmolVLA** |
| **Gen 5 · 单步直出算法** | **Consistency / Shortcut / MeanFlow / Drift-WAM** (2024–26) | **1 – 2** | 轨迹终点一致映射 / 步长 $d$ 自举 / 区间平均速度弦（JVP） | 把监督对象从“瞬时切线”升级为“整段弦或终点”，彻底绕开 $O(d^2)$ 切线误差 | **Consistency Policy、Dreamer 4、Drift-WAM** |

> [先在 Lab 14 比较切线、弦和终点](./Diffusion_Flow_Lab.html#one)。给定轨迹 $x(t)=t^2$，从 1 回到 0，起点切线速度为 2，欧拉一步落在 $1-2=-1$（漏掉 $d^2=1$）；区间平均速度是 1，按弦走才精准落在 0。Consistency 学“最后在哪”，Shortcut 学“指定步长怎么走”，MeanFlow 学“整个区间的平均速度”。§6.2 用生成时间递增，§6.3 用噪声在 1 的反向约定，所以 MeanFlow 的一步更新是 $z_0=z_1-u_\theta(z_1,0,1)$。

即便 Flow Matching 已将步数压到 4–10 步，在**端侧低算力机器人（无人机、移动操作器、边缘 Jetson）**以及**大规模视频-动作联合世界模型（WAM）**中，多次前向迭代仍是核心延迟瓶颈；同时，纯模仿学习（BC）无法超越人类示范上限。2024–2026 年的五项里程碑工作分别打通了**“单步推理”**与**“流策略在线 RL”**两座大山。

### 6.1 Consistency Models & Consistency Policy：沿 PF-ODE 的自一致性蒸馏（RSS 2024）

Song et al.（[`arXiv:2303.01469`](https://arxiv.org/pdf/2303.01469)）提出 **Consistency Models**：给定一条 Probability Flow ODE 轨迹 $\{x_t\}_{t \in [\epsilon, T]}$，直接学习一个一致性函数 $f_\theta(x_t, t)$，满足两点核心约束：
1. **边界条件**：$f_\theta(x_\epsilon, \epsilon) = x_\epsilon$（通过类似 EDM 的跳跃连接 $c_{\text{skip}}(\epsilon)=1, c_{\text{out}}(\epsilon)=0$ 严格保证）；
2. **轨迹自一致性**：同一条 ODE 轨迹上的任意两点 $(x_t, t)$ 与 $(x_{t'}, t')$ 必须映射到同一个干净终点：$f_\theta(x_t, t) = f_\theta(x_{t'}, t')$。

**Consistency Policy**（Prasad et al., Stanford / Princeton, RSS 2024, [`arXiv:2405.07503`](https://arxiv.org/pdf/2405.07503)）进一步采用 **Consistency Trajectory Models (CTM)** 将其落地到机器人视觉运动控制：

![Consistency Policy 沿 PF-ODE 的 CTM 自一致性蒸馏](../figures/diffusion_flow_matching/fig09_consistency_policy_ctm.png)
*原图来源：Prasad et al., **Consistency Policy: Accelerated Visuomotor Policies via Consistency Distillation**, [`arXiv:2405.07503`](https://arxiv.org/pdf/2405.07503#page=4), Fig. 2, PDF 第 4 页。*

> **原图解读（Consistency Policy Fig. 2）**：学生网络 $g_\theta(x_t, t, s; o)$ 接收任意起始时间 $t$ 与目标时间 $s$（$0 \le s < u < t \le T$）。训练时，先用预训练 EDM 教师模型（`stopgrad`，绿色箭头）从 $t \to u$ 精确积分一步得到 $x_u$，再分别用学生模型从 $t \to s$（蓝色，保留梯度）与 `stopgrad` 学生模型从 $u \to s$（橙色）映射到同一时刻 $s$，并统一投影回 $s \to 0$ 的真实动作空间计算距离损失 $\mathcal{L}_{\text{CTM}}$，再叠加去噪得分匹配项防止坍塌：
> $$\mathcal{L}_{\text{CP}} = \alpha\,\mathcal{L}_{\text{CTM}} + \beta\,\mathcal{L}_{\text{DSM}}$$
> **机器人实机技巧**：推理时若仅需极速控制，只需 **1 步前向** $x = g_\theta(z, T, 0; o)$（注意作者发现用低方差初始采样 $z \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ 替代标准 $\mathcal{N}(\mathbf{0}, T^2\mathbf{I})$ 可避免动作越界离群值）；若需更高精度，可在不重训的情况下切换至 **3 步链式采样（Chaining）**，在 Robomimic、Push-T、Franka Kitchen 及真实插拔/垃圾清理任务上实现约 **10× 推理加速**而成功率基本持平。

### 6.2 Shortcut Models：单阶段、无教师的步长条件自举（ICLR 2025）

Consistency Distillation 仍需两阶段“先训教师、再蒸馏”。Frans et al.（UC Berkeley, [`arXiv:2410.12557`](https://arxiv.org/pdf/2410.12557)）提出 **Shortcut Models**，将步长 $d \in [0, 1]$ 直接作为网络条件输入 $s_\theta(x_t, t, d)$，在同一套单阶段训练中把 Flow Matching 与少步自一致性融为一体：

![Shortcut Models 训练概览：d=0 流匹配与 2d 自一致性拼接](../figures/diffusion_flow_matching/fig10_shortcut_models_overview.png)
*原图来源：Frans et al., **One Step Diffusion via Shortcut Models**, [`arXiv:2410.12557`](https://arxiv.org/pdf/2410.12557#page=4), Fig. 3, PDF 第 4 页。*

> **原图解读（Shortcut Models Fig. 3）**：传统扩散/流匹配模型（上行 a）只监督瞬时切线速度 $v_\theta(x_t, t)$，大步长跳跃会因轨迹弯曲偏向均值；Shortcut Models（下行 b）在同一个 mini-batch 中将样本一分为二：
> - **小步长锚定（$d = 0$）**：退化为标准 OT-CFM，回归经验速度 $(x_1 - x_0)$，保证细步长 ODE 准确；
> - **二叉树递归自举（$d > 0$）**：连续走两步长为 $d$ 的预测，将其位移均值作为步长 $2d$ 的自举目标 $s_{\text{target}} = \frac{1}{2}s_\theta(x_t, t, d) + \frac{1}{2}s_\theta(x'_{t+d}, t+d, d)$：
> $$\mathcal{L}^{\text{S}}(\theta) = \mathbb{E}\!\left[\underbrace{\|s_\theta(x_t, t, 0) - (x_1 - x_0)\|^2}_{\text{Flow Matching}} + \underbrace{\|s_\theta(x_t, t, 2d) - \operatorname{sg}(s_{\text{target}})\|^2}_{\text{Self-Consistency}}\right]$$
> 这一思想因极简高效，已迅速向具身世界模型扩散——例如 Google DeepMind **Dreamer 4**（[`arXiv:2509.24527`](https://arxiv.org/abs/2509.24527)）正是采用 **Shortcut Forcing** 实现了单 GPU 实时交互的视频世界模型。

### 6.3 MeanFlow：平均速度场与 MeanFlow Identity（Geng et al., CMU & MIT, 2025）

Shortcut Models 依赖离散二叉树步长网格；Geng et al.（含 Kaiming He 与 Zico Kolter，[`arXiv:2505.13447`](https://arxiv.org/pdf/2505.13447)）给出了更优雅的连续解析解——直接建模从时刻 $r$ 到 $t$ 的**区间平均速度场（Average Velocity）** $u(z_t, r, t) \triangleq \frac{1}{t-r}\int_r^t v(z_\tau, \tau)\,\mathrm{d}\tau$：

![MeanFlow 瞬时速度与平均速度场几何对照](../figures/diffusion_flow_matching/fig11_meanflow_average_velocity.png)
*原图来源：Geng et al., **Mean Flows for One-step Generative Modeling**, [`arXiv:2505.13447`](https://arxiv.org/pdf/2505.13447#page=4), Fig. 3, PDF 第 4 页。*

> **原图解读（MeanFlow Fig. 3）**：最左图一针见血地对比了 Flow Matching 与 MeanFlow 的几何差异——瞬时速度 $v$ 仅与曲线**相切**，而平均速度 $u(z_t, r, t)$ 直接对准从 $r$ 到 $t$ 的**弦位移向量** $(t-r)u(z_t, r, t)$！一旦学准了 $u_\theta$，推理时无需任何数值积分，只需 **1 次网络评估** $u_\theta(\epsilon, 0, 1)$ 即可一步直达数据分布。

**核心推导（MeanFlow Identity）**：将定义式 $(t-r)u(z_t, r, t) = \int_r^t v(z_\tau, \tau)\,\mathrm{d}\tau$ 两边对 $t$ 求全导数（固定 $r$），由乘积法则与微积分基本定理立得：
$$u(z_t, r, t) = v(z_t, t) - (t - r)\frac{\mathrm{d}}{\mathrm{d}t}u(z_t, r, t), \qquad \frac{\mathrm{d}}{\mathrm{d}t}u(z_t, r, t) = v(z_t, t)\,\partial_z u + \partial_t u$$
右端的全导数恰好是函数 $u_\theta(z, r, t)$ 沿切向量 $[v, 0, 1]$ 的一次 **Jacobian-Vector Product（JVP）**，在 PyTorch 中一行 `torch.func.jvp`（或 JAX 中 `jax.jvp`）即可精确高效求得！无需教师模型、无需蒸馏、无需课程调度，仅用 $r=t$ 退化为 CFM、$r<t$ 回归 $\operatorname{sg}(v - (t-r)\,\text{JVP})$ 即可端到端训练，在 ImageNet 256×256 上 1-NFE 达 FID 3.43，为新一代原生单步 VLA / WAM 提供了最干净的数学基座。

### 6.4 Flow Policy Optimization (FPO)：破解流匹配 VLA 的在线 RL 后训练难题（ICRA 2026）

当 $\pi_0$ 等 Flow Matching VLA 通过监督模仿学习（SFT）训练完成后，如果希望通过在线交互强化学习（PPO / GRPO）自我纠错并突破人类示范上限，会立刻撞上一堵数学高墙：**流匹配策略的对数似然 $\log \pi_\theta(\mathbf{a}\mid s)$ 需要对 ODE 轨迹求散度积分（Hutchinson trace estimator），计算代价极高且方差巨大，导致标准 PPO 重要性采样比率 $\frac{\pi_\theta(a\mid s)}{\pi_{\theta_{\text{old}}}(a\mid s)}$ 无法直接计算！**

Lyu et al.（ICRA 2026, [`arXiv:2510.09976`](https://arxiv.org/pdf/2510.09976)）提出 **FPO（Flow Policy Optimization）**：

![FPO Flow Policy Optimization 在线强化学习框架](../figures/diffusion_flow_matching/fig12_fpo_rl_flow_vla.png)
*原图来源：Lyu et al., **Reinforcement Fine-Tuning of Flow-Matching Policies for Vision-Language-Action Models**, [`arXiv:2510.09976`](https://arxiv.org/pdf/2510.09976#page=3), Fig. 1, PDF 第 3 页。*

> **原图解读（FPO Fig. 1）**：FPO 冻结基础 $\pi_0$ 解码器与编码器，在潜动作块空间学习流匹配 Actor $\pi_\theta(x_1 \mid s)$，交互时将每条轨迹对应样本的旧 CFM 损失 $\ell_{\text{cfm}}(x_t \mid s_t; \theta_{\text{old}})$ 缓存至滑动窗口缓冲区；更新阶段在**完全相同的 $(s_t, x_t)$ 样本与噪声切片上**重新评估当前 CFM 损失，计算逐样本损失改善量：
> $$\Delta\ell_{\text{cfm}, t} = \ell_{\text{cfm}}(x_t \mid s_t; \theta_{\text{old}}) - \ell_{\text{cfm}}(x_t \mid s_t; \theta)$$
> 将批归一化后的 $\Delta\ell_{\text{cfm}, t}$ 经单调指数映射为**无似然概率比率代理（likelihood-free ratio proxy）**，再结合潜空间 Q-Ensemble 估计的优势函数 $\hat{A}_t$ 执行 PPO 截断代理目标更新。在 ALOHA 双臂 Transfer Cube 任务上，FPO 自动将 $\pi_0$ 基线的侧抓失败模式纠偏为稳定顶抓，成功率从 **40% 跃升至 65%**，并在 LIBERO-Long 上持续超越 OpenVLA、Octo、GRAPE 与 $\pi_0$-FAST。

### 6.5 Drift-WAM：面向单步世界动作模型的分支定制目标（2026-12）

在将视频生成世界模型与动作生成耦合的 **WAM（World Action Model）** 中（如 DreamZero、LingBot-VA、Fast-WAM），即便通过跳过视频迭代将视频分支降为单次前向，**动作分支的 10 步迭代采样仍主导推理延迟**；但如果直接将流匹配动作采样强压为 1 步，RoboTwin 2.0 成功率会从 **93.1% 暴跌至 68.9%**。

Koo et al.（Meta / KAIST, 2026-12, [`arXiv:2612.29867`](https://arxiv.org/pdf/2612.29867)）提出 **Drift-WAM**，无需任何预训练多步教师或蒸馏阶段：

![Drift-WAM 单步世界动作模型的 FVA 与 Drifting 定制目标](../figures/diffusion_flow_matching/fig13_driftwam_one_step_objectives.png)
*原图来源：Koo et al., **Drift-WAM: Tailoring Video and Action Objectives for One-Step World-Action Models**, [`arXiv:2612.29867`](https://arxiv.org/pdf/2612.29867#page=5), Fig. 3, PDF 第 5 页。*

> **原图解读（Drift-WAM Fig. 3）**：作者指出单步控制成败不取决于“视频画质有多高”，而取决于“视频单次前向隐藏特征含多少未来状态信息”与“动作头能否一步覆盖多模态分布”，因此为双分支量身定制目标：
> 1. **视频分支 — Future Video Alignment (FVA)**：推理时未来潜帧槽位填满纯高斯噪声 $\epsilon_v$ 仅做 1 次前向得到 $h_\theta$；训练时用 EMA 目标网络提取真实轻噪未来帧的 Key/Value，直接以 $\mathcal{L}_{\text{FVA}}$ 对齐单次前向的未来 Token KV 表征，显式把未来物理动态注入单步特征；
> 2. **动作分支 — 逐分量漂移损失（Per-Component Drifting Loss）**：针对机器人连续关节角与二值夹爪指令统计特性迥异的特点，按动作分量独立计算分布匹配漂移损失，避免某一分量偏差干扰其他分量的吸引/排斥力。
> 最终在 RoboTwin 2.0（50 项任务）上以 **45.5 ms/chunk**（较 10 步基座提速 **3.9×**）取得 **92.6% 平均成功率**，且在 4 项真机任务上创下单步 WAM 最高平均成功率。

---

## 7. 工程实战指南：踩坑清单与选型决策树

### 7.1 具身 Diffusion / Flow Matching 六大工程踩坑清单

1. **动作归一化与夹爪二值分量**：
   - 连续关节/末端增量常用 Min-Max 至 $[-1, 1]$ 或 1%/99% 分位数归一化（$\pi_0$/OpenVLA 防离群点压扁有效区间）；
   - **切勿忘记记录本体专属反归一化统计量**（`norm_stats.json`），否则加载他人权重直接推理会导致机械臂剧烈抖动甚至撞限位；
   - 夹爪（Gripper）属于准二值离散信号，在 Flow Matching 中混合计算统一 L2 损失时易被高维关节淹没，可单独加权或采用 Drift-WAM 式逐分量损失。
2. **预测长度 $H$（$T_p$）与执行前缀 $T_a$ 的延迟权衡**：
   - $T_a$ 越长，平均算力越省、动作越平滑，但**纠错盲区越长**（杯子滑移时来不及重规划）；
   - 经验基线：10–20 Hz 任务取 $T_p=16, T_a=8$；50 Hz 灵巧操作（$\pi_0$）取 $T_p=50, T_a=25$ 或配合 **Real-Time Chunking (RTC) / 异步队列 + 轨迹重叠平滑（Temporal Ensembling）**。
3. **Prefix KV Cache 是 50 Hz 实时性的生命线**：
   - 若把 VLM 与动作专家放进同一个全双向 Transformer 而不切分 Blockwise Causal Mask，10 步 ODE 就会把 3B VLM 连带视觉 Patch 重复算 10 次，延迟暴涨 5–8×。
4. **验证“时间步符号方向”单元测试**：
   - 复现 Flow Matching 代码前，必写 10 行 2D 玩具高斯混合（双峰圆弧）单测：确认训练目标 $u_t$ 与推理步长 $\mathrm{d}t$ 符号完全一致，且 10 步欧拉积分确实落到两个圆弧峰上而非发散到无穷远。
5. **评估推理延迟必须测端到端闭环，而非仅测单次前向**：
   - 真实机器人延迟 = 相机采集与同步 + 图像预处理 + VLM 前缀前向 + $N$ 步动作专家前向 + 反归一化/通信 + 低层 PD 跟踪。
6. **区分“画质/验证损失低”与“闭环真机成功”**：
   - 较低的离线验证集 MSE/CFM Loss 不必然等价于更高闭环成功率（参见 [`arXiv:2612.34519`](https://arxiv.org/abs/2612.34519) 盲策略下限与 [`arXiv:2612.30659`](https://arxiv.org/abs/2612.30659) 无动作偏差实验），必须以固定随机种子的闭环仿真/真机评测为准。

### 7.2 面向实际项目的动作头选型决策

- **单机小样本（50–500 条示范）、固定工位桌面操作** → **Diffusion Policy（1D U-Net + FiLM + 10–16 步 DDIM）**，调参最省心、收敛最快；如需边缘低延迟加配 **Consistency Policy（1–3 步）**。
- **跨任务/跨本体通用 VLA、50 Hz 灵巧操作** → **VLM + MoT Flow Matching（$\pi_0$ / $\pi_{0.5}$ / SmolVLA / LingBot-VLA）**，采用 Beta 偏高噪声采样 + Prefix KV Cache + 10 步欧拉积分；大规模预训练阶段建议参考 $\pi_{0.5}$ 先用 **FAST** 离散冷启动再接 Flow 后训练。
- **双臂多自由度协同、强几何约束** → **DiT Flow/Diffusion（RDT-1B / GR00T N1 / adaLN-Zero）** + 统一物理动作空间与本体路由。
- **已有强 Flow VLA，想进一步超越人类示范上限** → 接入 **FPO**（在线无似然 RL）或 **RECAP**（优势条件离线/在线 RL）。
- **视频-动作联合 WAM 且需要 <50 ms 极速响应** → 关注 **Shortcut Models / MeanFlow / Drift-WAM** 单步原生训练范式。

---

## 8. 完整参考论文书架与原图来源索引

### 8.1 本专题新下载经典论文（`papers/Diffusion_FlowMatching/`）

1. Ho, Jain, Abbeel (2020). *Denoising Diffusion Probabilistic Models* (NeurIPS 2020). [`arXiv:2006.11239`](https://arxiv.org/abs/2006.11239) · PDF: `papers/Diffusion_FlowMatching/200619_DDPM_Denoising_Diffusion_Probabilistic_Models.pdf`
2. Song, Meng, Ermon (2021). *Denoising Diffusion Implicit Models* (ICLR 2021). [`arXiv:2010.02502`](https://arxiv.org/abs/2010.02502) · PDF: `papers/Diffusion_FlowMatching/201006_DDIM_Denoising_Diffusion_Implicit_Models.pdf`
3. Song et al. (2021). *Score-Based Generative Modeling through Stochastic Differential Equations* (ICLR 2021). [`arXiv:2011.13456`](https://arxiv.org/abs/2011.13456) · PDF: `papers/Diffusion_FlowMatching/201126_ScoreSDE_Score_Based_Generative_Modeling_through_SDEs.pdf`
4. Karras et al. (2022). *Elucidating the Design Space of Diffusion-Based Generative Models (EDM)* (NeurIPS 2022). [`arXiv:2206.00364`](https://arxiv.org/abs/2206.00364) · PDF: `papers/Diffusion_FlowMatching/220601_EDM_Elucidating_the_Design_Space_of_Diffusion_Models.pdf`
5. Liu, Gong, Liu (2023). *Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow* (ICLR 2023). [`arXiv:2209.03003`](https://arxiv.org/abs/2209.03003) · PDF: `papers/Diffusion_FlowMatching/220907_RectifiedFlow_Flow_Straight_and_Fast.pdf`
6. Lipman et al. (2023). *Flow Matching for Generative Modeling* (ICLR 2023). [`arXiv:2210.02747`](https://arxiv.org/abs/2210.02747) · PDF: `papers/Diffusion_FlowMatching/221006_FlowMatching_Flow_Matching_for_Generative_Modeling.pdf`
7. Peebles & Xie (2023). *Scalable Diffusion Models with Transformers (DiT)* (ICCV 2023). [`arXiv:2212.09748`](https://arxiv.org/abs/2212.09748) · PDF: `papers/Diffusion_FlowMatching/221219_DiT_Scalable_Diffusion_Models_with_Transformers.pdf`
8. Song et al. (2023). *Consistency Models* (ICML 2023). [`arXiv:2303.01469`](https://arxiv.org/abs/2303.01469) · PDF: `papers/Diffusion_FlowMatching/230302_ConsistencyModels_Consistency_Models.pdf`
9. Prasad et al. (2024). *Consistency Policy: Accelerated Visuomotor Policies via Consistency Distillation* (RSS 2024). [`arXiv:2405.07503`](https://arxiv.org/abs/2405.07503) · PDF: `papers/Diffusion_FlowMatching/240513_ConsistencyPolicy_Accelerated_Visuomotor_Policies.pdf`
10. Frans et al. (2025). *One Step Diffusion via Shortcut Models* (ICLR 2025). [`arXiv:2410.12557`](https://arxiv.org/abs/2410.12557) · PDF: `papers/Diffusion_FlowMatching/241016_ShortcutModels_One_Step_Diffusion_via_Shortcut_Models.pdf`
11. Geng et al. (2025). *Mean Flows for One-step Generative Modeling*. [`arXiv:2505.13447`](https://arxiv.org/abs/2505.13447) · PDF: `papers/Diffusion_FlowMatching/250519_MeanFlow_Mean_Flows_for_One_Step_Generative_Modeling.pdf`
12. Lyu et al. (2026). *Reinforcement Fine-Tuning of Flow-Matching Policies for Vision-Language-Action Models (FPO)* (ICRA 2026). [`arXiv:2510.09976`](https://arxiv.org/abs/2510.09976) · PDF: `papers/Diffusion_FlowMatching/251011_FPO_Reinforcement_Fine_Tuning_of_Flow_Matching_VLA.pdf`
13. Koo et al. (2026). *Drift-WAM: Tailoring Video and Action Objectives for One-Step World-Action Models*. [`arXiv:2612.29867`](https://arxiv.org/abs/2612.29867) · PDF: `papers/Diffusion_FlowMatching/261218_DriftWAM_One_Step_World_Action_Models.pdf`

### 8.2 配套具身 VLA 书架论文（`papers/EAI-2/`, `papers/EAI-3/`, `papers/EAI-4/`）

- Chi et al. (2023). *Diffusion Policy* · [`arXiv:2303.04137v5`](https://arxiv.org/abs/2303.04137) · `papers/EAI-3/`
- Octo Model Team (2024). *Octo* · [`arXiv:2405.12213v2`](https://arxiv.org/abs/2405.12213) · `papers/EAI-4/`
- Liu et al. (2024). *RDT-1B* · [`arXiv:2410.07864v2`](https://arxiv.org/abs/2410.07864) · `papers/EAI-2/`
- Black et al. (2024/2025). *$\pi_0$ / $\pi_{0.5}$* · [`arXiv:2410.24164v4`](https://arxiv.org/abs/2410.24164) · [`arXiv:2504.16054v1`](https://arxiv.org/abs/2504.16054) · `papers/EAI-2/`
- NVIDIA GEAR (2025). *Isaac GR00T N1* · [`arXiv:2503.14734v2`](https://arxiv.org/abs/2503.14734) · `papers/EAI-2/`
- Shukor et al. (2025). *SmolVLA* · [`arXiv:2506.01844v1`](https://arxiv.org/abs/2506.01844) · `papers/EAI-2/`

### 8.3 正文引用原图来源清单（13 张裁剪原图）

| 正文插图文件 | 原始论文与 arXiv | 原图编号与物理 PDF 页码 |
|---|---|---|
| `fig06_diffusion_policy_representations.png` | Chi et al., Diffusion Policy (`2303.04137v5`) | Fig. 1, PDF p. 1 |
| `fig08_pi0_flow_vla_overview.png` | Black et al., $\pi_0$ (`2410.24164v4`) | Fig. 3, PDF p. 4 |
| `fig01_ddpm_graphical_model.png` | Ho et al., DDPM (`2006.11239`) | Fig. 2, PDF p. 2 |
| `fig02_score_sde_overview.png` | Song et al., Score SDE (`2011.13456`) | Fig. 2, PDF p. 4 |
| `fig03_flow_matching_ot_vs_diffusion.png` | Lipman et al., Flow Matching (`2210.02747`) | Fig. 2, PDF p. 6 |
| `fig04_rectified_flow_straightening.png` | Liu et al., Rectified Flow (`2209.03003`) | Fig. 2, PDF p. 4 |
| `fig05_dit_architecture.png` | Peebles & Xie, DiT (`2212.09748`) | Fig. 3, PDF p. 3 |
| `fig07_diffusion_policy_overview.png` | Chi et al., Diffusion Policy (`2303.04137v5`) | Fig. 2, PDF p. 3 |
| `fig09_consistency_policy_ctm.png` | Prasad et al., Consistency Policy (`2405.07503`) | Fig. 2, PDF p. 4 |
| `fig10_shortcut_models_overview.png` | Frans et al., Shortcut Models (`2410.12557`) | Fig. 3, PDF p. 4 |
| `fig11_meanflow_average_velocity.png` | Geng et al., MeanFlow (`2505.13447`) | Fig. 3, PDF p. 4 |
| `fig12_fpo_rl_flow_vla.png` | Lyu et al., FPO (`2510.09976`) | Fig. 1, PDF p. 3 |
| `fig13_driftwam_one_step_objectives.png` | Koo et al., Drift-WAM (`2612.29867`) | Fig. 3, PDF p. 5 |

### 8.4 本专题自绘原理可视化图与电路架构图清单（12 组 SVG + 超清 PNG）

- **4 组零基础数学原理可视化总图**：`visual_01_markov_elbo_intuition`（马尔可夫链与 ELBO 权重）、`visual_02_sde_ode_diffusion_bridge`（SDE/ODE 变体与 Fokker–Planck 桥梁）、`visual_03_flow_matching_deep_visual`（Flow Matching 六步与 Rectified Flow 拉直）、`visual_04_five_gen_sampling_evolution`（五代采样演进、单步弦/切线与 VLA 闭环）。
- **8 组网络电路架构图**：`diffusion_model_architecture`、`arch_01_ddpm_unet`、`arch_02_ddim`、`arch_03_score_sde_ncsnpp`、`arch_04_edm_preconditioned`、`arch_05_diffusion_policy_1d_unet`、`arch_06_dit_transformer`、`flow_matching_architecture`。

---

## 9. 全文方法名与缩略词全称精讲词典

> 为方便零门槛查阅，本章按四大类别系统收录本文出现过的**全部英文缩略词、数学概念与经典方法名**，逐一给出英文全称、中文译名与在具身 VLA 语境下的核心原理解说。

### 9.1 数学与生成式建模框架缩略词

| 缩略词 | 英文全称 | 中文译名 | 核心原理解说 |
|---|---|---|---|
| **DDPM** | Denoising Diffusion Probabilistic Models | 去噪扩散概率模型 | Ho et al. (2020) 提出的经典离散时间扩散框架：前向按方差日程 $\beta_t$ 逐步加噪，逆向由神经网络预测噪声 $\epsilon_\theta(x_t, t)$ 逐步还原数据，推理通常需 50–1000 步。 |
| **DDIM** | Denoising Diffusion Implicit Models | 去噪扩散隐式模型 | Song et al. (2021) 提出的非马尔可夫推理族：在不重新训练 DDPM 权重的前提下令随机项 $\eta=0$，实现确定性大步跳步采样，将推理步数压缩至 10–20 步。 |
| **SDE** | Stochastic Differential Equation | 随机微分方程 | 包含确定性漂移项与随机布朗运动项的连续时间微分方程，用于统一描述前向加噪与逆向随机采样过程。 |
| **VP-SDE / VE-SDE** | Variance Preserving / Variance Exploding SDE | 方差保持 / 方差爆炸随机微分方程 | Score SDE 论文中两大经典前向加噪族：VP-SDE（对应 DDPM，最终分布收敛到标准正态）与 VE-SDE（对应 SMLD，噪声方差随时间递增）。 |
| **SMLD** | Score Matching with Langevin Dynamics | 基于朗之万动力学的得分匹配 | Song & Ermon (2019) 提出的早期得分生成模型，学习多尺度噪声下的对数密度梯度并通过朗之万动力学采样。 |
| **ODE** | Ordinary Differential Equation | 常微分方程 | 不含随机噪声项的确定性连续演化方程 $\frac{\mathrm{d}x}{\mathrm{d}t} = v_t(x)$，支持欧拉法、Heun、RK45 等高效数值求解器。 |
| **PF-ODE** | Probability Flow Ordinary Differential Equation | 概率流常微分方程 | 与逆向 SDE 具有完全相同边缘概率密度 $p_t(x)$ 的确定性 ODE；它是连接 Diffusion、DDIM、Consistency Models 与 Flow Matching 的核心数学桥梁。 |
| **ELBO** | Evidence Lower Bound | 证据下界（变分下界） | 变分推断中用于最大化观测数据对数似然 $\log p_\theta(x_0)$ 的可优化下界，DDPM 的简化噪声预测损失即由此推导简化而来。 |
| **DSM** | Denoising Score Matching | 去噪得分匹配 | 通过在加噪样本上回归条件得分 $\nabla_{x_t}\log q(x_t\mid x_0)$ 来学习真实分布得分函数的训练目标（在 Consistency Policy 中与 CTM 联合使用防坍塌）。 |
| **EDM** | Elucidating the Design Space of Diffusion-Based Generative Models | 阐明扩散模型设计空间（Karras 框架） | Karras et al. (2022) 提出的模块化扩散工程标准：解耦噪声日程、设计 $c_{\text{skip}}/c_{\text{out}}/c_{\text{in}}$ 预条件缩放使网络输入输出方差恒定为 1，并配合二阶 Heun 求解器。 |
| **CNF / FFJORD** | Continuous Normalizing Flow / Free-Form Jacobian of Reversible Dynamics | 连续归一化流 / 自由形式雅可比可逆动力学 | 通过求解神经网络参数化的连续时间 ODE 将简单先验分布平滑变换为复杂数据分布的生成模型家族；FFJORD (ICLR 2019) 是早期需伴随 ODE 模拟反传的代表作，训练昂贵。 |
| **FM** | Flow Matching | 流匹配 | Lipman et al. (2022/2023) 提出的免模拟 CNF 训练范式：直接用神经网络 $v_\theta(x_t, t)$ 回归推动概率分布演化的时变速度场，免去训练期 ODE 模拟反传。 |
| **CFM** | Conditional Flow Matching | 条件流匹配 | Flow Matching 的可计算实现形式：证明对单个数据样本构造的解析条件速度场 $u_t(x\mid x_1)$ 做 L2 回归，与不可计算的边缘 FM 损失具有完全相同的参数梯度。 |
| **OT / OT-CFM** | Optimal Transport / Optimal Transport Conditional Flow Matching | 最优传输 / 最优传输条件流匹配 | 区分高斯条件 OT 路径与使用 OT 耦合来选择端点对。直线插值本身不保证整体配对最优，也不保证边缘流只需一步。 |
| **RF** | Rectified Flow | 矫正流 / 直线流 | Liu et al. (2022/2023) 提出的直线插值 ODE 框架，揭示 ODE 求解自动“解交叉（Rewiring）”特性，并提出用 **Reflow** 迭代重训进一步拉直轨迹。 |
| **CM / CD** | Consistency Models / Consistency Distillation | 一致性模型 / 一致性蒸馏 | Song et al. (2023) 提出的 1–2 步生成范式：强迫同一条 PF-ODE 轨迹上的任意两点都直接映射到同一干净终点 $x_0$；CD 指从预训练教师扩散模型蒸馏得到一致性模型。 |
| **CTM** | Consistency Trajectory Models | 一致性轨迹模型 | 将 Consistency Models 从“固定映射到终点 0”推广为“沿 PF-ODE 任意起止时间 $t \to s$ 的跳跃映射 $g_\theta(x_t, t, s)$”，为 Consistency Policy 所采用。 |
| **JVP** | Jacobian-Vector Product | 雅可比-向量积 | 自动微分中的前向模式求导原语（PyTorch `torch.func.jvp` / JAX `jax.jvp`），在 **MeanFlow** 中用于一步精确计算平均速度场的沿着切向量 $[v, 0, 1]$ 的全导数。 |
| **DPM-Solver++** | Diffusion Probabilistic Models Solver ++ | 扩散概率模型高阶专用求解器 | 利用扩散 ODE 半线性结构推导的高阶指数积分器，可在 5–15 步内精确求解扩散采样（RDT-1B 推理仅用 5 步 DPM-Solver++）。 |
| **RK2 / RK45 / Heun** | Runge-Kutta 2nd / 4th-5th Order / Heun's Method | 龙格-库塔法 / 休恩二阶法 | 经典 ODE 数值积分器；Heun 法（又称改进欧拉法 / 预测-校正法）每步评估两次速度场，大幅降低大步长截断误差。 |
| **MSE / L1 / L2** | Mean Squared Error / L1 Norm / L2 Norm | 均方误差 / 绝对误差 / 欧氏平方误差 | 回归损失函数；MSE/L2 是标准 DDPM 与 CFM 的默认损失（隐含条件期望），OpenVLA-OFT 在单峰快速适配中采用并行 L1 回归。 |
| **NFE** | Number of Function Evaluations | 网络前向评估次数 | 衡量生成模型推理计算量的标准指标：1-NFE 代表真正的单步生成（只需跑 1 次网络），10-NFE 代表 10 步积分。 |
| **FID** | Fréchet Inception Distance | 弗雷歇起始距离 | 视觉生成领域的经典分布质量指标（越低越好），在 MeanFlow/DiT/Shortcut 等奠基论文中用于衡量 1-NFE 生成质量。 |
| **EMA** | Exponential Moving Average | 指数移动平均 | 对训练权重做滑动平均（如衰减率 0.999）以平滑优化噪声，几乎所有 Diffusion / Flow Matching / Drift-WAM（目标网络）均依赖 EMA 保证生成稳定性。 |
| **CFG** | Classifier-Free Guidance | 无分类器引导 | 训练时随机丢弃条件，推理时按条件预测与无条件预测的线性外推增强条件跟随（如语言指令或优势标记）；需注意在机器人模仿学习中过强 CFG 可能导致动作越界。 |
| **SNR** | Signal-to-Noise Ratio | 信噪比 | 加噪样本 $x_t$ 中真实信号能量与噪声能量之比；不同时间步采样分布（均匀 / Logit-Normal / Beta）本质上是在重新分配各 SNR 区间的训练算力。 |

---

### 9.2 网络主干、注意力与条件注入缩略词

| 缩略词 | 英文全称 | 中文译名 | 核心原理解说 |
|---|---|---|---|
| **VLM** | Vision-Language Model | 视觉-语言大模型 | 经互联网海量图文预训练的多模态基座（如 PaliGemma、Gemma 3、Qwen2.5-VL、Eagle），在现代 VLA 中充当负责语义与空间理解的 System 2 骨干。 |
| **ViT** | Vision Transformer | 视觉 Transformer | 将图像切分为 Patch Token 后用自注意力编码的视觉主干（如 SigLIP、DINOv2）。 |
| **SigLIP** | Sigmoid Loss for Language Image Pre-Training | Sigmoid 损失图文预训练编码器 | Google 提出的高效视觉编码器（如 SigLIP-SO400M/14），被 PaliGemma、$\pi_0$、OpenVLA 广泛用作图像特征提取器。 |
| **DINOv2** | Self-Distillation with No Labels v2 | 自监督视觉特征编码器 v2 | Meta 提出的强空间几何与细粒度物体特征视觉编码器，常与 SigLIP 拼接提升机器人空间感知精度（如 OpenVLA）。 |
| **U-Net / 1D U-Net / ResBlock** | U-shaped Convolutional Network / Residual Block | U 型编码-解码卷积网络 / 残差块 | 带多尺度跳跃连接的对称卷积架构（DDPM 源自 PixelCNN++ Wide-ResNet）；Diffusion Policy 采用 **1D Temporal U-Net** 沿时间维对动作序列去噪，小数据归纳偏置极强。 |
| **GroupNorm / SiLU (Swish) / Mish** | Group Normalization / Sigmoid Linear Unit / Mish Activation | 组归一化 / SiLU 激活 / Mish 激活 | Diffusion U-Net 标配归一化与平滑非线性激活层（DDPM 用 GroupNorm 取代 WeightNorm，不依赖大 Batch Size）。 |
| **DDPM++ / NCSN++ / FIR** | Improved VP/VE Score U-Nets & Finite Impulse Response Filter | 增强版得分 U-Net 与有限脉冲响应抗混叠滤波器 | Score SDE (`2011.13456`) 提出的 BigGAN 残差块 + $1/\sqrt{2}$ 残差缩放 + FIR 抗混叠上下采样 U-Net 主干，亦是 EDM 的默认裸网络 $F_\theta$。 |
| **PC Sampler / Fourier Features** | Predictor-Corrector Sampler / Random Gaussian Fourier Features | 预测-校正采样器 / 高斯傅里叶特征 | Score SDE 中交替执行逆向 SDE 步（预测）与朗之万动力学步（校正）的采样器；NCSN++ 用随机傅里叶特征编码连续噪声尺度 $\log\sigma$。 |
| **CNN** | Convolutional Neural Network | 卷积神经网络 | 具备局部平移等变性的经典网络结构，常用于早期视觉编码与 1D 时序动作去噪。 |
| **MLP / FFN** | Multi-Layer Perceptron / Feed-Forward Network | 多层感知机 / 前馈网络 | 全连接线性层 + 激活函数模块，用于状态/动作投影、时间步编码与 Transformer 内部每层注意力之后的非线性特征变换（Octo 采用 3 层残差 MLP 作为轻量扩散头）。 |
| **PE (Sinusoidal PE)** | Positional Encoding (Sinusoidal) | 正弦位置编码 | 用多频正弦/余弦函数将连续标量时间步 $t \in [0, 1]$ 或序列位置映射为高维向量的编码层，让速度场网络精准分辨高噪声与低噪声时刻。 |
| **DiT** | Diffusion Transformer | 扩散 Transformer | Peebles & Xie (2023) 提出的纯 Transformer 扩散骨干，配合 `adaLN-Zero` 具备极强规模扩展性，是 RDT-1B、GR00T N1 与多数 WAM 的标准主干。 |
| **MMDiT** | Multimodal Diffusion Transformer | 多模态扩散 Transformer | Stable Diffusion 3 等采用的双流/多流 DiT 变体，为不同模态维护独立投影与 FFN 并在注意力层交互，思路与 VLA 中的 MoT 高度同源。 |
| **MoT** | Mixture-of-Transformers | Transformer 专家混合架构 | $\pi_0$ / $\pi_{0.5}$ / LingBot-VLA / Motus 的核心结构：VLM 专家与 Action Expert 共享每层联合自注意力、独立维护投影与 FFN 权重，兼顾语义保护与轻量高频去噪。 |
| **FiLM** | Feature-wise Linear Modulation | 逐特征线性调制 | 用条件向量回归缩放与平移参数 $(a, b)$，对卷积特征图做逐通道仿射变换 $a \cdot h + b$（Diffusion Policy CNN 版的核心条件注入方式）。 |
| **LN / RMSNorm** | Layer Normalization / Root Mean Square Layer Normalization | 层归一化 / 均方根归一化 | 稳定深层 Transformer 激活尺度的归一化层；RMSNorm 省去均值中心化，为 Gemma / Llama 系列标配。 |
| **adaLN / adaLN-Zero** | Adaptive Layer Normalization (Zero-Initialized) | 自适应层归一化（零初始化门控） | DiT 的标志性模块：由时间步与条件回归 `scale/shift/gate`，且门控参数零初始化使残差块初始为恒等映射，极大稳定深层扩散训练。 |
| **adaRMSNorm** | Adaptive Root Mean Square Normalization | 自适应均方根归一化 | `adaLN-Zero` 的 RMSNorm 版本，被 $\pi_{0.5}$ / $\pi_{0.6}$ / $\pi_{0.7}$ 用于将 Flow Matching 时间步注入 Action Expert 每一层。 |
| **MQA** | Multi-Query Attention | 多查询注意力 | 多个 Query 头共享 1 组 Key/Value 头（如 Gemma 的 8Q / 1KV），大幅减小 KV Cache 显存占用与带宽延迟。 |
| **QKNorm** | Query-Key Normalization | Query-Key 归一化 | 在计算注意力点积前对 Q 和 K 向量做 RMSNorm/LN，防止十亿级 DiT（如 RDT-1B）训练中出现注意力 logit 爆炸。 |
| **KV Cache** | Key-Value Cache | 键值缓存 | 缓存 VLM Prefix（图像 + 语言指令）计算出的历史 Key/Value 张量；在 Flow Matching 推理中使 3B/4B VLM 只需前向 **1 次**，是 50 Hz 实时控制的生命线。 |
| **Cross-Attention / Self-Attention** | Cross-Modal Attention / Self-Attention | 交叉注意力 / 自注意力 | 自注意力用于动作块内部时序连贯与 MoT 联合融合；交叉注意力用于解耦 DiT 动作头读取外部 VLM 特征。 |

---

### 9.3 具身智能、动作接口与训练/评测术语

| 缩略词 | 英文全称 | 中文译名 | 核心原理解说 |
|---|---|---|---|
| **VLA** | Vision-Language-Action Model | 视觉-语言-动作模型 | 直接输入多视角图像、自然语言指令与本体状态，输出机器人动作 $p(a \mid o, \ell)$ 的具身基础策略模型。 |
| **WM** | World Model | 世界模型 | 预测环境在给定状态与动作下未来如何演化的动力学模型 $p(o' \mid o, a)$ 或潜状态模型 $p(z' \mid z, a)$。 |
| **WAM** | World Action Model | 世界动作模型 | 将未来世界状态预测（视频、几何或潜特征）与机器人动作生成耦合在同一系统中的模型 $p(o', a \mid o, \ell)$。 |
| **DoF** | Degrees of Freedom | 自由度 | 机器人关节或末端位姿的独立控制维度（常见单臂 6–7 DoF + 1 夹爪，双臂 14 DoF，移动双臂 18 DoF）。 |
| **RGB / RGB-D** | Red-Green-Blue / RGB + Depth | 彩色图像 / 彩色深度图像 | 机器人最常用的相机视觉输入格式。 |
| **PD Controller** | Proportional-Derivative Controller | 比例-微分控制器 | 机器人底层高频（500–1000 Hz）伺服跟踪控制器，将 VLA 输出的目标关节/末端位置转化为电机力矩。 |
| **BC** | Behavior Cloning | 行为克隆（监督模仿学习） | 直接用专家示范 $(o_t, a_t)$ 做监督拟合策略；简单高效但受限于示范质量上限与分布偏移误差累积。 |
| **SFT** | Supervised Fine-Tuning | 监督微调 | 在预训练基座模型上用目标任务高质量示范进行微调专精。 |
| **RL** | Reinforcement Learning | 强化学习 | 通过环境交互奖励信号优化策略以突破人类示范上限（如 FPO、RECAP）。 |
| **PPO / GRPO / Q-Ensemble** | Proximal / Group Relative Policy Optimization / Critic Ensemble | 近端/组相对策略优化 / Q 值集成评价器 | 主流在线 RL 优化算法；因流匹配策略难以计算精确 $\log\pi$，FPO 引入多网络 **Q-Ensemble** 估计潜动作空间优势函数并结合无似然 CFM 损失差完成截断更新。 |
| **KI** | Knowledge Insulation | 知识绝缘（停梯度训练法） | Physical Intelligence (`2505.23705`) 提出的 VLA 训练法则：用 FAST 离散动作 + Web 文本更新 VLM 骨干，同时用 `stop_gradient` 阻断 Flow Action Expert 梯度回传，防止侵蚀预训练语义。 |
| **OOD** | Out-of-Distribution | 分布外（未见场景/扰动） | 训练数据未覆盖的新物体、光照、相机视角、背景或空间布局；LIBERO-Plus 专门用于检验 VLA 的 OOD 空间鲁棒性。 |
| **CoT** | Chain-of-Thought | 思维链（具身子任务分解） | 让 VLA 在输出底层动作前先以自然语言生成当前高层子任务步骤（如 $\pi_{0.5}$ / $\pi_{0.7}$）。 |
| **DCT / IDCT** | Discrete Cosine Transform / Inverse DCT | 离散余弦变换 / 逆离散余弦变换 | JPEG 图像压缩的数学核心；**FAST** 用 DCT 把高频自相关动作块转入稀疏频域去相关，推理后用 IDCT 还原连续轨迹。 |
| **BPE** | Byte-Pair Encoding | 字节对编码 | NLP 经典子词压缩算法；**FAST** 用 BPE 合并 DCT 量化后的大片零值与高频模式，实现 ~10× 动作 Token 压缩。 |
| **RTC** | Real-Time Chunking | 实时异步动作块执行 | Physical Intelligence 提出的异步执行机制：在执行当前动作块的同时并行推理下一块，并按已承诺前缀平滑衔接，消除高延迟顿挫。 |
| **OXE** | Open X-Embodiment | 开放跨本体机器人数据集 | 汇聚全球 22 种以上机器人构型轨迹的大规模开源预训练数据集。 |
| **DROID** | Distributed Robot Interaction Dataset | 分布式真实场景机器人交互数据集 | 覆盖多站点、多背景、标准化 Franka 硬件的 7.5 万条真实操作数据集，常用于零样本跨场景评测。 |
| **LIBERO / LIBERO-Plus** | Lifelong Benchmark for Robot Manipulation | 终身机器人操作仿真基准（及抗扰动增强版） | 按空间、物体、目标、长程划分的主流 VLA 仿真评测套件；LIBERO-Plus 强化了光照/视角/空间 OOD 评测。 |
| **ALOHA** | A Low-cost Open-source Hardware System for Bimanual Teleoperation | 低成本开源双臂遥操作平台 | 斯坦福提出的经典 14-DoF 50 Hz 双臂操作平台与基准（如 Transfer Cube、叠衣等任务）。 |

---

### 9.4 本文提及的经典方法名全称与一句话定位

| 方法名 / 简称 | 全称 / 原始来源 | 一句话技术定位 |
|---|---|---|
| **IBC** | Implicit Behavioral Cloning (Florence et al., CoRL 2021, `2109.00137`) | 用隐式能量模型（**EBM**, Energy-Based Model）拟合 $E_\theta(o, a)$ 处理多模态动作，但负采样训练不稳定。 |
| **LSTM-GMM** | Long Short-Term Memory + Gaussian Mixture Model | 早期循环网络 + 高斯混合头显式策略基线，高维长视野下表现力有限。 |
| **BeT** | Behavior Transformers (Shafiullah et al., NeurIPS 2022, `2206.11251`) | 用 k-means 动作聚类 + 连续残差偏移建模多模态行为的早期 Transformer 策略。 |
| **ACT (CVAE)** | Action Chunking with Transformers (Conditional Variational Autoencoder) | 基于条件变分自编码器的动作块 Transformer (`2304.13705`) | 基于 CVAE 一次性预测双臂动作块并做时间集成，奠定 Action Chunking 思想。 |
| **Diffuser** | Planning with Diffusion for Flexible Behavior Synthesis (Janner et al., ICML 2022) | 联合状态-动作轨迹扩散规划器 | 同时在扩散输出端联合生成状态与动作轨迹；Diffusion Policy 将观测移作条件输入，大幅降低采样维度并实现真机实时视觉控制。 |
| **SD3 / FLUX** | Stable Diffusion 3 (`2403.03206`) / FLUX (Black Forest Labs) | 新一代流匹配文生图基座模型 | 工业界全面转向 Rectified Flow / OT-CFM + MMDiT 的代表作，验证了 Flow Matching 与 Logit-Normal 采样的超大规模扩展性。 |
| **DreamZero** | World Action Models are Zero-shot Policies (NVIDIA GEAR, `2602.15922`) | 14B Wan2.1 联合视频-动作流匹配 WAM | 用 14B 视频扩散骨干联合生成未来视觉帧与机器人动作块，代表重量级在线联合想象 WAM 路线。 |
| **LingBot-VA** | Causal World Modeling for Robot Control (Robbyant, `2601.21998`) | 因果自回归扩散 MoT 世界动作模型 | 在 MoT 架构中引入因果真实观测闭环注入与预测-执行异步流水线的视频-动作 WAM。 |
| **Fast-WAM** | Do World Action Models Need Test-time Future Imagination? (`2603.16666`) | 训练期视频监督 + 推理期跳过视频 WAM | 推理跳过视频采样降至 190 ms，系统拆解“训练期未来表征收益”与“推理期在线想象代价”。 |
| **GRAPE** | Generalizing Robot Policy via Preference Alignment (`2411.19309`) | 基于偏好对齐的 VLA 后训练基线 | 通过轨迹级偏好优化微调 VLA 的代表性方法，在 FPO 论文中作为 LIBERO-Long 核心对照基线。 |
| **Diffusion Policy (DP)** | Visuomotor Policy Learning via Action Diffusion (Chi et al., RSS 2023, `2303.04137`) | 首次将条件动作扩散 + 滚动时域控制引入视觉运动策略，15 项任务平均提分 46.9%。 |
| **DP3** | 3D Diffusion Policy (Ze et al., RSS 2024, `2403.03954`) | 将轻量 3D 点云表征接入 Diffusion Policy，显著提升小样本空间视角泛化。 |
| **RT-2** | Robotic Transformer 2 (Brohan et al., CoRL 2023, `2307.15818`) | Google DeepMind 开创 VLA 范式：动作离散为文本 Token 与网页多模态数据共训。 |
| **OpenVLA / OpenVLA-OFT** | OpenVLA (`2406.09246`) & Optimized Fine-Tuning (`2502.19645`) | 首个 7B 开源自回归 VLA；OFT 改为并行解码 + 动作块 + L1 回归提速 26–50×。 |
| **Octo** | Octo: An Open-Source Generalist Robot Policy (RSS 2024, `2405.12213`) | 块因果跨本体 Transformer + 轻量 3 层 MLP 扩散头，支持快速单卡微调适配新本体。 |
| **RDT-1B** | Robotics Diffusion Transformer 1B (Tsinghua TSAIL, `2410.07864`) | 1.2B 双臂扩散 DiT，$x_0$-prediction + 128 维物理动作空间 + 5 步 DPM-Solver++。 |
| **$\pi_0$ / $\pi_0$-FAST / $\pi_{0.5}$** | Physical Intelligence VLA Trilogy (`2410.24164`, `2501.09747`, `2504.16054`) | 确立 VLM + MoT Flow Matching（$\pi_0$）、DCT+BPE 频域分词（FAST）与 6 路异构共训 + `adaRMSNorm` + 分层 CoT（$\pi_{0.5}$）。 |
| **FAST / FAST+** | Frequency-space Action Sequence Tokenization (`2501.09747`) | 基于 DCT + 量化 + BPE 的通用高频动作压缩分词器，将自回归 VLA 训练提速 5×。 |
| **Isaac GR00T N1** | NVIDIA Generalist Robot 00 Technology N1 (`2503.14734`) | Eagle VLM System 2 + DiT Flow Matching System 1 + Embodiment Tag 多人形路由。 |
| **SmolVLA** | Compact Vision-Language-Action Model (`2506.01844`, LeRobot) | 450M 消费级单卡紧凑 Flow Matching VLA + 客户端-服务端异步推理队列。 |
| **LingBot-VLA** | Robbyant LingBot-VLA (`2601.18692`) | Qwen2.5-VL + MoT Flow Matching + 深度感知空间对齐，2 万小时真机预训练。 |
| **CogACT** | Cognitive Action Model (Microsoft Research Asia, `2411.19650`) | 将认知 VLM 与独立 DiT 扩散动作模块解耦的通用 VLA 架构。 |
| **Consistency Policy (CP)** | Accelerated Visuomotor Policies via Consistency Distillation (RSS 2024, `2405.07503`) | 用 CTM 将 EDM 教师扩散策略蒸馏为 1–3 步极速机器人策略，提速约 10×。 |
| **Shortcut Models** | One Step Diffusion via Shortcut Models (ICLR 2025, `2410.12557`) | 以步长 $d$ 为条件的单阶段自举模型，$d=0$ 做 CFM、$2d$ 拼接自举，免教师蒸馏（启发 Dreamer 4）。 |
| **MeanFlow** | Mean Flows for One-step Generative Modeling (CMU/MIT 2025, `2505.13447`) | 用平均速度场 $u(z, r, t)$、MeanFlow Identity 与 JVP 实现原生免蒸馏单步生成。 |
| **FPO** | Flow Policy Optimization (ICRA 2026, `2510.09976`) | 利用同一样本的 CFM 损失差 $\Delta\ell_{\text{cfm}}$ 构造无似然比率代理，实现 $\pi_0$ 流匹配策略的在线 RL 微调。 |
| **RECAP** | RL with Experience and Corrections via Advantage-conditioned Policies ($\pi^*_{0.6}$, `2511.14759`) | 多任务分布价值函数 + 前缀优势条件提取 + 真机自主轨迹与人类在线纠偏迭代强化学习。 |
| **Drift-WAM** | Tailoring Video and Action Objectives for One-Step WAMs (`2612.29867`) | 视频分支 **FVA**（Future Video Alignment，未来视频特征对齐）+ 动作分支逐分量漂移损失，45.5 ms/chunk 实现无教师单步 WAM。 |
| **DIAMOND** | Diffusion for World Modeling (NeurIPS 2024, `2405.12399`) | 采用 EDM 预条件化与低步采样的像素空间扩散世界模型。 |
| **Dreamer 4** | Training Agents Inside of Scalable World Models (DeepMind 2025, `2509.24527`) | 采用 Causal Tokenizer 与 Shortcut Forcing 实现单 GPU 实时视频世界模型与纯离线拿 Minecraft 钻石。 |
