# DreamerV3 & Dreamer 4 深度解析：从固定超参 RSSM 到离线可扩展视频世界模型

---

## 0. 核心信息卡片

| 维度 | DreamerV3 | Dreamer 4 |
|---|---|---|
| **论文标题** | *Mastering Diverse Domains through World Models* | *Training Agents Inside of Scalable World Models* |
| **发表/时间** | *Nature* (2025) / arXiv:2301.04104 (v1: 2023-01, v2: 2024-04) | arXiv:2509.24527 (2025-09-29) |
| **作者与机构** | Danijar Hafner, Jurgis Pasukonis, Jimmy Ba, Timothy Lillicrap（Google DeepMind / University of Toronto） | Danijar Hafner*, Wilson Yan*, Timothy Lillicrap（Google DeepMind, San Francisco） |
| **开源状态与仓库** | 开源（MIT）：[`danijar/dreamerv3`](https://github.com/danijar/dreamerv3)，**4,057 Stars**（2026-12） | 闭源（论文公开完整算法、损失与超参配方） |
| **本地路径** | `open_repos/WM/dreamerv3/`；`papers/WM-1/230110_DreamerV3_...pdf` | `open_repos/WM/closed_source/Dreamer4/`；`papers/WM-1/250929_Dreamer4_...pdf` |
| **范式定位** | **生成式隐空间 MBRL 世界模型（RSSM）巅峰**：在线交互 + 潜空间想象 Actor-Critic | **可扩展视频世界模型 + 纯离线想象 RL**：Causal Tokenizer + Shortcut Forcing 2D Transformer |
| **核心里程碑** | 单套固定超参横跨 8 大领域 150+ 任务；首个**从零在线交互**（无人类数据/课程）拿到 Minecraft 钻石 | 2B 参数单 H100 达到 **21 FPS**（9.6s 上下文）；首个**纯离线数据**（2.5K 小时 VPT，0 在线交互）用底层键鼠操作拿到 Minecraft 钻石（20,000+ 步长程任务） |

---

## 1. 问题动机与范式定位

### 1.1 DreamerV3：终结强化学习的“跨领域调参脆弱性”
传统 RL 算法高度专化（PPO 需精细优势归一化与大样本、DrQ-v2 依赖视觉增强、MuZero 依赖 MCTS 树搜索与巨量算力），每当跨领域切换（2D Atari → 3D DMLab → 连续控制 DMC → 稀疏奖励开放世界 Minecraft），观测尺度、奖励量级（$10^{-2}$ 到 $10^5$）、视觉复杂度和奖励稀疏度剧变，导致梯度爆炸、表征坍塌或探索停滞。

DreamerV3 的核心科学命题是：**能否通过一组基于归一化（Normalization）、平衡（Balancing）与变换（Transformations）的数学鲁棒性原语，使同一个世界模型算法在不改动任何超参的前提下，覆盖 150+ 异构任务并呈现出随模型规模（12M→400M）与 Replay Ratio 单调提升的 Scaling Law？**

### 1.2 Dreamer 4：从“窄域 RSSM”跃迁至“可扩展视频世界模型 + 纯离线想象 RL”
尽管 DreamerV3 在在线 MBRL 上极为强大，但存在两个结构性天花板：
1. **容量与表征瓶颈**：CNN + 块状 GRU 的 RSSM 擅长低分辨率（$64\times 64$）窄分布环境，难以拟合开放世界（如 $640\times 360$ 复杂 Minecraft 材质、物理交互、UI 合成台、真实世界机器人视频）的复杂对象交互动力学；
2. **在线交互成本与安全约束**：DreamerV3 仍需 1.4K 小时（100M 步）在线交互与抽象合成动作空间（abstract crafting）。在物理机器人等现实场景中，让半训练策略在线试错既昂贵又危险。

与此同时，现有大型交互式视频模型（Oasis、Lucid-v1、MineWorld 乃至 Genie 3）虽视觉多样，但要么**缺乏精准的物体交互与游戏机制保真度**（出现“自动补全幻觉”），要么**多步扩散推理过慢**（需多卡 GPU、仅 2–5 FPS），无法支撑高频 RL 想象训练。

**Dreamer 4 的范式跃迁**在于将两股浪潮合流：
- **架构跃迁**：用 **Causal Tokenizer（400M）+ Block-Causal 2D Transformer Dynamics（1.6B）** 取代 RSSM，总计 2B 参数；
- **生成目标跃迁**：提出 **Shortcut Forcing**（x-space 预测 + x-space bootstrap 损失 + Ramp 权重），仅需 **$K=4$ 步采样**即达 64 步 Diffusion Forcing 质量，单 H100 实现 **21.4 FPS**（超越 Minecraft 20Hz Tick 率）；
- **范式跃迁**：三阶段纯离线范式（世界模型预训练 → 任务 Token + MTP 行为克隆/奖励建模 → 冻结世界模型内 PMPO 想象 RL），**零在线交互**、仅用 2,541 小时 VPT 承包商数据（比 OpenAI VPT 少 100 倍数据），以原始 $640\times 360$ 像素和底层键鼠动作首次纯离线采得钻石。

---

## 2. 整体架构拆解

### 2.1 DreamerV3 架构与跨领域评估全景

![DreamerV3 跨领域基准总览](../figures/dreamerv3/fig1_p1.png)
*原图来源：Paper Fig. 1, PDF 第 1 页（DreamerV3 固定单超参横跨 Atari、ProcGen、DMLab、Minecraft、Atari100k、DMC Proprio/Visual、BSuite 八大基准及从零挖钻石曲线）*

![DreamerV3 视觉实验环境](../figures/dreamerv3/fig2_p2.png)
*原图来源：Paper Fig. 2, PDF 第 2 页（DreamerV3 涵盖的五类代表性视觉领域：Control Suite、Atari、ProcGen、DMLab 与 Minecraft）*

DreamerV3 由三大并发训练的模块组成：**RSSM 世界模型**（编码器 `Encoder`、循环状态空间动力学 `RSSM`、解码器 `Decoder`、奖励头 `rew`、继续标志头 `con`）、**分布式评论家（Critic `val` + EMA 目标 `slowval`）** 与 **策略演员（Actor `pol`）**。其完整前向与想象训练数据流如下：

```mermaid
flowchart LR
    subgraph Env["真实环境 / Replay Buffer"]
        X["观测 x_t (图像/向量)"]
        A_prev["上一动作 a_{t-1}"]
        R_true["真实奖励 r_t / 终止 c_t"]
    end

    subgraph WM["DreamerV3 RSSM 世界模型"]
        Enc["Encoder<br/>(CNN + symlog MLP)"]
        GRU["Block-GRU Sequence Model<br/>h_t = f(h_{t-1}, z_{t-1}, a_{t-1})"]
        Post["Posterior q(z_t | h_t, x_t)<br/>32×64 Unimix 1% Categorical<br/>Straight-Through OneHot"]
        Prior["Prior p(ẑ_t | h_t)<br/>KL Free Bits (≥1 nat)"]
        Dec["Decoder p(x̂_t | h_t, z_t)"]
        Heads["Reward (symexp twohot)<br/>Continue (Binary)"]
    end

    subgraph Imag["潜空间想象展开 (H=15, 无解码)"]
        S0["起始状态 s_t = (h_t, z_t)"]
        Pol["Actor π(a | s)<br/>REINFORCE + ReturnEMA 归一化"]
        Val["Critic v(R | s)<br/>255-bin symexp twohot<br/>+ SlowModel EMA 正则"]
    end

    X --> Enc --> Post
    A_prev --> GRU
    GRU --> Post
    GRU --> Prior
    Post -->|s_t = concat h_t, z_t| Dec
    Post --> Heads
    Post --> S0
    S0 --> Pol -->|a_τ| GRU
    S0 --> Val
    Heads -->|预测 r̂_τ, ĉ_τ| Val
    R_true -.->|Replay Value Loss β_repval=0.3| Val
```

### 2.2 Dreamer 4 架构：Causal Tokenizer + Block-Causal Shortcut Forcing 2D Transformer

![Dreamer 4 想象训练可视化](../figures/dreamer4/fig1_p1.png)
*原图来源：Paper Fig. 1, PDF 第 1 页（Dreamer 4 在世界模型内部通过想象强化学习解决 Minecraft 砍树、挖石、合成石镐、挖钻石等长程任务的解码轨迹）*

![Dreamer 4 世界模型双组件设计](../figures/dreamer4/fig2_p4.png)
*原图来源：Paper Fig. 2, PDF 第 4 页（Dreamer 4 的 Causal Tokenizer 与 Interactive Dynamics Block-Causal 2D Transformer 统一架构，每 4 层包含 3 个 Space Layer + 1 个 Causal Time Layer）*

Dreamer 4 彻底抛弃循环隐状态与像素级 CNN 解码，将 **Causal Tokenizer** 与 **Interactive Dynamics** 统一在同一个高效 2D Block-Causal Transformer 骨架之上：
1. **Causal Tokenizer（400M）**：
   - 将每帧图像切分为 patch tokens，拼接一组可学习 latent tokens；
   - 经块因果编码器（帧内空间全注意力 + 跨帧时间因果注意力）后，通过线性降维 + `tanh` 瓶颈输出紧凑连续潜表示 $z_t$；
   - 因果设计既实现时间压缩，又保证推理期可**逐帧解码**；训练采用 MAE（随机掩码率 $p \sim U(0, 0.9)$）+ MSE + $0.2\times$ LPIPS。
2. **Interactive Dynamics（1.6B）**：
   - 输入交错序列：每个时间步包含**动作 tokens（$S_a$）+ 离散噪声水平/步长 token $(\tau_t, d_t)$ + 空间潜表示 tokens（$S_z=256$ for Minecraft / $512$ for Robotics）+ Register tokens（$S_r$）**；
   - 动作多组件独立编码后与一个通用可学习嵌入求和；对于无动作标注视频，仅输入该可学习嵌入，从而天然支持“海量无标视频 + 少量有标视频”混合预训练；
   - 架构极致加速：**空间/时间注意力解耦**，每 **4 层** 仅放 **1 层 Causal Time Attention**（其余 3 层均为 Space-only Attention），并在所有动力学注意力层使用 **GQA（Grouped-Query Attention）**、Pre-RMSNorm、RoPE、SwiGLU、QKNorm 与 Attention Logit Soft-Capping。
3. **Agent Token 单向隔离设计（防因果混淆）**：
   - Phase 2/3 将任务嵌入作为独立模态 `agent tokens` 插入动力学 Transformer；
   - **注意力掩码规则**：`agent tokens` 可以 attend 自身及其他所有模态（视觉、动作、register），但**其他模态严禁 attend 回 `agent tokens`**。这确保世界模型的未来预测只能受**动作**因果驱动，绝不会被当前“任务标签”泄露而产生乐观幻觉（Causal Confusion）。

```mermaid
flowchart TB
    subgraph P1["Phase 1: World Model Pretraining (纯离线视频 + 可选动作)"]
        V["原始视频 x_{1:T} (640×360, 20FPS)"] --> TokE["Causal Tokenizer Encoder<br/>(MAE dropout p~U(0,0.9), tanh bottleneck)"]
        TokE --> Z["连续潜特征 z_{1:T} (N_z=256)"]
        Z -->|加噪 z̃=(1-τ)z_0+τz_1| Dyn["1.6B Block-Causal 2D Transformer<br/>(3×Space + 1×Causal Time, GQA)"]
        Act["动作 a_t (23二值键 + 121类鼠标)<br/>无动作时用 Learned Emb"] --> Dyn
        TD["离散信号水平 τ_t & 步长 d_t"] --> Dyn
        Dyn -->|Shortcut Forcing x-pred + Ramp Weight| Zhat["预测干净潜特征 ẑ_1"]
    end

    subgraph P2["Phase 2: Agent Finetuning (BC + Reward Modeling)"]
        Task["Task Embedding -> Agent Tokens<br/>(单向注意力隔离: 仅读不写 WM)"] --> Dyn2["预训练 Dynamics Transformer"]
        Dyn2 -->|MTP L=8| PolH["Policy Head p(a_{t+n}|h_t)"]
        Dyn2 -->|MTP L=8| RewH["Reward Head p(r_{t+n}|h_t)<br/>(symexp twohot)"]
    end

    subgraph P3["Phase 3: Imagination Training (冻结 Transformer, 0 在线交互)"]
        Ctx["离线 Context 起始帧 (τ_ctx=0.1)"] --> Roll["K=4 步 Shortcut 自回归展开"]
        Roll --> ValH["Value Head (TD λ-return, symexp twohot)"]
        Roll --> PMPO["PMPO Policy Update<br/>(仅用优势符号 D+/D- + 反向 KL 锚定冻结先验)"]
    end

    P1 --> P2 --> P3
```

---

## 3. 核心算法与数学公式

### 3.1 DreamerV3 核心数学原语

#### （1）RSSM 状态空间方程与平衡自由比特 KL 损失
模型状态由确定性循环状态 $h_t$ 与离散随机状态 $z_t$ 拼接而成 $s_t \doteq \{h_t, z_t\}$（论文 Eq. 1）：
$$
\begin{aligned}
\text{Sequence model: } & h_t = f_\phi(h_{t-1}, z_{t-1}, a_{t-1}) \\
\text{Encoder (Posterior): } & z_t \sim q_\phi(z_t \mid h_t, x_t) \\
\text{Dynamics predictor (Prior): } & \hat{z}_t \sim p_\phi(\hat{z}_t \mid h_t) \\
\text{Reward / Continue / Decoder: } & \hat{r}_t \sim p_\phi(\hat{r}_t \mid s_t),\; \hat{c}_t \sim p_\phi(\hat{c}_t \mid s_t),\; \hat{x}_t \sim p_\phi(\hat{x}_t \mid s_t)
\end{aligned}
$$

世界模型总损失分解为预测损失、动力学损失与表征损失（论文 Eq. 2–3，默认权重 $\beta_{\text{pred}}=1.0, \beta_{\text{dyn}}=1.0, \beta_{\text{rep}}=0.1$）：
$$
\mathcal{L}(\phi) = \mathbb{E}_{q_\phi}\left[\sum_{t=1}^{T} \left(\beta_{\text{pred}}\mathcal{L}_{\text{pred}} + \beta_{\text{dyn}}\mathcal{L}_{\text{dyn}} + \beta_{\text{rep}}\mathcal{L}_{\text{rep}}\right)\right]
$$
$$
\begin{aligned}
\mathcal{L}_{\text{dyn}}(\phi) &= \max\Big(1,\; \mathrm{KL}\big[\mathrm{sg}(q_\phi(z_t \mid h_t, x_t)) \,\|\, p_\phi(z_t \mid h_t)\big]\Big) \\
\mathcal{L}_{\text{rep}}(\phi) &= \max\Big(1,\; \mathrm{KL}\big[q_\phi(z_t \mid h_t, x_t) \,\|\, \mathrm{sg}(p_\phi(z_t \mid h_t))\big]\Big)
\end{aligned}
$$
- **KL Balancing**：通过 `sg(·)` 与 $\beta_{\text{dyn}}:\beta_{\text{rep}} = 10:1$ 强迫先验去拟合后验，而非让后验坍塌向无信息先验；
- **Free Bits（1 nat $\approx$ 1.44 bits）**：当 KL 低于 1 nat 时梯度置零，避免过度压缩视觉细节，同时兼容高复杂度 3D 场景与像素敏感 Atari；
- **1% Unimix Categorical**：$z_t$ 由 32 个独立的 64 类（论文 200M 默认配置）softmax 分布构成，概率强制混合 1% 均匀分布：$p' = 0.99 \cdot \mathrm{softmax}(\ell) + 0.01 \cdot \frac{1}{K}$，彻底消除 logits 趋近确定性导致的 KL 尖峰；采样采用 Straight-Through Estimator（STE）。

#### （2）Symlog 与 Symexp Two-Hot 回归
面对跨越数个数量级的向量观测、奖励与回报，DreamerV3 提出对称对数变换（论文 Eq. 9）：
$$
\mathrm{symlog}(x) = \mathrm{sign}(x)\ln(|x|+1), \qquad \mathrm{symexp}(x) = \mathrm{sign}(x)(\exp(|x|)-1)
$$
对于确定性向量观测，使用 symlog 平方误差；对于可能多峰且量级未知的奖励与 Critic 价值，使用 **255 个指数间隔桶** $B = \mathrm{symexp}(\mathrm{linspace}(-20, +20, 255))$ 的 **Symexp Two-Hot 交叉熵损失**（论文 Eq. 10–11）：
$$
\hat{y} = \mathrm{symexp}\!\left(\mathrm{softmax}(f_\theta(x))^\top B_{\text{lin}}\right), \qquad \mathcal{L}(\theta) = -\mathrm{twohot}(\mathrm{symlog}(y))^\top \log\mathrm{softmax}(f_\theta(x))
$$
核心数学性质：**梯度大小完全与目标标量 $y$ 的量级解耦**，只依赖分配到相邻两桶的概率质量，且输出层权重零初始化保证训练初期预测严格为 0。

#### （3）Critic $\lambda$-Return、EMA 正则与 Actor 百分位 Return 归一化
想象展开 $H=15$ 步（论文记 $T=16$ 个状态，折扣 $\gamma=1-1/333\approx 0.997, \lambda=0.95$）：
$$
R_t^\lambda = r_t + \gamma c_t\Big((1-\lambda)v_t + \lambda R_{t+1}^\lambda\Big), \qquad R_T^\lambda = v_T
$$
Critic 同时在想象轨迹（权重 $\beta_{\text{val}}=1.0$）和 Replay 轨迹（权重 $\beta_{\text{repval}}=0.3$）上优化，并加入指向 EMA 慢目标网络（`slowval`，衰减率 0.02）的正则项 `slowreg=1.0`。

Actor 使用 REINFORCE 加上固定熵系数 $\eta=3\times 10^{-4}$，关键在于**用 5%–95% 分位距的 EMA（ReturnEMA / `Normalize(impl='perc')`）而非方差**做回报缩放，并设下限 $L=1$ 防止稀疏奖励下放大噪声（论文 Eq. 6–7）：
$$
S = \mathrm{EMA}\big(\mathrm{Per}(R_t^\lambda, 95) - \mathrm{Per}(R_t^\lambda, 5),\; 0.01\big), \qquad \mathcal{L}(\theta) = -\sum_{t=1}^{T}\mathrm{sg}\!\left(\frac{R_t^\lambda - v_\psi(s_t)}{\max(1, S)}\right)\log\pi_\theta(a_t \mid s_t) - \eta \mathcal{H}[\pi_\theta(\cdot\mid s_t)]
$$

---

### 3.2 Dreamer 4 核心数学原语

#### （1）Shortcut Forcing（x-space 预测 + x-space Bootstrap + Ramp 权重）
将 Diffusion Forcing（每帧独立采样噪声水平 $\tau_t \in [0, 1]$）与 Shortcut Models（同时条件化于步长 $d \in \{1, 1/2, 1/4, \dots, 1/K_{\max}\}$）融合，并在**数据空间（x-prediction）**参数化（论文 Eq. 6–8）：
$$
\tilde{z}_t = (1-\tau_t)z_0 + \tau_t z_1, \quad z_0 \sim \mathcal{N}(0, I), \qquad \hat{z}_1 = f_\theta(\tilde{z}, \tau, d, a)
$$
为什么弃用传统视频扩散的 v-prediction？作者证明 v-prediction 迫使网络输出高频噪声残差，在长程自回归逐帧展开时会引发高频误差指数累积；转为预测干净特征 $\hat{z}_1$ 后，在最小步长 $d=d_{\min}$ 上做直接 x-space Flow Matching，在较大步长 $d > d_{\min}$ 上将速度空间两步自举（Bootstrap）目标转换并乘以 $(1-\tau)^2$ 缩放回 x-space 误差尺度：
$$
\begin{aligned}
b' &= \frac{f_\theta(\tilde{z}, \tau, d/2, a) - \tilde{z}}{1-\tau}, \qquad z' = \tilde{z} + b'\frac{d}{2}, \qquad b'' = \frac{f_\theta(z', \tau+d/2, d/2, a) - z'}{1-(\tau+d/2)} \\
\mathcal{L}(\theta) &= \begin{cases}
\|\hat{z}_1 - z_1\|_2^2, & d = d_{\min} \\
(1-\tau)^2 \left\|\dfrac{\hat{z}_1 - \tilde{z}}{1-\tau} - \mathrm{sg}\!\left(\dfrac{b'+b''}{2}\right)\right\|_2^2, & d > d_{\min}
\end{cases}
\end{aligned}
$$
再乘以随信号水平线性递增的 **Ramp 损失权重** $w(\tau) = 0.9\tau + 0.1$，抑制高噪声端退化为均值预测的无效梯度。推理期采用 $K=4$ 步（$d=1/4$），并对历史上下文轻度加噪 $\tau_{\text{ctx}}=0.1$ 以消除暴露偏差（Exposure Bias）。

#### （2）Phase 2 多步预测（MTP）与 Phase 3 离线 PMPO 想象 RL
- **Phase 2（BC + Reward Model）**：在任务 Token 输出 $h_t$ 上同时预测未来 $L=8$ 步的动作与奖励（Multi-Token Prediction，论文 Eq. 9）：
  $$\mathcal{L}_{\text{BC+Rew}}(\theta) = -\sum_{n=0}^{L}\ln p_\theta(a_{t+n}\mid h_t) - \sum_{n=0}^{L}\ln p_\theta(r_{t+n}\mid h_t)$$
  其中数据集按 50% 均匀序列 + 50% 任务相关序列混合：BC 损失只作用于相关序列，而视频动力学损失只作用于均匀序列，防止世界模型变得“盲目乐观”。
- **Phase 3（PMPO 想象 RL）**：冻结 1.6B Transformer，仅更新策略头与 Value 头（$\gamma=0.997$，symexp twohot $\lambda$-return）。策略放弃 REINFORCE 的数值优势加权，改用 **PMPO（Policy Optimization via Advantage Sign）**（论文 Eq. 11）：按优势 $A_t = R_t^\lambda - v_t$ 的符号划分为正样本集 $\mathcal{D}^+$ 与负样本集 $\mathcal{D}^-$，配合**反向 KL 散度**约束至冻结的 BC 先验 $\pi_{\text{prior}}$（$\alpha=0.5, \beta=0.3$）：
  $$\mathcal{L}_{\text{PMPO}}(\theta) = \frac{1-\alpha}{|\mathcal{D}^-|}\sum_{i\in \mathcal{D}^-}\ln \pi_\theta(a_i \mid s_i) - \frac{\alpha}{|\mathcal{D}^+|}\sum_{i\in \mathcal{D}^+}\ln \pi_\theta(a_i \mid s_i) + \frac{\beta}{N}\sum_{i=1}^{N}\mathrm{KL}\big[\pi_\theta(a_i\mid s_i)\,\|\,\pi_{\text{prior}}\big]$$
  由于三项天然以 **nats** 计量且丢弃优势幅值，在多任务、跨回报量级离线 RL 中无需 ReturnEMA 即可保持高度稳定。

---

## 4. 源码深度剖析

### 4.1 DreamerV3 本地开源仓库架构与关键代码链路

本地仓库位于 `open_repos/WM/dreamerv3/`（基于 JAX + Ninjax + Elements 实现，版本对应 Nature 2025 最终架构，包含块状 GRU、RMSNorm 与 `Normalize` 百分位模块）：

```text
open_repos/WM/dreamerv3/
├── dreamerv3/
│   ├── agent.py          # Agent 类、loss()、policy()、imag_loss()、repl_loss()、lambda_return()
│   ├── rssm.py           # RSSM（Block-GRU _core, observe, imagine, loss）、Encoder、Decoder
│   ├── configs.yaml      # 单一默认超参 + size1m~size400m 档位 + 各环境配置
│   └── main.py           # 训练/评估入口与并行调度
└── embodied/
    ├── jax/
    │   ├── outs.py       # Categorical/OneHot (unimix + STE)、TwoHot (对称求和防初值漂移)、MSE、Binary
    │   ├── nets.py       # symlog/symexp、BlockLinear、RMSNorm、Conv2D、DictConcat
    │   ├── heads.py      # MLPHead（支持 symexp_twohot / symlog_mse / bounded_normal）
    │   ├── utils.py      # Normalize (impl='perc', perclo=5, perchi=95, rate=0.01)、SlowModel
    │   └── opt.py        # Adaptive Gradient Clipping (AGC=0.3) + LaProp (RMS + Momentum)
    ├── core/             # replay.py, driver.py, wrappers.py, limiters.py
    └── envs/             # minecraft.py, atari.py, dmc.py, dmlab.py, crafter.py, procgen.py
```

#### 核心代码链路逐一对照
1. **Block-GRU 与 RSSM 动力学（`dreamerv3/rssm.py`）**：
   - `RSSM` 默认配置（`configs.yaml` 200M 默认）：`deter=8192, hidden=1024, stoch=32, classes=64, blocks=8, unimix=0.01, free_nats=1.0, norm='rms', act='silu'`。
   - **`RSSM._core(deter, stoch, action)`**：先对连续动作做幅度裁剪 `action /= sg(jnp.maximum(1, jnp.abs(action)))`，再把 `deter` 按 `blocks=8` 分组（`flat2group`），与投影后的 `(deter, stoch, action)` 拼接后通过 `nn.BlockLinear`（块对角矩阵，大幅降低 8192 维 GRU 参数与算力）更新门控：`update = jax.nn.sigmoid(update - 1)`（-1 偏置促进初期保持历史记忆）。
   - **`RSSM.loss()`**：调用 `self.observe(...)` 得到后验 `post = feat['logit']` 与确定性状态 `feat['deter']`，再由 `self._prior(feat['deter'])` 得到先验；随后精确实现 Free Bits KL：
     ```python
     dyn = self._dist(sg(post)).kl(self._dist(prior))
     rep = self._dist(post).kl(self._dist(sg(prior)))
     if self.free_nats:
       dyn = jnp.maximum(dyn, self.free_nats)
       rep = jnp.maximum(rep, self.free_nats)
     ```
   - **`RSSM._dist()` → `embodied/jax/outs.py` 的 `OneHot` & `Categorical`**：构造 `Categorical(logits, unimix=0.01)` 在概率空间做 `(1 - unimix) * probs + unimix * uniform` 再取 `log`；`OneHot._onehot_with_grad()` 用 `sg(value) + (probs - sg(probs))` 实现 Straight-Through 梯度。
2. **Symexp Two-Hot 数值精度细节（`embodied/jax/outs.py: TwoHot`）**：
   - 源码 `TwoHot.pred()` 专门避开了朴素 `(probs * bins).sum(-1)` 从左到右累加引发的浮点非零漂移，改为**中心对称配对求和** `((p1 * b1)[..., ::-1] + (p3 * b3)).sum(-1)`，确保零初始化输出头在第一步严格预测 `0.0`。
   - `TwoHot.loss(target)` 先执行 `target = sg(self.squash(target))`（即 `symlog`），定位 `below`/`above` 两相邻桶后线性插值权重并计算 `-(target * log_pred).sum(-1)`。
3. **ReturnEMA / 百分位归一化与想象 Actor-Critic（`dreamerv3/agent.py` & `embodied/jax/utils.py`）**：
   - 源码中论文的 ReturnEMA 由 `self.retnorm = embodied.jax.Normalize(impl='perc', rate=0.01, limit=1.0, perclo=5.0, perchi=95.0, debias=False)` 实现（`utils.py` 的 `Normalize` 类在多卡场景通过 `jax.lax.all_gather` 聚合全局百分位）。
   - **`Agent.loss()`** 完整串联三大损失：
     1. **World Model**：`self.enc` → `self.dyn.loss`（`dyn`, `rep`）→ `self.dec`（图像 `value/255`、向量 symlog）→ `self.rew`（`symexp_twohot`, `outscale=0.0`）→ `self.con`（`binary`）；
     2. **Imagination**：从当前 batch 所有后验状态作为起点 `starts = self.dyn.starts(...)`，调用 `self.dyn.imagine(starts, policyfn, H=15)`，送入 `imag_loss()` 计算 $\lambda$-return、`retnorm` 缩放优势的 REINFORCE + 熵损失（`actent=3e-4`）以及含 `slowvalue` EMA 正则的 `value` 损失；
     3. **Replay Value**：`repl_loss()` 用想象起点的 `boot = imgloss_out['ret'][:, 0]` 作为 on-policy 自举终点，沿真实 Replay 奖励再算一层 `repval` 损失（`loss_scales.repval = 0.3`）。
   - **优化器工程（`Agent._make_opt`）**：采用 **LaProp**（先 `clip_by_agc(0.3)` 自适应梯度裁剪，再 `scale_by_rms(beta2=0.999, eps=1e-20)`，最后 `scale_by_momentum(beta1=0.9)`，`lr=4e-5`，1000 步 warmup），这也是 DreamerV3 跨尺度零爆炸的关键工程细节。

### 4.2 Dreamer 4 闭源边界与工程实现推导
Dreamer 4 代码与权重未开源，但论文（Sections 3–4 与 Appendix）给出了可直接复现的模块边界与工程规格：
- **参数与算力预算**：总计 **2B 参数**（400M Causal Tokenizer + 1.6B Block-Causal Dynamics），训练使用 256–1024 颗 TPU-v5p（FSDP 分片，每卡 batch size 1）；推理单张 H100 达到 **21.4 FPS**（640×360，Minecraft 20Hz 实时）。
- **Token 与上下文规格**：Minecraft 使用 $N_z=256$ 空间 tokens、192 帧（9.6 秒）上下文、256 帧 batch 长度（交替短/长 batch 训练防初始帧过拟合，实现无限长度外推）；真实机器人数据集使用 $N_z=512$、96 帧上下文、128 帧 batch。30% 视频按单帧图像输入以训练无上下文首帧生成能力。
- **未公开工程黑盒**：FSDP 跨 TPU 通信拓扑、多模态 RMS 损失归一化平滑系数细节、底层自定义 FlashAttention/Block-Causal KV-Cache CUDA/Pallas kernel，以及真实世界机器人内部数据集的采集分布细节。

---

## 5. 实验结果与关键消融

### 5.1 DreamerV3 跨 8 大领域基准与消融（全部固定单套超参）
- **跨领域 SOTA**：
  - **Atari（57 任务，200M 步，sticky actions）**：超越 MuZero、Rainbow、IQN 与 PPO，且算力仅为 MuZero 的一小部分；
  - **Atari100k（26 任务，400K 帧）**：超越 IRIS、TWM、SPR、SimPLe 与 PPO；
  - **DMLab（30 任务，100M 步）**：以 **1/10 数据量（>1000% 样本效率提升）** 超过 1B 步的 IMPALA 与 R2D2+；
  - **ProcGen（16 任务，50M 步）**：追平精调专家算法 PPG，大幅领先 Rainbow 与 PPO；
  - **DMC Proprio（18 任务，500K 步）& Visual（20 任务，1M 步）**：分别超越 D4PG/DMPO 与 DrQ-v2/CURL；
  - **BSuite（23 环境 468 配置）**：创 SOTA，尤其在尺度鲁棒性维度领先；
  - **Minecraft Diamond（100M 步，1.4K 小时在线交互，单 A100）**：**所有随机种子 100% 发现钻石**，而 PPO、Rainbow、IMPALA 均停留在铁镐及以前（0% 钻石）。
- **核心消融（Paper Fig. 6，14 任务均值）**：
  1. 去掉任一鲁棒技术均导致均值下降，影响力排序：**KL Balance + Free Bits > Return Normalization > Symexp Two-Hot > Obs Symlog**；
  2. **学习信号消融**：切断任务奖励/价值梯度对表征的影响几乎不掉点，而**切断无监督重建梯度导致性能崩塌**——证明 DreamerV3 性能根本来源于世界模型的无监督重建表征；
  3. **Scaling Law**：从 **12M → 25M → 50M → 100M → 200M → 400M** 单调提升，且更大模型不仅最终分更高，所需环境交互步数也更少；提高 Replay Ratio（1→64）同样可预测地提升样本效率。

### 5.2 Dreamer 4 纯离线 Minecraft 钻石与设计消融

#### （1）纯离线 Minecraft Diamond Challenge（1000 局 60 分钟评估，2.5K 小时 VPT 离线数据，0 在线交互）
| 方法 | 离线数据量 | 在线交互 | 木镐 / 石镐 | 铁矿 / 铁锭 | 铁镐 (%) | 钻石 (%) |
|---|---:|---:|---:|---:|---:|---:|
| **VPT (finetuned BC)** | 2.5K + 270K Web | 0 | 6.9% / 0% | 0.1% / 0.1% | 0% | 0% |
| **BC (task-conditioned)** | 2.5K | 0 | 54% / 16% | — / 4.3% | 0.6% | 0% |
| **VLA (Gemma 3 finetuned)** | 2.5K (+VLM 预训练) | 0 | 77% / 42% | — / 23% | 11% | 0% |
| **WM + BC（想象 RL 前）** | 2.5K | 0 | 89% / — | — / 28% | 17% | — |
| **Dreamer 4 (WM + Imagination RL)** | **2.5K** | **0** | **90% / 58%** | **— / 40%** | **29%** | **0.7%** |

*注：数据提取自 Paper Fig. 3、Fig. 4 与 Table 3；Dreamer 4 铁镐成功率几乎为 Gemma 3 VLA 的 **3 倍**（29% vs 11%），且到达各里程碑耗时显著缩短（铁镐中位耗时由 31 min 降至 13 min）。*

#### （2）Minecraft 交互式世界模型横向对比（单 H100 GPU，Paper Table 1）
| 模型 | 参数量 | 分辨率 | 上下文时长 | 单卡推理 FPS | 16 项人类交互任务成功率 |
|---|---:|---|---:|---:|---:|
| MineWorld | 1.2B | 384×224 | 0.8s | 2 | —（非实时并行解码） |
| Lucid-v1 | 1.1B | 640×360 | 1.0s | 44 | 0 / 16 |
| Oasis (small) | 500M | 640×360 | 1.6s | 20 | 0 / 16 |
| Oasis (large) | 未公开 | 360×360 | 1.6s | ~5 | 5 / 16 |
| **Dreamer 4** | **2B** | **640×360** | **9.6s (6×)** | **21** | **14 / 16** |

#### （3）架构与 Shortcut Forcing 级联消融（Paper Table 2，48h 训练，FVD ↓）
- 朴素 Diffusion Forcing Transformer（$N_z=64, K=64$）：**0.8 FPS，FVD = 306**；
- 直接降到 $K=4$ 步：9.1 FPS，FVD 恶化至 **875**；
- 依次叠加 Shortcut Model（329）→ X-Prediction（326）→ **X-Loss（骤降至 151）** → **Ramp Weight（102）** → 交替 Batch 长度（80，单步训练从 9.8s 降至 1.5s）→ 每 4 层长上下文（18.9 FPS，FVD 70）→ GQA（23.2 FPS，FVD 71）→ 时间解耦（30.1 FPS）→ Register Tokens → 扩增空间 token 至 $N_z=256$：最终达 **21.4 FPS，FVD = 57**（同等完整架构换回 v-space 预测与损失则退化至 FVD = 124）。
- **无标视频与动作泛化（Paper Fig. 7）**：2541h 视频中仅配 **100h 动作**即可恢复 **85% PSNR / 100% SSIM**；仅用主世界（Overworld）动作训练，零样本外推至未见动作的下界/末地（Nether/End）仍保留 **76% PSNR / 80% SSIM**。

---

## 6. 同类 WM 横向对比表

| 路线类别 | 代表模型 | 状态/表征形式 | 生成/预测机制 | 决策/规划方式 | 实时推理与核心优势 | 主要短板 |
|---|---|---|---|---|---|---|
| **隐空间 MBRL (生成式)** | **DreamerV3** | Block-GRU + 32×64 离散潜变量 | RSSM + 像素/向量重建 | 潜空间想象 Actor-Critic (REINFORCE) | 单套超参横跨 150+ 任务；单 A100 训练；样本效率极高 | 仅限窄域低清($64^2$)；需在线交互 |
| **视频世界模型 + 离线 MBRL** | **Dreamer 4** | 因果连续 Tokenizer ($N_z=256$) | 2D Block-Causal Transformer + Shortcut Forcing ($K=4$) | 离线 MTP BC + 冻结 WM 内 PMPO 想象 RL | 2B 单 H100 21FPS；精准物体交互；纯离线 20K 步挖钻 | 上下文仅 9.6s；背包 UI 细粒度易漂移；闭源 |
| **隐空间 MBRL (Decoder-Free)** | **TD-MPC2** | SimNorm 连续隐空间 (512 维) | 隐式联合嵌入 + 奖励/Q 预测（无像素重建） | 在线 MPPI 轨迹优化 + 策略先验 | 连续控制（Dog/Humanoid/ManiSkill2）极强；317M 多任务可扩展 | 难以原生处理离散动作与像素开放世界 |
| **像素级扩散 MBRL** | **DIAMOND** | 原始 RGB 像素历史帧 | EDM 预条件化动作条件 U-Net (3步扩散) | 像素想象 Actor-Critic | 极佳视觉细节保留；Atari100k SOTA；可做 CS:GO 实时引擎 | 像素空间计算昂贵，难扩展至长上下文高清 3D 世界 |
| **非生成式 JEPA 表征 WM** | **V-JEPA 2 / LeWM** | ViT 连续特征（无像素解码） | 掩码/潜空间特征预测 (+ SIGReg/冻结编码器) | CEM-MPC 目标图像规划 | 避开像素重建负担；支持百万小时视频自监督与真机零样本抓放 | 无法可视化想象过程；MPC 受限于规划视野与目标图给定 |
| **实时交互视频模拟器** | **Genie 3 / Matrix-Game 3 / LingBot-World** | 3D/因果视频 VAE 潜空间 | 自回归扩散 + DMD/Self-Forcing + 记忆检索 | 面向人类/外部策略交互（大多无内置 RL） | 分钟级空间记忆、720p/24–40FPS 高保真开放世界 | 物体级精细因果物理与策略闭环仍弱于 Dreamer 4 |
| **3D 空间/几何 WM** | **HunyuanWorld / GEN3C / Aether** | 显式 3DGS / Mesh / 点云缓存 | 3D 先验条件视频扩散或直接重建 | 相机视角漫游 / 3D 场景编辑 | 严格多视角几何一致、可导出游戏引擎资产 | 强静态/弱动态物体交互；非面向通用控制策略 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
- **DreamerV3**：（1）在超高维精细连续控制（如 38 维 Dog 奔跑或 ManiSkill2 多物体精细操作）中存在偶发数值不稳与控制精度弱于 TD-MPC2 的现象；（2）像素重建目标在高分辨率杂乱背景中容易把容量浪费在任务无关纹理上；（3）依赖在线交互与高 Replay Ratio（默认 UTD 较高）。
- **Dreamer 4**：（1）**9.6 秒短时记忆瓶颈**——超出 192 帧上下文后无法保持场景持久记忆（如回头看 1 分钟前挖的矿洞）；（2）**UI 与细粒度状态漂移**——背包栏物品数量、耐久与图标在长程展开中偶尔模糊或跳变；（3）离线钻石成功率目前为 0.7%，仍依赖手工编排的 20 个子任务线性 Prompt 序列（Table 6），尚未实现自动子目标分解；（4）训练算力门槛高（256–1024 TPU-v5p）且未开源。

### 7.2 工程与研究实践启示
1. **跨尺度稳健性四件套已是通用工程标准**：`symlog` + `symexp twohot`（配中心对称求和防初值偏移）+ `Free Bits KL Balancing` + `ReturnEMA / 百分位缩放` + `LaProp/AGC`，几乎可以零成本移植到任意 MBRL 或 VLA/WAM 的价值/奖励头中（TD-MPC2 与 Dreamer 4 均直接继承了 `symexp twohot`）。
2. **长程自回归视频世界模型必须警惕 v-prediction 的高频误差累积**：Dreamer 4 的 Table 2 消融极具指导价值——改用 **x-prediction + x-space 损失 + Ramp 权重 + 上下文轻度加噪（$\tau_{\text{ctx}}=0.1$）** 可将 FVD 从 124 直接腰斩至 57，同时 $K=4$ 步 Shortcut Forcing 让单卡实时想象 RL 成为现实。
3. **无动作标注互联网视频 + 少量对齐动作是具身世界模型的最优数据杠杆**：仅需 ~4%（100h / 2541h）动作配对数据即可完成动作空间接地并跨视觉域（Overworld → Nether）外推，为机器人“Web Video 预训练 + 少量遥操作对齐”提供了直接实证。
4. **单向注意力隔离（Agent Token 不可反传影响 WM）** 是统一“世界模型 + 策略”多模态 Transformer 时防止因果混淆的必选项。

### 7.3 完整参考文献
1. Hafner, D., Pasukonis, J., Ba, J., & Lillicrap, T. (2025). *Mastering diverse control tasks through world models* (DreamerV3). *Nature*, 1–7. arXiv:2301.04104. Code: `https://github.com/danijar/dreamerv3`.
2. Hafner, D., Yan, W., & Lillicrap, T. (2025). *Training Agents Inside of Scalable World Models* (Dreamer 4). arXiv:2509.24527.
3. Hafner, D., Lillicrap, T., Norouzi, M., & Ba, J. (2020). *Mastering Atari with Discrete World Models* (DreamerV2). ICLR 2021. arXiv:2010.02193.
4. Hafner, D., Lillicrap, T., Fischer, I., Villegas, R., Ha, D., Lee, H., & Davidson, J. (2019). *Learning Latent Dynamics for Planning from Pixels* (PlaNet). ICML 2019.
5. Frans, K., Hafner, D., Levine, S., & Abbeel, P. (2024). *One Step Diffusion via Shortcut Models*. arXiv:2410.12557.
6. Chen, B., Martí Monsó, D., Du, Y., Simchowitz, M., Tedrake, R., & Sitzmann, V. (2024). *Diffusion Forcing: Next-token Prediction Meets Full-Sequence Diffusion*. NeurIPS 2024.
7. Baker, B., Akkaya, I., Zhokhov, P., et al. (2022). *Video PreTraining (VPT): Learning to Act by Watching Unlabeled Online Videos*. NeurIPS 2022.
8. Abdolmaleki, A., et al. (2024). *Preference-based Mirror Policy Optimization (PMPO)*. Google DeepMind.
