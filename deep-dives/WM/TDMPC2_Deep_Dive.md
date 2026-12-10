# TD-MPC2 深度解析：无解码器隐式世界模型与大规模多任务连续控制

---

## 0. 核心信息卡片

| 字段 | 详情 |
|---|---|
| **论文标题** | *TD-MPC2: Scalable, Robust World Models for Continuous Control* |
| **发表与时间** | **ICLR 2024**（arXiv:2310.16828，2023-10-25，v2: 2024-03-21） |
| **作者与机构** | Nicklas Hansen, Hao Su, Xiaolong Wang（UC San Diego） |
| **开源仓库** | [`nicklashansen/tdmpc2`](https://github.com/nicklashansen/tdmpc2)（MIT License），**1,013 Stars / 217 Forks**（2026-12） |
| **本地路径** | 源码：`open_repos/WM/tdmpc2/`；论文：`papers/WM-1/231025_TD-MPC2_...pdf` |
| **范式定位** | **Decoder-Free 隐式世界模型 + 时序差分价值学习 + 在线 MPPI 潜空间规划**（连续控制 MBRL 标杆） |
| **核心贡献** | ① 单套固定超参在 DMControl / Meta-World / ManiSkill2 / MyoSuite 共 **104 个连续控制任务**全面超越 SAC / DreamerV3 / TD-MPC；② 提出 **SimNorm** 单纯形归一化、多 Q 集成 + 离散 `two_hot` 回归、最大熵策略先验等鲁棒性改进；③ 证明隐式世界模型的可扩展性：单个 **317M 参数**通用模型用可学习 Task Embedding 与 Action Masking 统一 **80 个跨本体/跨动作空间任务**（545M transitions），并实现 20k 步 2× 少样本迁移 |

---

## 1. 问题动机与范式定位

### 1.1 为什么放弃像素/状态解码器（Decoder-Free）？
生成式世界模型（如 DreamerV3）通过解码器重建观测 $x_t$ 获取密集梯度，但这在**高维连续控制与大规模多任务具身场景**中面临两大痛点：
1. **容量错配（Objective Mismatch）**：精确预测原始图像或高维本体状态的长程演化极其困难，且大量参数被迫消耗在与控制无关的环境细节上（Lambert et al., 2020）；
2. **多任务/多本体扩展瓶颈**：面对混合质量（uncurated，从随机到专家）的 80 个跨本体数据集，行为克隆（BC）受限于“近专家数据假设”，而原始 TD-MPC 盲目扩大参数反而出现性能**净下降**（RL 常见的梯度爆炸与过拟合）。

### 1.2 TD-MPC2 的核心哲学：“最大化控制有用性”的隐式世界模型
TD-MPC2 选择完全移除解码器，采用 **Joint-Embedding Prediction（潜空间动力学一致性）+ 奖励预测 + 时序差分（TD）价值学习** 联合塑造表征，使潜状态 $z_t$ 只编码对**预测未来回报与局部轨迹优化**有用的信息。

决策期不单纯依赖无规划策略网络，而是将**有限视野 $H$ 的在线 Model Predictive Control（MPPI）** 与**超越视野的终端价值函数 $Q(z_H, a_H)$** 相结合，并用最大熵策略先验 $p(a|z)$ 暖启动和引导采样——既避免了纯 MPC 的短视局部最优，又比纯 Model-Free 策略具有更高的样本效率与高维动作空间控制精度（高达 $\mathcal{A}\in\mathbb{R}^{39}$）。

---

## 2. 整体架构拆解

![TD-MPC2 跨 104 任务与 317M 扩展总览](../figures/tdmpc2/fig1_p1.png)
*原图来源：Paper Fig. 1, PDF 第 1 页（左：1M→317M 单模型 80 任务 Scaling 曲线，对比旧版 TD-MPC 的规模退化；右：单套超参在 DMControl、Meta-World、ManiSkill2、MyoSuite、Locomotion、Pick YCB 上对比 SAC/DreamerV3/TD-MPC）*

![TD-MPC2 四大连续控制基准域](../figures/tdmpc2/fig2_p2.png)
*原图来源：Paper Fig. 2, PDF 第 2 页（DMControl 39 任务、Meta-World 50 任务、ManiSkill2 5 任务、MyoSuite 10 肌肉骨骼控制任务，总计 104 个连续控制任务）*

TD-MPC2 世界模型包含 **5 个核心组件**（支持 `episodic` 时增加第 6 个终止预测头 `termination`），且全部共享同一套 `NormedLinear (Linear + LayerNorm + Mish)` MLP 骨架（视觉输入采用 4 层 CNN + `ShiftAug` 随机平移增强）：
1. **Encoder $z = h(s, e)$**：将原始状态或图像 + 任务嵌入 $e$ 映射到 **SimNorm** 归一化的潜空间 $z \in \mathbb{R}^{512}$；
2. **Latent Dynamics $z' = d(z, a, e)$**：在潜空间前向推演一步，输出同样经 **SimNorm** 约束在单纯形集合上；
3. **Reward Predictor $\hat{r} = R(z, a, e)$**：预测离散化 101-bin symlog 奖励分布（末层零初始化）；
4. **Terminal Value Ensemble $\hat{q}_k = Q_k(z, a, e)$**：向量化并行 $N_Q=5$ 个 Q 网络（带 1% Dropout 与末层零初始化），同样使用 101-bin 离散回归，并维护 EMA 目标网络 $\bar{Q}$；
5. **Policy Prior $\hat{a} \sim p(z, e)$**：带 Tanh 压缩的高斯最大熵策略，用于（a）计算 TD 目标避免在训练期跑 MPPI，（b）为推理期 MPPI 注入 `num_pi_trajs=24` 条高质量先验轨迹。

```mermaid
flowchart TB
    subgraph MultiTask["多任务跨本体适配"]
        TaskID["Task ID"] --> TaskEmb["Learnable Task Embedding e<br/>(dim=96, ||e||_2 ≤ 1)"]
        ActMask["Action Mask<br/>(零填充至 max action_dim, 掩码无效维)"]
    end

    subgraph WorldModel["TD-MPC2 Decoder-Free 隐式世界模型"]
        Obs["观测 s_t (State 或 64×64 RGB+ShiftAug)"] --> Enc["Encoder h(s, e)<br/>+ SimNorm (L=64 组 × V=8 维 Softmax)"]
        Enc --> Zt["潜状态 z_t"]
        Zt --> Dyn["Latent Dynamics d(z_t, a_t, e)<br/>+ SimNorm"]
        Dyn --> Znext["预测潜状态 z'_{t+1}"]
        Zt --> Rew["Reward Head R(z_t, a_t, e)<br/>(101-bin symlog two-hot CE)"]
        Zt --> QEns["5× Vectorized Q Ensemble<br/>(torch.vmap, 101-bin CE + Target EMA)"]
        Zt --> Pi["Max-Entropy Policy Prior p(z_t, e)<br/>(Tanh-Gaussian + Action Mask)"]
    end

    subgraph Planning["推理期在线规划: MPPI (H=3, 6~8 轮迭代)"]
        PiTraj["24 条 Policy Prior 展开轨迹"]
        RandTraj["488 条高斯采样轨迹 N(μ, σ²)"]
        Rollout["潜空间展开 H 步 + 终端 Q 引导<br/>G = Σ γ^t R̂ + γ^H Q̄(z_H, p(z_H))"]
        Elite["Top-64 精英轨迹 Softmax 加权更新 (μ, σ)<br/>Gumbel-Softmax 选首步动作 + Warm-start 下一拍"]
        PiTraj --> Rollout
        RandTraj --> Rollout
        Rollout --> Elite
    end

    TaskEmb -.-> Enc & Dyn & Rew & QEns & Pi
    ActMask -.-> Pi & Rollout
    Znext -.->|MSE(z'_{t+1}, sg(h(s_{t+1})))| Enc
    Zt --> PiTraj
```

---

## 3. 核心算法与数学公式

### 3.1 SimNorm（单纯形归一化，防潜空间爆炸的核心）
在无解码器且多步递归展开的隐式模型中，潜状态范数极易发散或坍塌。TD-MPC2 引入 **Simplicial Embedding（SimNorm）**（论文 Eq. 5）：将潜向量 $z \in \mathbb{R}^{L \times V}$ 切分为 $L$ 组（默认 $512 / 8 = 64$ 组），每组维度 $V=8$（`simnorm_dim=8`），在每组内独立执行 Softmax 映射至 $V$ 维概率单纯形（默认温度 $\tau=1$）：
$$
z^\circ \doteq [g_1, \dots, g_L], \qquad g_i = \frac{\exp(z_{i:i+V}/\tau)}{\sum_{j=1}^{V}\exp(z_{i:i+V}/\tau)}
$$
**数学优势**：（1）严格有界 $\|g_i\|_1 = 1, \|z^\circ\|_2 \le \sqrt{L}$，从根源杜绝潜状态和梯度爆炸；（2）天然诱导软稀疏（soft sparsity）而非硬离散量化，保留连续可微性，无需直通估计器（STE）；（3）对 Encoder 与 Dynamics 输出施加相同几何流形约束，大幅稳定多步滚动预测。

### 3.2 联合世界模型目标函数
采样长度为 $H$（默认 $H=3$）的轨迹片段 $(s, a, r, s')_{0:H} \sim \mathcal{B}$，从首帧编码 $z_0 = h(s_0, e)$ 出发递归预测 $z_{t+1} = d(z_t, a_t, e)$，联合优化 $h, d, R, Q$ 与 $e$（论文 Eq. 3）：
$$
\mathcal{L}(\theta) = \mathbb{E}_{(s,a,r,s')_{0:H}\sim\mathcal{B}}\left[\sum_{t=0}^{H-1} \rho^t \Big( c_{\text{cons}}\underbrace{\|z_{t+1} - \mathrm{sg}(h(s_{t+1}, e))\|_2^2}_{\text{潜空间一致性 (权重 20)}} + c_{\text{rew}}\underbrace{\mathrm{CE}(\hat{r}_t, r_t)}_{\text{奖励回归 (权重 0.1)}} + c_{\text{val}}\underbrace{\frac{1}{N_Q}\sum_{k=1}^{N_Q}\mathrm{CE}(\hat{q}_{t,k}, q_t)}_{\text{TD 价值回归 (权重 0.1)}} \Big)\right]
$$
- **时间衰减系数**：$\rho = 0.5$，降低远期开放滚动误差对梯度的干扰；
- **TD 目标**：$q_t = r_t + \gamma(1-d_t)\min_{i\in\{i_1, i_2\}} \bar{Q}_i\big(\mathrm{sg}(h(s_{t+1}, e)),\, p(h(s_{t+1}, e), e),\, e\big)$，从 $N_Q=5$ 个 EMA 目标 Q 网络（Polyak 率 $\tau=0.01$）中随机抽取 2 个取最小值（Subsampled Double-Q），抑制高估偏差；
- **离散 Symlog Two-Hot 交叉熵**：沿用 DreamerV3 的 `symlog`/`symexp` 变换，在 $[-10, +10]$ 区间均匀划分 `num_bins=101` 个桶，将标量目标转为软 two-hot 分布做交叉熵回归，解决不同任务间奖励量级差异巨大的问题。

### 3.3 最大熵策略先验与 RunningScale 归一化
策略先验 $p$ 仅在截断梯度的潜滚动轨迹 `zs.detach()` 上独立更新（论文 Eq. 4）：
$$
\mathcal{L}_p(\psi) = -\mathbb{E}\left[\sum_{t=0}^{H} \rho^t \Big( \frac{\bar{Q}_{\text{avg}}(z_t, \hat{a}_t, e)}{S} + \beta_{\text{ent}} \tilde{\mathcal{H}}\big(p(\cdot \mid z_t, e)\big) \Big)\right]
$$
- 其中 $\bar{Q}_{\text{avg}}$ 为从 detach 后的 Q 集成中随机采样 2 个 Q 的均值；
- **$S$（`RunningScale`）**：追踪首步 $Q$ 值的 5%–95% 分位距的 EMA（下限为 1.0），在保持固定熵系数 $\beta_{\text{ent}}=10^{-4}$ 的同时自动适配任意回报尺度；
- **跨动作维度熵缩放**：多任务下有效动作维度 $m_{\text{task}}$ 各异，源码将对数概率按有效维度加权（`scaled_entropy`），避免高维动作任务熵项失衡。

### 3.4 带策略先验与终端价值的 MPPI 潜空间规划
在线决策时，TD-MPC2 求解带终端价值自举的有限视野轨迹优化问题（论文 Eq. 1 & 6）：
$$
\mu^*, \sigma^* = \arg\max_{\mu, \sigma} \mathbb{E}_{a_{t:t+H}\sim\mathcal{N}(\mu, \sigma^2)}\left[\sum_{h=0}^{H-1} \gamma^h R(z_{t+h}, a_{t+h}, e) + \gamma^H Q_{\text{avg}}\big(z_{t+H}, p(z_{t+H}, e), e\big)\right]
$$
每步决策执行 $K=6$ 轮（动作维 $\ge 20$ 时自动增至 $K=8$ 轮）迭代优化：
1. **混合候选生成**：总计 `num_samples=512` 条候选轨迹，其中前 `num_pi_trajs=24` 条由策略先验 $p$ 在潜动力学中自回归展开生成，其余 488 条从当前高斯分布 $\mathcal{N}(\mu, \sigma^2)$ 采样（并以**上一时间步规划均值左移 1 步**作 warm-start）；
2. **精英加权更新**：计算全部 512 条轨迹的折扣回报 + 终端 Q 均值，选出 Top `num_elites=64` 条，按温度 $\lambda_{\text{temp}}=0.5$ 计算指数权重 $w_i \propto \exp\big(\lambda_{\text{temp}}(G_i - G_{\max})\big)$，加权更新 $(\mu, \sigma)$ 并截断 $\sigma \in [0.05, 2.0]$；
3. **动作选择**：按精英权重做 Gumbel-Softmax 采样选出一条精英轨迹，取首步动作执行（训练期叠加高斯探索噪声）。

### 3.5 多任务统一机制：范数受限 Task Embedding + Action Masking
- **可学习任务嵌入**：`nn.Embedding(len(tasks), 96, max_norm=1)` 强制 $\|e\|_2 \le 1$，拼接至全部 5 个组件输入中；
- **零填充 + 动作掩码**：所有不同本体的状态与动作统一零填充至最大维度；`WorldModel.pi()` 与 `_plan()` 中对均值、标准差、采样噪声及规划动作乘以 `_action_masks[task]`，确保无效维度不产生梯度噪声也不干扰 TD 目标与规划。

---

## 4. 源码深度剖析

本地克隆仓库位于 `open_repos/WM/tdmpc2/`，代码极为精炼、工程化程度高（原生集成 `tensordict`、`torch.vmap` 与 `torch.compile(mode="reduce-overhead")`）：

```text
open_repos/WM/tdmpc2/tdmpc2/
├── config.yaml               # 全部默认超参（所有 104 任务完全一致）
├── train.py / evaluate.py    # Hydra 入口与评估脚本
├── tdmpc2.py                 # TDMPC2 核心类：act(), _plan() (MPPI), _estimate_value(), _update(), update_pi()
├── common/
│   ├── world_model.py        # WorldModel：TaskEmb, _action_masks, encode, next, reward, pi, Q (vmap Ensemble)
│   ├── layers.py             # SimNorm, NormedLinear (Linear+LN+Mish), Ensemble (vmap), ShiftAug, conv, enc
│   ├── math.py               # symlog, symexp, two_hot, two_hot_inv, soft_ce, squash, gumbel_softmax_sample
│   ├── scale.py              # RunningScale（5%–95% 分位距 EMA 缩放器）
│   ├── buffer.py             # TorchRL TensorDict 经验回放缓冲
│   └── init.py               # weight_init + 奖励/Q 末层 zero_ 初始化
├── trainer/
│   ├── online_trainer.py     # 单任务在线交互训练循环（默认 UTD=1）
│   └── offline_trainer.py    # 大规模 80 任务离线多任务训练循环
└── envs/                     # dmcontrol.py, metaworld.py, maniskill.py, myosuite.py, wrappers/multitask.py
```

### 关键实现链路逐行追踪

1. **SimNorm 与 NormedLinear（`tdmpc2/common/layers.py`）**：
   - `SimNorm.forward(x)` 仅 4 行代码：`x.view(*shp[:-1], -1, self.dim)` → `F.softmax(x, dim=-1)` → `x.view(*shp)`，挂载在 `enc()` 的输出层及 `WorldModel._dynamics` 的最后一层。
   - `Ensemble` 使用 `tensordict.from_modules` 将 5 个 Q 网络参数打包进单一 `TensorDictParams`，前向通过 `torch.vmap(self._call, (0, None), randomness="different")` 并行执行全部 5 个 Q 网络（带独立 Dropout 掩码），极大降低 GPU kernel 启动开销。
2. **WorldModel 初始化与防参数冗余技巧（`tdmpc2/common/world_model.py`）**：
   - `__init__` 对奖励头最后一层权重 `self._reward[-1].weight` 和 Q 集成末层权重 `self._Qs.params["2", "weight"]` 显式调用 `init.zero_`，确保训练初期输出为 0（避免随机初始高 Q 引导错误规划）。
   - `init()` 利用 meta tensor 构造 `_detach_Qs`（共享参数但断开梯度，用于 `update_pi`）和 `_target_Qs`（Polyak EMA 目标网络，`soft_update_target_Q()` 执行 `lerp_`），同时避免 `state_dict` 重复保存权重。
3. **训练更新链路（`tdmpc2/tdmpc2.py: TDMPC2._update`）**：
   - **优化器差异化学习率**：Encoder 学习率乘以 `enc_lr_scale=0.3`（即 `9e-5`），其余世界模型组件为 `3e-4`；策略优化器 `pi_optim` 完全独立（`Adam, lr=3e-4, eps=1e-5`），且梯度裁剪统一为 `grad_clip_norm=20`。
   - **前向滚动与损失计算**：
     1. `with torch.no_grad(): next_z = self.model.encode(obs[1:], task)` 计算目标潜表征，并调用 `_td_target()`（使用 `Q(..., return_type='min', target=True)`）得到 TD 目标；
     2. 从 `z = self.model.encode(obs[0], task)` 开始沿真实动作序列展开 $H=3$ 步，累加加权一致性损失 `F.mse_loss(z, _next_z) * rho**t`；
     3. 在滚动状态 `_zs = zs[:-1]` 上同时计算 `reward_loss`（`math.soft_ce`）与全部 5 个 Q 的 `value_loss`（`math.soft_ce`），按 `20 : 0.1 : 0.1` 加权反传更新世界模型；
     4. 调用 `self.update_pi(zs.detach(), task)`，用 `RunningScale` 缩放 Q 值后最大化 `entropy_coef * scaled_entropy + qs`；
     5. 调用 `self.model.soft_update_target_Q()` 完成一步 Polyak 软更新。
4. **MPPI 规划链路（`tdmpc2/tdmpc2.py: TDMPC2._plan` & `_estimate_value`）**：
   - 自动根据动作维度启发式增加迭代轮数：`self.cfg.iterations += 2 * int(cfg.action_dim >= 20)`（从 6 轮增至 8 轮，专门惠及 21 维 Humanoid、38 维 Dog、39 维 MyoSuite）；
   - 自适应折扣因子 `_get_discount(episode_length)`：根据回合长度线性缩放 $\gamma \in [0.95, 0.995]$，使不同时长的任务（如 Meta-World 100 步 vs DMControl 1000 步）保持统一的有效规划视野；
   - `_plan()` 完整用 `torch.compile(self._plan, mode="reduce-overhead")`（CUDA Graphs）加速，消除 6 轮循环中 Python 调度延迟。

---

## 5. 实验结果与关键消融

### 5.1 104 项在线连续控制基准对比（固定单套超参，5M 参数，UTD=1）
所有单任务实验均使用默认 **5M 参数**、**batch size=256**、**UTD=1**（对比 DreamerV3 的 ~20M 参数与高 UTD，以及 SAC/TD-MPC 的 512 batch size + 逐任务调参）：
- **四大领域全面领先（Paper Fig. 1 & Fig. 4）**：在 DMControl（39 任务）、Meta-World（50 任务）、ManiSkill2（5 任务）、MyoSuite（10 任务）上，TD-MPC2 的样本效率与渐近得分均显著领先 SAC、DreamerV3 和旧版 TD-MPC；
- **高维运动控制（Paper Fig. 5）**：在 **Humanoid（$\mathcal{A}\in\mathbb{R}^{21}$）** 和 **Dog（$\mathcal{A}\in\mathbb{R}^{38}$）** 任务上，SAC 和 DreamerV3 在 Dog 环境中出现数值不稳定，而 TD-MPC2 凭借 SimNorm + 8 轮 MPPI 稳定达到接近满分（Dog Walk/Trot/Run 与 Humanoid Walk/Run 显著领先）；
- **精细物体操作（Paper Fig. 6）**：在 ManiSkill2 的 Lift/Pick/Stack Cube、Turn Faucet 及 **74 类物体 Pick YCB** 任务上，DreamerV3 难以学会精细抓取放置，而 TD-MPC2 在全部 5 项操作任务上大幅领先；
- **视觉 RL（Paper Fig. 10）**：在 10 项图像版 DMControl 上将 Encoder 替换为 4 层 CNN + `ShiftAug`，不改任何超参即追平视觉专精 SOTA（DrQ-v2 与 DreamerV3）。

### 5.2 大规模多任务 Scaling Law（80 任务 / 545M transitions，单 RTX 3090，Paper Table 1 & Fig. 7）
| 模型参数量 | 80 任务集（DMControl 30 + Meta-World 50）归一化得分 | 30 任务 DMControl 归一化得分 | 单卡 RTX 3090 训练耗时（GPU days） |
|---:|---:|---:|---:|
| **1M** | 16.0 | 18.9 | 3.7 |
| **5M** | 49.5 | 28.3 | 4.2 |
| **19M** | 57.1 | 54.2 | 5.3 |
| **48M** | 68.0 | 59.4 | 12.0 |
| **317M** | **70.6** | **71.4** | 33.0 |

- **未饱和可扩展性**：从 1M 扩至 317M（放大 300×，仅将 batch size 从 256 提到 1024，其余超参全不变），多任务得分从 **16.0 → 70.6**（DMControl 30 任务 **18.9 → 71.4**）单调攀升且尚未饱和，彻底逆转旧版 TD-MPC 扩参即崩塌的问题；
- **语义任务空间与少样本迁移（Paper Fig. 7 右 & Fig. 8）**：t-SNE 显示受控于 $\|e\|_2\le 1$ 的 Task Embedding 自发按物理形态与任务语义聚类（Walker/Cheetah/Hopper 与 Door/Pick-Place 自然分组）；将 70 任务预训练的 19M 模型微调至 10 个未见新任务，仅 20k 环境步归一化得分即达 **47.0 vs 从零训练 24.0（~2× 提升）**。

### 5.3 关键消融实验（Paper Fig. 9：3 大最难单任务 + 19M 80 任务多任务）
| 消融维度 | 变体 | 19M 80 任务归一化得分 | 核心结论 |
|---|---|---:|---|
| **决策方式（Actor）** | 仅 Policy / 仅 Planning / **Planning + Policy** | 42.2 / 53.7 / **54.2** | 在线 MPPI 规划带来 **+12.0 分**巨大增益，叠加 Policy 先验在极难单任务上加速收敛最明显 |
| **归一化（Normalization）** | No Norm / SimNorm / **LN + SimNorm** | 46.8 / 51.0 / **54.2** | SimNorm 贡献 +4.2 分且消除梯度爆炸；叠加 LayerNorm 再涨 +3.2 分 |
| **回归目标（Regression）** | Continuous MSE / **Discrete Two-Hot CE** | 49.6 / **54.2** | 离散 symlog two-hot 回归跨任务量级稳定性显著更优（+4.6 分） |
| **Q 网络数量（`num_q`）** | 2 / **5 (默认)** / 10 | 53.5 / **54.2** / **57.0** | 更多 Q 集成进一步压制过估计并提升多任务上限（10 个 Q 再涨 +2.8 分） |

---

## 6. 同类 WM 横向对比表

| 路线类别 | 代表模型 | 潜空间/观测建模 | 训练目标 | 规划/策略机制 | 优势场景 | 局限 |
|---|---|---|---|---|---|---|
| **Decoder-Free 隐式 MBRL** | **TD-MPC2** | SimNorm 512 维连续潜空间（无解码） | 潜一致性 MSE + Two-Hot Reward/TD-Q + MaxEnt Pi | 在线 MPPI（H=3, 512 样本）+ Policy 先验 + 终端 Q | 高维连续控制、多物体操作、多本体多任务扩展 | 不原生支持离散动作；无像素可视化；依赖奖励信号 |
| **生成式隐空间 MBRL** | **DreamerV3** | Block-GRU + 32×64 离散潜变量 | 像素/状态重建 + Free-Bits KL + 想象 AC | 纯策略采样（无在线规划） | 离散/稀疏奖励/视觉开放世界（Atari, Minecraft） | 高维精细连续控制（Dog/ManiSkill2）易不稳且精度弱 |
| **视频世界模型 MBRL** | **Dreamer 4** | 因果视频 Tokenizer + 2D Transformer | Shortcut Forcing + MTP BC + 离线 PMPO | 冻结视频 WM 内离线想象 RL | 复杂像素对象交互、纯离线长程键鼠控制 | 算力开销极高（2B 参数）、面向视频帧而非低延迟 100Hz 关节力控 |
| **非生成式 JEPA 表征 WM** | **V-JEPA 2 / LeWM** | ViT 掩码特征 / SIGReg 高斯潜空间 | 纯无监督潜特征预测（无奖励依赖） | CEM-MPC 最小化目标图像潜距离 | 海量无标视频预训练 + 零样本目标条件规划 | 需要显式目标图像；缺乏长期密集回报价值函数自举 |
| **像素扩散 MBRL** | **DIAMOND** | 原始 RGB 图像空间 | EDM 扩散去噪 + 奖励/终止头 | 像素空间想象 Actor-Critic | 视觉细节决定成败的 2D/FPS 游戏 | 维度过高，不适合 38 维连续机器人关节控制 |
| **交互视频 / 3D 空间 WM** | **Cosmos / Genie / HunyuanWorld** | 3D VAE 视频潜空间 / 3DGS | 扩散/Flow Matching 视频生成 | 相机/键鼠/语言条件交互生成 | 高保真物理仿真与合成数据生成 | 非直接闭环控制策略，需外接策略或转 WAM |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **离散动作空间支持不足**：基于高斯采样的连续 MPPI 与重参数化策略无法直接用于 Atari 或 Minecraft 这类离散动作域，正如作者在 Section 5 所坦言，尚未存在“通吃离散与连续控制”的单一开箱即用算法；
2. **强依赖奖励函数与任务 ID**：训练依赖明确标量奖励信号和已知任务索引，无法像 V-JEPA 2 或 Dreamer 4 那样直接从海量无奖励、无动作的互联网视频中预训练通用物理常识；
3. **短视野局部规划天花板**：默认 `horizon=3` 高度依赖终端 Q 函数的全局准确性；在极度稀疏奖励或需要长程记忆（部分可观测 POMDP）的环境中，缺乏循环记忆状态 $h_t$（编码器仅看单帧）容易受阻；
4. **微调机制尚属探索期**：新任务微调（Fig. 8）仍需清空 Replay Buffer 并全量微调，尚未解决多任务连续学习中的灾难性遗忘与零样本语言指令泛化。

### 7.2 实践启示
- **机器人连续控制与灵巧操作首选隐式世界模型范式**：对于本体状态或局部视觉驱动的高维连续控制（如人形、四足、双臂关节空间），无需耗费算力重建像素，**SimNorm + 离散 Two-Hot TD + 短视野 MPPI** 是在极小模型（5M）和 UTD=1 下即可打败重型模型的最优性价比方案。
- **工程加速范式**：`tdmpc2` 源码展示了 PyTorch 2.x 时代强化学习提速的标准写法——用 `TensorDict` + `torch.vmap` 向量化 Q 集成、用 `torch.compile(mode="reduce-overhead")` CUDA Graphs 固化 MPPI 多轮循环与 `_update`，使在线规划延迟大幅压缩。
- **与 WAM/VLA 的融合方向**：TD-MPC2 的离散 Q 集成与潜空间 MPPI 思想可直接作为现代 VLA/WAM 模型的“测试期价值重排/引导器（Test-Time Value Guidance）”，弥补纯行为克隆策略对次优数据的脆弱性。

### 7.3 完整参考文献
1. Hansen, N., Su, H., & Wang, X. (2024). *TD-MPC2: Scalable, Robust World Models for Continuous Control*. ICLR 2024. arXiv:2310.16828. Code: `https://github.com/nicklashansen/tdmpc2`.
2. Hansen, N., Wang, X., & Su, H. (2022). *Temporal Difference Learning for Model Predictive Control* (TD-MPC). ICML 2022.
3. Lavoie, S., Tsirigotis, C., Schwarzer, M., Vani, A., Noukhovitch, M., Kawaguchi, K., & Courville, A. (2022). *Simplicial Embeddings in Self-Supervised Learning and Downstream Classification*. ICLR 2023.
4. Hafner, D., Pasukonis, J., Ba, J., & Lillicrap, T. (2023). *Mastering Diverse Domains through World Models* (DreamerV3). arXiv:2301.04104.
5. Williams, G., Aldrich, A., & Theodorou, E. (2015). *Model Predictive Path Integral Control using Covariance Variable Importance Sampling* (MPPI). arXiv:1509.01149.
6. Lambert, N., Amos, B., Yadan, O., & Calandra, R. (2020). *Objective Mismatch in Model-based Reinforcement Learning*. L4DC 2020.
