# DIAMOND 深度解析：像素空间 EDM 扩散世界模型与实时神经游戏引擎

---

## 0. 核心信息卡片

| 字段 | 详情 |
|---|---|
| **论文标题** | *Diffusion for World Modeling: Visual Details Matter in Atari* |
| **发表与时间** | **NeurIPS 2024**（arXiv:2405.12399，2024-05-20） |
| **作者与机构** | Eloi Alonso*, Adam Jelley*, Vincent Micheli, Anssi Kanervisto, Amos Storkey, Tim Pearce‡, François Fleuret‡（University of Geneva / University of Edinburgh / Microsoft Research） |
| **开源仓库** | [`eloialonso/diamond`](https://github.com/eloialonso/diamond)（MIT License），**2,138 Stars / 171 Forks**（2026-12） |
| **本地路径** | 源码：`open_repos/WM/diamond/`；论文：`papers/WM-1/240520_DIAMOND_...pdf` |
| **范式定位** | **像素空间 EDM 扩散世界模型（Pixel-Space Diffusion WM）+ 想象 Actor-Critic**；同时验证可作为独立交互式神经游戏引擎 |
| **核心贡献** | ① 首次将基于 **EDM 预条件化（Karras et al., 2022）** 的扩散模型引入在线 MBRL 世界模型，直接操作原始像素空间，仅需 **3 步（3 NFE）** Euler 采样即超越 16 NFE 的离散自回归 IRIS；② 在 **Atari 100k** 上取得 **1.459 Mean HNS / 0.641 IQM / 11 个超人游戏**，刷新纯世界模型内训练 RL 的 SOTA；③ 扩展至 **381M 参数**（含 51M 超分扩散上采样器）并在 87 小时静态 CS:GO Dust II 数据上训练出 **10Hz 实时可玩神经游戏引擎** |

---

## 1. 问题动机与范式定位

### 1.1 离散潜变量的隐形代价：视觉细节丢失直接摧毁 RL 信用分配
在 DIAMOND 之前，几乎所有成功的世界模型（DreamerV2/V3、IRIS、TWM、STORM）都将高维图像压缩为紧凑的离散潜变量（如 VQ-VAE tokens 或 Categorical latents），借此抑制多步展开的累积误差。然而作者一针见血地指出其致命缺陷：**有损离散压缩会抹除对决策至关重要的数个像素级细节**。

在 Atari 对比实验中（Paper Fig. 5），基于 VQ-VAE + 自回归 Transformer 的 IRIS 频频发生帧间语义闪烁：
- *Asterix* 中橙色敌人（扣命）与红色奖励（得分）在连续帧间来回跳变；
- *Breakout* 中砖块位置与记分牌不一致；
- *Road Runner* 中路面上极小的蓝色奖励点忽隐忽现。

这些仅占寥寥数像素的失真，对人类视觉或许不起眼，却直接破坏了强化学习的奖励关联与策略信用分配。

### 1.2 为什么是像素空间 EDM 扩散，而非 DDPM 或潜空间扩散？
1. **抛弃 Tokenizer 失真**：直接在 $64\times 64$ 像素空间建模条件转移 $p(x_{t+1} \mid x_{\le t}, a_{\le t})$，世界模型天然成为真实环境的即插即用替代品（drop-in substitute），策略与奖励模型直接消费像素帧；
2. **用 EDM 预条件化破解低步数累积误差**：若使用标准 DDPM（预测噪声 $\epsilon$），在高噪声段（$\sigma_{\text{noise}} \gg \sigma_{\text{data}}$）目标退化为恒等映射，导致少步采样下自回归展开迅速崩溃（Paper Fig. 3a）。EDM 的自适应信号/噪声混合使网络在高噪声段直接预测干净图像，**即便 1–3 步去噪也能保持数百步稳定**，从而满足 RL 高频想象展开的算力约束。

---

## 2. 整体架构拆解

![DIAMOND 扩散世界模型想象展开机制](../figures/diamond/fig1_p2.png)
*原图来源：Paper Fig. 1, PDF 第 2 页（横轴为环境时间 $t$，纵轴为逆向去噪时间 $\tau: T \to 0$；策略 $\pi_\phi$ 与 EDM 去噪器 $D_\theta$ 交替自回归展开像素级想象轨迹）*

![DIAMOND Atari 100k 基准表现](../figures/diamond/fig2_p5.png)
*原图来源：Paper Fig. 2, PDF 第 5 页（Atari 100k 26 个游戏 5 种子均值，DIAMOND 取得 Mean HNS 1.46 与 IQM 0.64，刷新纯世界模型内训练的 RL 纪录）*

DIAMOND 系统由三个高度解耦的独立网络组成（Atari 100k 总计仅 ~4M 参数，单张 RTX 4090 占 12GB 显存）：
1. **Pixel Diffusion World Model（`Denoiser` + `InnerModel` 2D U-Net）**：
   - **历史帧条件化**：维护长度 $L=4$（`num_steps_conditioning=4`）的历史观测队列 $x_{t-3:t}$ 与动作队列 $a_{t-3:t}$；
   - **空间拼接 + 动作 AdaGN 注入**：将 $L$ 帧历史观测与当前加噪目标帧 $x_{t+1}^\tau$ 沿**通道维度直接拼接**（输入通道 $(L+1)\times 3 = 15$）送入 2D U-Net（4 级 ResBlocks，Atari 默认 `channels=[64,64,64,64], depths=[2,2,2,2]`）；噪声嵌入（`FourierFeatures(c_noise)`）与展平的历史动作嵌入相加，经 2 层 MLP 映射后通过 **Adaptive Group Normalization（AdaGN）** 调制 U-Net 每一残差块。
2. **Reward & Termination Model（`RewEndModel`）**：
   - 由于标量奖励/终止不适合扩散建模且存在部分可观测性，使用独立的 **CNN-ResBlocks + LSTM（512 维）**，输入拼接的 `(obs, next_obs)` 帧对和动作嵌入，输出裁剪奖励的三分类（$\{-1, 0, +1\}$）与终止二分类 logits。
3. **Actor-Critic（`ActorCritic`）**：
   - 共享 **4 层 SmallResBlock CNN + 512 维 LSTMCell**，直接以世界模型想象出的原始像素帧为输入，输出离散策略与标量价值；Actor 与 Critic 线性头均全零初始化。

```mermaid
flowchart LR
    subgraph History["历史滑动窗口 (L=4)"]
        ObsBuf["历史像素帧 x_{t-3:t}<br/>(B, 4×3, 64, 64)"]
        ActBuf["历史动作 a_{t-3:t}<br/>(B, 4)"]
    end

    subgraph EDM["EDM 扩散世界模型 (3 步 Euler 采样)"]
        Noise["初始高斯噪声 x^T_{t+1}"]
        UNet["Action-Conditioned 2D U-Net F_θ<br/>通道拼接 [obs/σ_data, c_in·x^τ]<br/>AdaGN(Fourier(c_noise) + ActEmb)"]
        Wrap["EDM Preconditioning<br/>D_θ = c_skip·x^τ + c_out·F_θ<br/>+ uint8 量化回 [-1, 1]"]
        Noise --> UNet --> Wrap
        Wrap -.->|迭代 3 步 σ_0→σ_3→0| UNet
    end

    subgraph RewEnd["RewEndModel (CNN + LSTM)"]
        RE["输入 (x_t, a_t, x̂_{t+1})<br/>输出 r̂ ∈ {-1,0,1}, ê ∈ {0,1}"]
    end

    subgraph RL["想象 Actor-Critic (WorldModelEnv)"]
        AC["CNN + LSTMCell(512)<br/>REINFORCE + λ-return + Entropy"]
    end

    ObsBuf --> UNet
    ActBuf --> UNet
    Wrap -->|预测干净帧 x̂_{t+1}| RE
    Wrap -->|滚动更新窗口| AC
    RE -->|r̂_t, ê_t| AC
    AC -->|采样动作 a_{t+1}| ActBuf
```

---

## 3. 核心算法与数学公式

### 3.1 EDM 连续时间扩散与网络预条件化
采用方差爆炸（VE）型高斯扰动核 $p_{0\tau}(x_{t+1}^\tau \mid x_{t+1}^0) = \mathcal{N}(x_{t+1}^\tau;\, x_{t+1}^0,\, \sigma^2(\tau)I)$，对应前向 SDE 漂移项 $f(x, \tau)=0$，扩散项 $g(\tau) = \sqrt{2\dot{\sigma}(\tau)\sigma(\tau)}$（论文 Eq. 1–2 & Section 3.1）。

按照 Karras et al. (2022) 的 EDM 参数化，将去噪器 $D_\theta$ 写作加噪输入与 U-Net 输出的自适应加权组合（论文 Eq. 6）：
$$
D_\theta(x_{t+1}^\tau, y_t^\tau) = c_{\text{skip}}^\tau x_{t+1}^\tau + c_{\text{out}}^\tau F_\theta\big(c_{\text{in}}^\tau x_{t+1}^\tau,\, y_t^\tau\big), \qquad y_t^\tau \doteq (c_{\text{noise}}^\tau,\, x_{\le t}^0,\, a_{\le t})
$$
其中四个预条件系数（源码引入偏置噪声修正 $\tilde{\sigma} = \sqrt{\sigma^2 + \sigma_{\text{offset}}^2}$，默认 $\sigma_{\text{data}}=0.5, \sigma_{\text{offset}}=0.3$）为：
$$
c_{\text{in}} = \frac{1}{\sqrt{\tilde{\sigma}^2 + \sigma_{\text{data}}^2}}, \qquad c_{\text{skip}} = \frac{\sigma_{\text{data}}^2}{\tilde{\sigma}^2 + \sigma_{\text{data}}^2}, \qquad c_{\text{out}} = \frac{\tilde{\sigma}\cdot \sigma_{\text{data}}}{\sqrt{\tilde{\sigma}^2 + \sigma_{\text{data}}^2}}, \qquad c_{\text{noise}} = \frac{1}{4}\ln \tilde{\sigma}
$$

**为何 EDM 能在 1–3 步完胜 DDPM？**
将 $D_\theta$ 代入去噪 MSE 损失 $\mathbb{E}[\|D_\theta - x_{t+1}^0\|_2^2]$，网络 $F_\theta$ 实际回归的归一化目标为：
$$
y_{\text{target}} = \frac{x_{t+1}^0 - c_{\text{skip}} x_{t+1}^\tau}{c_{\text{out}}}
$$
- 当噪声占主导（$\sigma \gg \sigma_{\text{data}}$）时，$c_{\text{skip}} \to 0, c_{\text{out}} \to \sigma_{\text{data}}$，网络直接预测干净图像 $x_{t+1}^0/\sigma_{\text{data}}$，在采样起始第一步就给出高质量分数估计；
- 当噪声微弱（$\sigma \ll \sigma_{\text{data}}$）时，$c_{\text{skip}} \to 1$，网络退化为预测微小去噪残差，防止低噪段高频抖动。
- 训练噪声水平服从对数正态分布 $\ln \sigma \sim \mathcal{N}(P_{\text{mean}}, P_{\text{std}}^2)$，并附加每通道常量偏置噪声（`offset_noise`）帮助模型准确建模全局亮度偏移。

### 3.2 低步数 ODE 采样（3-Step Euler Solver）与多模态分析
采样器采用 Karras 幂次时间表（$\rho=7, \sigma_{\min}=2\times 10^{-3}, \sigma_{\max}=5$）：
$$
\sigma_i = \left(\sigma_{\max}^{1/\rho} + \frac{i}{n-1}\big(\sigma_{\min}^{1/\rho} - \sigma_{\max}^{1/\rho}\big)\right)^\rho, \quad i=0,\dots,n-1, \quad \sigma_n = 0
$$
每步计算概率流 ODE 导数 $d_i = (x_i - D_\theta(x_i, \sigma_i)) / \sigma_i$ 并执行一阶 Euler 更新 $x_{i+1} = x_i + d_i(\sigma_{i+1} - \sigma_i)$。

**为何选择 $n=3$ 而非 $n=1$？**（Paper Section 5.2 & Fig. 4）
单步去噪本质上是 L2 损失下的后验条件期望 $\mathbb{E}[x_{t+1}^0 \mid x_{\le t}, a_{\le t}]$：在确定性环境（*Breakout*）单步已极清晰，但在存在不可预测对手（*Boxing* 中黑方拳手移动）的多模态转移中，单步均值会在多个可能姿态间插值导致模糊；仅需增至 **$n=3$ 步**，迭代求解器即可打破对称性并坍缩至清晰单一模态，同时计算开销仅为 IRIS（16 tokens/frame = 16 NFE）的 **3/16**。

### 3.3 像素想象中的 Actor-Critic 目标
在 `WorldModelEnv` 想象环境中展开固定视野（`horizon`），用 `RewEndModel` 预测裁剪奖励 $r_t \in \{-1, 0, +1\}$ 与终止标志 $e_t$，计算 $\lambda$-return 并联合优化策略与价值：
$$
\mathcal{L}_{\text{AC}}(\phi) = \mathbb{E}\Big[-\log\pi_\phi(a_t\mid h_t)\cdot \mathrm{sg}(G_t^\lambda - V_\phi(h_t)) + w_v \big(V_\phi(h_t) - \mathrm{sg}(G_t^\lambda)\big)^2 - w_e \mathcal{H}[\pi_\phi(\cdot\mid h_t)]\Big]
$$

---

## 4. 源码深度剖析

本地克隆仓库位于 `open_repos/WM/diamond/`，代码结构极其模块化，同时支持 Atari 100k 训练和交互式游戏试玩（`play.py`）：

```text
open_repos/WM/diamond/
├── config/
│   ├── trainer.yaml              # 训练循环、采样步数、收集/训练日程
│   ├── agent/default.yaml        # Denoiser / RewEndModel / ActorCritic 网络规格
│   └── env/atari.yaml            # Atari 100k 预处理配置 (64×64)
└── src/
    ├── agent.py                  # Agent 容器（组合 denoiser, rew_end_model, actor_critic）
    ├── trainer.py                # 数据收集 → 训练 Denoiser → 训练 RewEnd → 想象训练 AC 主循环
    ├── models/
    │   ├── blocks.py             # UNet, ResBlocks, AdaGN, FourierFeatures, SmallResBlock
    │   ├── diffusion/
    │   │   ├── denoiser.py       # EDM 预条件化、offset noise、uint8 量化、自回归训练循环
    │   │   ├── inner_model.py    # Action-Conditioned 2D U-Net（动作嵌入 + 通道拼接）
    │   │   └── diffusion_sampler.py  # Karras sigma 调度 + Euler / Heun + s_churn 采样器
    │   ├── rew_end_model.py      # CNN + LSTM 奖励三分类与终止二分类预测器
    │   └── actor_critic.py       # CNN + LSTMCell Actor-Critic 与 compute_lambda_returns
    ├── envs/world_model_env.py   # 将 Denoiser + RewEndModel 封装为标准 Gym 风格想象环境
    ├── coroutines/env_loop.py    # 协程化高效展开循环（同时服务真实环境收集与想象 RL）
    └── game/                     # play_env.py, game.py, keymap.py（实时键盘鼠标试玩界面）
```

### 关键源码细节逐一追踪
1. **隐藏的工程宝藏——自回归去噪喂回与 uint8 量化（`src/models/diffusion/denoiser.py: Denoiser`）**：
   - 在 `Denoiser.wrap_model_output()` 中，预测出的去噪图像会被显式量化到离散像素网格：
     ```python
     d = cs.c_skip * noisy_next_obs + cs.c_out * model_output
     d = d.clamp(-1, 1).add(1).div(2).mul(255).byte().div(255).mul(2).sub(1)
     ```
     这一步对齐了真实观测的 8-bit 离散分布，避免微小浮点漂移在多步展开中放大。
   - 在 `Denoiser.forward(batch)` 的多步序列训练循环中，每步将当前去噪输出 `all_obs[:, n + i] = denoised` 写回序列供后续帧作为条件输入——相当于一种轻量级 **Scheduled / Self-Conditioning**，直接缓解训练与自回归推理之间的分布偏移！
2. **动作注入与通道拼接（`src/models/diffusion/inner_model.py: InnerModel`）**：
   - `act_emb` 将 $L=4$ 步离散动作分别嵌入到 `cond_channels // 4 = 64` 维再展平为 256 维，与 `noise_emb(c_noise)` 求和并通过 `cond_proj` 生成 AdaGN 条件向量；
   - `obs`（已除以 `sigma_data=0.5`）与 `noisy_next_obs * c_in` 沿通道拼接送入 `conv_in`；输出卷积 `conv_out` 权重零初始化。
3. **支持随机采样与 Heun 二阶求解的通用采样器（`src/models/diffusion/diffusion_sampler.py`）**：
   - 完整实现 Karras EDM 采样器的 `s_churn / s_tmin / s_tmax / s_noise` 随机扰动机制与 `order=1`（Euler）/ `order=2`（Heun）。Atari 100k 默认采用纯确定性 3 步 Euler（`order=1, s_churn=0`）；CS:GO 神经游戏引擎的 51M 上采样器则开启随机采样并使用 10 步去噪。
4. **协程化的想象环境封装（`src/envs/world_model_env.py: WorldModelEnv`）**：
   - `make_generator_init()` 协程提前把多批历史起点预加载到 GPU 并对 `RewEndModel` 的 LSTM 执行 **burn-in**，保证想象展开第 0 步就有正确的隐状态 `(hx, cx)`；
   - `step(act)` 滚动更新 `obs_buffer` 与 `act_buffer`（`roll(-1, dims=1)`），无缝对接 `ActorCritic` 的 `make_env_loop`。

---

## 5. 实验结果与关键消融

### 5.1 Atari 100k 基准成绩（26 款游戏，100k 步 $\approx$ 2h 游玩，5 种子均值，Paper Table 1）
| 算法 | 范式 | #Superhuman (↑) | Mean HNS (↑) | IQM (↑) | 代表高分游戏对比（vs DreamerV3 / IRIS） |
|---|---|---:|---:|---:|---|
| SimPLe | 像素帧预测 WM | 1 | 0.332 | 0.130 | — |
| TWM | Transformer 离散 RSSM | 8 | 0.956 | 0.459 | — |
| IRIS | VQ-VAE + AR Transformer | 10 | 1.046 | 0.501 | Breakout 83.7, Asterix 853.6 |
| DreamerV3 | 离散 RSSM + 鲁棒原语 | 9 | 1.097 | 0.497 | CrazyClimber 97190, Breakout 31.0 |
| STORM | Transformer + 离散潜变量 | 10 | 1.266 | 0.636 | Gopher 8239.6, PrivateEye 7781.0 |
| **DIAMOND (ours)** | **像素 EDM 扩散 WM (3 NFE)** | **11** | **1.459** | **0.641** | **Asterix 3698.5 (4×), Breakout 132.5 (4.3× vs D3), RoadRunner 20673.2, CrazyClimber 99167.8, Pong 20.4** |

- **资源效率**：单次 Atari 100k 运行约占 12GB VRAM，单张 RTX 4090 耗时 ~2.9 天；相比 IRIS 参数量更少、单帧仅需 **3 NFE（vs 16 NFE）**、训练更快但视觉与分数全面胜出。
- **典型短板游戏**：在依赖长程隐状态记忆或极度稀疏/多房间探索的 *BankHeist*（19.7 vs DreamerV3 649.0）、*Frostbite*（274.1 vs 909.0）、*PrivateEye*（114.3 vs 882.0）上明显弱于带循环状态 $h_t$ 的 DreamerV3/STORM——直接印证了仅用 $L=4$ 帧堆叠作为记忆的结构局限。

### 5.2 核心消融与定性分析
1. **DDPM vs EDM（Paper Fig. 3）**：相同 U-Net 架构与静态数据集下，DDPM 在去噪步数降低时迅速发生色彩漂移与画面崩坏；EDM 即使在 $n=1$ 步也保持长时间稳定。
2. **去噪步数 $n=1$ vs $n=3$（Paper Fig. 4）**：确定性游戏（*Breakout*）单步已够用，但随机/对手交互游戏（*Boxing*）单步会产生重影模糊，增至 $n=3$ 即可输出锐利单模态预测。
3. **CS:GO 实时神经游戏引擎扩展（Paper Section 6 & Fig. 6）**：
   - 数据：87 小时（5M 帧，16Hz）CS:GO Dust II 人类在线对局数据（保留 8h 测试集）；
   - 级联架构：动力学扩散模型运行于低分辨率 **$56\times 30$**（330M 参数，仍保持 **3 步去噪**），接一个 **51M 像素扩散超分器**（10 步随机采样）上采样至 **$280\times 150$**，总计 **381M 参数**（单 RTX 4090 训练 12 天）；
   - 推理性能：单张 RTX 3090 达到 **10Hz 实时交互可玩**，支持数百步稳定漫游与射击；但因缺乏长期记忆，贴墙遮挡或转头后可能忘记当前武器或地图区域，且因训练集中缺乏连续空中起跳负样本而错误泛化出“空中连跳”。

---

## 6. 同类 WM 横向对比表

| 路线类别 | 代表模型 | 建模空间 | 核心动力学机制 | 单帧推理成本 | 视觉细节与长程记忆 | 决策方式 |
|---|---|---|---|---|---|---|
| **像素扩散 MBRL** | **DIAMOND** | 原始 RGB 像素 | EDM 预条件化 2D U-Net + $L=4$ 帧堆叠 | **3 NFE** (Atari 64², CS:GO 10Hz) | 细节保真度极高；仅 4 帧极短记忆 | 像素空间想象 Actor-Critic |
| **离散潜空间 MBRL** | **DreamerV3 / IRIS / STORM** | 离散 Categorical / VQ Token | RSSM / 自回归 Transformer | 1 步前向 (RSSM) / 16 NFE (IRIS) | 小像素细节易失真；具备循环/长上下文记忆 | 潜空间想象 Actor-Critic |
| **视频潜空间扩散 MBRL** | **Dreamer 4** | Causal Tokenizer 连续潜空间 | 2D Block-Causal Transformer + Shortcut Forcing | **4 NFE** (单 H100 21FPS @ 360p) | 高保真 + 9.6s (192 帧) 记忆 | 离线 MTP BC + PMPO 想象 RL |
| **Decoder-Free 隐式 MBRL** | **TD-MPC2** | SimNorm 512 维潜空间 | MLP 潜动力学 + TD-Q（无解码） | 极快（无像素生成） | 无可视化像素输出 | 在线 MPPI 潜空间规划 |
| **非生成式 JEPA WM** | **V-JEPA 2 / LeWM** | ViT 连续特征空间 | 掩码/潜空间特征预测 | 极快（单步前向） | 舍弃像素纹理，专注语义/物理动力学 | 目标图 CEM-MPC 规划 |
| **实时流式交互视频 WM** | **GameNGen / Oasis / Matrix-Game 3 / LingBot-World** | 潜扩散 VAE 空间 | 自回归扩散 + DMD/Self-Forcing + 记忆检索 | 1–4 NFE (20–40 FPS @ 720p) | 高清长时一致（分钟级记忆） | 面向交互仿真（大多无内置 RL） |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **极短程记忆瓶颈（$L=4$ 帧堆叠）**：缺少循环隐状态或长上下文 KV-Cache，导致 Atari 长程记忆关卡（*BankHeist*, *Frostbite*）和 CS:GO 转身回看时快速失忆；
2. **像素空间扩展瓶颈**：直接在像素空间做 2D U-Net 卷积难以无损扩展到 720p/1080p 开放世界，CS:GO 已不得不退回 $56\times 30$ 低清预测 + 扩散超分的两阶段折中；
3. **仅验证离散动作控制**：尚未系统验证在高维连续动作空间（如机器人关节控制）中的表现与奖励建模效率；
4. **反事实物理边界缺陷**：在分布外动作组合（如 CS:GO 连续跳跃）上容易出现物理规则越界。

### 7.2 实践启示
- **“少步自回归扩散必须使用数据/混合预条件化（EDM / x-prediction）”**：DIAMOND 从理论与实验上首次在世界模型中确立了这一黄金法则，直接启发了后续 GameNGen、Dreamer 4（x-prediction Shortcut Forcing）等一系列实时扩散世界模型；
- **视觉保真度不是装饰品，而是策略上限的硬约束**：在包含微小关键目标（红绿灯、小物体、细长机械爪接触点）的具身任务中，压缩过度且失真的离散 Tokenizer 会直接损害下游控制，高保真连续表征或像素级细节保留至关重要；
- **训练期自回归喂回 + uint8 对齐**是极低成本抑制自回归扩散暴露偏差的实用技巧。

### 7.3 完整参考文献
1. Alonso, E., Jelley, A., Micheli, V., Kanervisto, A., Storkey, A., Pearce, T., & Fleuret, F. (2024). *Diffusion for World Modeling: Visual Details Matter in Atari* (DIAMOND). NeurIPS 2024. arXiv:2405.12399. Code: `https://github.com/eloialonso/diamond`.
2. Karras, T., Aittala, M., Aila, T., & Laine, S. (2022). *Elucidating the Design Space of Diffusion-Based Generative Models* (EDM). NeurIPS 2022.
3. Micheli, V., Alonso, E., & Fleuret, F. (2023). *Transformers are Sample-Efficient World Models* (IRIS). ICLR 2023.
4. Hafner, D., Pasukonis, J., Ba, J., & Lillicrap, T. (2023). *Mastering Diverse Domains through World Models* (DreamerV3). arXiv:2301.04104.
5. Valevski, D., Leviathan, Y., Arar, M., & Fruchter, S. (2024). *Diffusion Models Are Real-Time Game Engines* (GameNGen). arXiv:2408.14837.
6. Pearce, T., & Zhu, J. (2022). *Counter-Strike Deathmatch with Large-Scale Behavioural Cloning*. IEEE CoG 2022.
