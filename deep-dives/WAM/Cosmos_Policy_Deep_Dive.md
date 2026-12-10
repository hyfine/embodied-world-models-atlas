# Cosmos Policy 深度技术解析：零架构改动的视频基座单阶段后训练与价值规划 WAM

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *Cosmos Policy: Fine-Tuning Video Models for Visuomotor Control and Planning*（arXiv:2601.16163，2026-01-22） |
| **开源仓库** | [`NVlabs/cosmos-policy`](https://github.com/NVlabs/cosmos-policy)（本地：`open_repos/WAM/cosmos-policy`） |
| **社区热度（2026-12）** | **898 Stars** / 109 Forks（开源 WAM 综合热度排名第 10），License: Apache-2.0 |
| **研发机构** | NVIDIA & Stanford University（Moo Jin Kim, Yihuai Gao, Tsung-Yi Lin, Ming-Yu Liu, Chelsea Finn, Jinwei Gu 等） |
| **模型底座与规模** | **NVIDIA Cosmos-Predict2-2B-Video2World**（2B DiT + Wan2.1 16 通道 3D 因果 VAE + T5-XXL 文本编码器），**零架构改动（Zero Architectural Modifications）**全量微调 |
| **范式定位** | **极简联合式（Unified）隐帧注入 WAM（策略 + 世界模型 + 价值函数三合一）** —— 将动作块、本体状态、未来多视角图像与状态价值全部编码为视频扩散序列中的标准隐帧（Latent Frames） |
| **核心贡献** | 1. **隐帧注入（Latent Frame Injection）**：不增设任何动作头、状态编码器或价值网络，直接把归一化后的本体状态、动作块、未来状态与蒙特卡洛回报平铺复制进 $C' \times H' \times W'$ 的隐帧槽位，用原版 EDM 视频扩散目标单阶段端到端后训练；<br>2. **单模型三职能统一（Policy + World Model + Value Function）**：通过同一序列上的不同条件掩码（50/25/25 平衡批采样），在单一 2B 模型内同时学会策略 $p(a, s', V \mid s)$、世界模型 $p(s', V \mid s, a)$ 与价值函数 $p(V \mid s')$；<br>3. **面向策略的混合噪声分布（HybridEDMSDE）**：训练采用 70% Log-Normal + 30% $\mathcal{U}[1, 85]$ 高噪加权，推理截断 $\sigma_{\min} = 4$，显著降低动作与价值 L1 误差；<br>4. **测试时 Best-of-N 价值规划**：基于在线 Rollout 数据精调规划模型，结合 **3× 世界模型 + 5× 价值集成（共 15 次预测）与 Majority Mean 聚合**，在真机高难 ALOHA 任务上额外提升 **+12.5 分**；直出策略在 **LIBERO 达 98.5%**、仅用 50 条示教在 **RoboCasa 达 67.1%**（超越 300–3000 条示教基线）。 |

---

## 1. 问题动机与范式定位

### 1.1 为什么现有视频策略适配如此繁琐？

视频基础模型（如 Cosmos-Predict2、Wan2.1/2.2）在海量视频中习得了隐式物理规律、多模态时空分布与三维一致性，但传统方法将其改造成机器人策略通常面临两类工程复杂度：
1. **多阶段流水线 + 额外异构模块**：先微调视频模型，再外挂独立的动作扩散专家（Action Expert / MoT）或逆动力学模型（IDM），引入新参数初始化不稳定、跨模态对齐脆弱、超参耦合等问题；
2. **缺少可测试时纠偏的价值评估**：大多数端到端 WAM（如 DreamZero、LingBot-VA、Fast-WAM）只能输出单条动作块，缺乏内置的**状态价值函数 $V(s')$**，无法在多模态或亚毫米高风险任务（如拉链袋装糖）中对候选动作进行前瞻打分与择优。

### 1.2 范式定位：极简主义的“万物皆视频隐帧”联合 WAM

Cosmos Policy 提出一个极其大胆且优雅的假设：**既然现代视频扩散 DiT 天生擅长在连续隐空间中拟合高维、强多模态的时间序列分布，我们根本不需要改动一行模型架构，只需把非图像模态伪装成视频隐帧即可！**

- **耦合方式**：**单 DiT 零架构改动全联合建模**（不仅联合视频与动作，还把**本体状态 $q$ 与回报价值 $V(s')$** 一并纳入同一扩散序列）。
- **推理期双工作模式**：
  - **直接策略模式（Direct Policy，并行解码）**：单次扩散采样（5–10 步，甚至 1 步仅 160 ms）并行生成 $(a, s', V(s'))$，直接取出动作块执行、丢弃未来图与价值；
  - **模型规划模式（Model-Based Planning，自回归 Best-of-N）**：利用自收集 Rollout 精调出的规划模型，按 $a \to s' \to V(s')$ 自回归生成多候选轨迹并择优执行。

---

## 2. 整体架构拆解

### 2.1 论文原图：全景与隐帧注入机制

![Cosmos Policy Overview](../figures/cosmos_policy/fig1_p1.png)
> *原图来源：Paper Fig. 1, PDF 第 1 页 —— Cosmos Policy 直接基于 NVIDIA Cosmos-Predict2-2B 视频基础模型进行单阶段后训练，零架构改动即可处理多视角相机与本体状态，联合生成动作块、未来状态与状态价值。*

![Cosmos Policy Latent Frame Injection](../figures/cosmos_policy/fig2_p4.png)
> *原图来源：Paper Fig. 2, PDF 第 4 页 —— Cosmos Policy 核心机制“隐帧注入（Latent Frame Injection）”：先将多视角图像（复制 4 帧以匹配 4× 时间压缩）及占位空白帧经 Wan2.1 VAE 编码为隐帧序列，再将归一化后的本体状态、动作块与价值直接覆写进对应占位隐帧，按 $(s, a, s', V(s'))$ 顺序做标准条件视频扩散。*

### 2.2 隐帧序列排布与双部署 Best-of-N 规划架构（Mermaid）

```mermaid
flowchart TB
    subgraph Seq["11 帧隐空间序列排布 (RoboCasa / ALOHA, state_t=11; LIBERO 为 9 帧)"]
        direction LR
        F0["[0] Blank<br/>占位帧<br/>(对齐VAE首帧规则)"]
        F1["[1] Curr Proprio<br/>本体状态 q_t<br/>(平铺覆写)"]
        F2["[2..4] Curr Imgs<br/>腕部+多路第三视角<br/>(4份复制进VAE)"]
        F5["[5] Action Chunk<br/>动作块 a_{t:t+K}<br/>(平铺覆写)"]
        F6["[6] Future Proprio<br/>未来状态 q_{t+K}<br/>(平铺覆写)"]
        F7["[7..9] Future Imgs<br/>未来多视角图像<br/>(VAE 隐帧)"]
        F10["[10] Value V(s')<br/>折扣蒙特卡洛回报<br/>(标量平铺覆写)"]
        F0 --> F1 --> F2 --> F5 --> F6 --> F7 --> F10
    end

    subgraph Modes["通过 condition_video_input_mask 切换三种职能 (零架构改动)"]
        M1["Policy (50% Batch)<br/>条件: [0..4] (s)<br/>目标: [5..10] (a, s', V)"]
        M2["World Model (25% Batch)<br/>条件: [0..5] (s, a)<br/>目标: [6..10] (s', V)"]
        M3["Value Function (25% Batch)<br/>条件: [6..9] (仅 s', 掩蔽 s,a)<br/>目标: [10] (V(s'))"]
    end

    subgraph Plan["测试时双模型 Best-of-N 规划 (N=8 并行 GPU)"]
        P1["Policy Model (原始 Checkpoint)<br/>采样 N=8 个候选动作块 (10步)"]
        P2["Planning Model (648 Rollout 精调)<br/>每候选采样 3 次未来状态 s' (5步)"]
        P3["Planning Model 价值评估<br/>每个 s' 采样 5 次 V(s') (5步)<br/>共 3x5=15 次估值 -> Majority Mean"]
        P4["选出最高分候选动作块 -> 机械臂执行"]
        P1 --> P2 --> P3 --> P4
    end

    Seq --> Modes
    Modes -->|"基础后训练"| P1
    Modes -->|"90% WM+V / 10% Policy 精调"| P2
```

### 2.3 隐帧注入的三个精妙工程细节（Paper Appendix A.1 & Fig. 8）

1. **为什么第 0 帧必须是 Blank 空白占位帧？**
   Wan2.1 3D 因果 VAE 对视频首帧单独编码（压缩比 1:1），而对后续帧每 4 帧压缩为 1 个隐帧（压缩比 4:1）。为了保证“当前时刻观测 $s$”与“未来时刻观测 $s'$”拥有**完全一致的 VAE 潜在表征分布**，Cosmos Policy 特意在序列最前端放置 1 帧全零占位帧占据第 0 隐帧，并把后续每一路静态图像各自复制 4 份送入 VAE，使得每个视角严格映射为 1 个对称隐帧！
2. **如何将低维向量编码进高维隐帧体积？**
   对于 224×224 图像，Wan2.1 VAE 输出的单隐帧形状为 $(C'=16, H'=28, W'=28)$，共 $12{,}544$ 个浮点数。而一个动作块（例如 LIBERO $16 \times 7 = 112$ 维，ALOHA $50 \times 14 = 700$ 维）远小于 $12{,}544$。代码先将非图像模态归一化到 $[-1, +1]$，再拉平后沿展平维度**循环重复填充（Tile/Duplicate）**满整个 $C' \times H' \times W'$ 体积。
3. **推理时无需 VAE 解码，直接均值反提取**：
   生成去噪后的隐帧后，直接把动作隐帧按块长度切分并对所有重复副本求均值再反归一化，即可恢复高精度动作块；价值标量更是直接对整张隐帧求全局均值再映射回 $[0, 1]$，完全免去 VAE Decoder 开销！

---

## 3. 核心算法与数学公式

### 3.1 EDM 去噪分数匹配目标与辅助监督

Cosmos-Predict2 原生采用 Karras 等人的 **EDM 去噪分数匹配**目标，Cosmos Policy 一字不改地复用该目标（仅按任务样本类型切换条件掩码 $m_{\text{cond}}$）：

$$\mathcal{L}(D_\theta, \sigma) = \mathbb{E}_{x_0, c, n}\left[\, w(\sigma)\,\bigl\| (1 - m_{\text{cond}}) \odot \bigl(D_\theta(x_{\text{in}}; \sigma, c) - x_0\bigr) \bigr\|_2^2 \,\right]$$

其中干净隐帧序列 $x_0 = [b, s, a, s', V(s')]$，条件部分通过 `FRAME_REPLACE` 策略替换为带微弱噪声 $\sigma_{\text{cond}} = 10^{-4}$ 的真值隐帧，非条件部分加入 $n \sim \mathcal{N}(0, \sigma^2 I)$。

**单批次 50 / 25 / 25 三任务联合分解**：
- **50% 策略样本（来自成功示教集）**：优化 $p_\theta(a, s', V(s') \mid s, c)$ —— 同时以未来状态 $s'$ 和价值 $V(s')$ 作为策略的**辅助监督目标（Auxiliary Targets）**；
- **25% 世界模型样本（来自含失败轨迹的 Rollout 集）**：将动作帧掩码置 1（设为干净条件），优化 $p_\theta(s', V(s') \mid s, a, c)$；
- **25% 价值函数样本（来自 Rollout 集）**：仅将价值帧掩码置 0，其余置 1，优化 $p_\theta(V(s') \mid s, a, s', c)$；在规划精调阶段进一步将 $(s, a)$ 掩码置 0（屏蔽输入），训练纯状态价值 $V(s')$（或屏蔽 $s'$ 以对比无模型 $Q(s,a)$）。
- 价值标签采用稀疏终端回报的**蒙特卡洛折扣回报**：$V^\pi(s_t) = \gamma^{H-t} R(s_H, a_H)$。

### 3.2 面向策略的混合噪声分布（HybridEDMSDE，Paper Appendix A.2.1）

原版 Cosmos-Predict2 使用偏重中低噪声的 Log-Normal 分布 $p_{\text{LN}}(\sigma)$，但对于从纯噪声生成动作与价值而言，高噪声区训练不足会导致采样前期轨迹偏航。Cosmos Policy 提出**混合噪声分布**：

$$\sigma \sim 0.7 \cdot \text{LogNormal}(p_{\text{mean}}, p_{\text{std}}^2) + 0.3 \cdot \mathcal{U}(1.0,\; 85.0)$$

同时在推理采样时发现 $\sigma \to 0$ 的最后几步信噪比极低、反而劣化动作与价值精度，因此**将推理下界从标准 EDM 的 $\sigma_{\min} = 0.002$ 抬高至 $\sigma_{\min} = 4$**（保持 $\sigma_{\max} = 80$），实证可显著压低动作与价值的 L1 误差。

### 3.3 双模型 Best-of-N 规划与 Majority Mean 聚合

在包含成功与失败经验的在线 Rollout 数据上（如 ALOHA 648 条 Rollout），以 **90%（45% WM + 45% Value）+ 10% Policy** 比例精调出独立的 **Planning Model**，并与原始 **Policy Model** 构成 **On-Policy 双部署架构**：
1. Policy Model 并行采样 $N$ 条候选动作块 $\{a^{(1)}, \dots, a^{(N)}\}$（ALOHA 中 $N=8$，跨 8 卡 H100 并行，10 步去噪）；
2. Planning Model 对每个候选动作 $a^{(i)}$ 独立采样 **3 次**未来状态 $\hat{s}'^{(i, j)}$（5 步去噪）；
3. Planning Model 对每个预测未来态 $\hat{s}'^{(i, j)}$ 再独立采样 **5 次**价值 $\hat{V}^{(i, j, k)}$（5 步去噪），形成每个候选动作 $3 \times 5 = 15$ 个价值预测；
4. **Majority Mean 聚合**：先按成功阈值判断 15 个预测中多数派是“成功”还是“失败”——若多数预测失败则直接记 0 分，若多数预测成功则仅对成功子集求均值，以此消除双峰价值分布与离群值干扰，选出最高分动作块执行。

---

## 4. 源码深度剖析

### 4.1 本地仓库真实目录结构（`open_repos/WAM/cosmos-policy/`）

```text
open_repos/WAM/cosmos-policy/
├── cosmos_policy/
│   ├── models/
│   │   ├── policy_text2world_model.py        # [核心] CosmosPolicyDiffusionModel + replace_latent_with_action_chunk / proprio
│   │   └── policy_video2world_model.py       # [核心] CosmosPolicyVideo2WorldModel: 三职能条件掩码动态构造
│   ├── modules/
│   │   ├── hybrid_edm_sde.py                 # HybridEDMSDE (70% LogNormal + 30% Uniform[1, 85])
│   │   └── cosmos_sampler.py                 # CosmosPolicySampler (sigma_min=4 截断采样)
│   ├── conditioner.py / constants.py / trainer.py
│   ├── config/experiment/cosmos_policy_experiment_configs.py  # LIBERO / RoboCasa / ALOHA 实验配置
│   ├── datasets/                             # LIBERO / RoboCasa / ALOHA 隐帧序列构建数据集
│   └── experiments/robot/
│       ├── cosmos_utils.py                   # [核心] 隐帧动作/价值提取、majority_mean 聚合、Best-of-N 并行 WorkerPool
│       ├── libero/ / robocasa/ / aloha/      # 三大基准评估与真机部署脚本
└── cosmos_policy/_src/predict2/              # 原生 Cosmos-Predict2-2B 底座代码 (零架构修改)
```

### 4.2 核心代码链路追踪

#### (1) 隐帧覆写实现：`replace_latent_with_action_chunk()` & `replace_latent_with_proprio()`
位于 `cosmos_policy/models/policy_text2world_model.py`（L45–155）：
- 输入 VAE 编码后的干净隐帧张量 `x0`（形状 `(B, 16, T', H', W')`）以及对应模态的目标槽位索引 `action_indices` / `proprio_indices`；
- 将 `action_chunk` 展平为 `(B, K * action_dim)`，校验 `num_action_elements <= C' * H' * W'` 后，计算向上取整重复次数 `num_repeats = (latent_elements + num_action_elements - 1) // num_action_elements`，调用 `flat_action.repeat(1, num_repeats)[:, :latent_elements]` 填满目标隐帧并原地覆写 `new_x0[batch_indices, :, action_indices, :, :] = result`。

#### (2) 三职能条件掩码路由：`CosmosPolicyVideo2WorldModel.get_data_and_condition()`
位于 `cosmos_policy/models/policy_video2world_model.py`（L93–250）：
- 先调用父类 `set_video_condition()` 设置基础当前帧条件掩码 `condition_video_input_mask_B_C_T_H_W`（LIBERO `state_t=9, min_conditional_frames=4`；RoboCasa/ALOHA `state_t=11, min_conditional_frames=5`）；
- 当 batch 含 `rollout_data_mask` 时：
  - 对 `world_model_sample_mask` 样本：将 `data_batch["action_latent_idx"]` 处的掩码置为 `1`（把动作帧转为干净条件）；
  - 对 `value_function_sample_mask` 样本：先将所有帧置 `1`，再将 `data_batch["value_latent_idx"]` 置 `0`；
  - 若开启 `mask_current_state_action_for_value_prediction`（训练纯未来态价值 $V(s')$），则进一步把当前 `proprio`、各路当前相机图像和 `action_latent_idx` 的条件掩码全部清零；若开启 `mask_future_state_for_qvalue_prediction`（训练无模型 $Q(s, a)$），则清零所有未来状态槽位！同一模型无缝切换 $V(s,a,s')$、$V(s')$ 与 $Q(s,a)$。

#### (3) 隐帧反提取与 Best-of-N 并行规划：`cosmos_policy/experiments/robot/cosmos_utils.py`
- `get_latent_indices_from_model_config(model)` 根据 `state_t` 和 `min_num_conditional_frames` 自动返回当前/未来状态起止下标；
- `extract_action_chunk_from_latent_sequence()` 与 `extract_value_from_latent_sequence()` 对生成隐帧做去重复均值解码，无需任何 VAE 解码；
- `aggregate_value_predictions(..., value_ensemble_aggregation_scheme="majority_mean")` 实现多数派阈值筛选与组内平均；
- `get_action()`、`get_future_state_prediction()`、`get_value_prediction()`、`get_qvalue_prediction()` 通过多进程 `Queue` 在 `num_queries_best_of_n` 张 GPU 上并发搜索。

---

## 5. 实验结果与关键消融

### 5.1 三大基准直接策略评测（无规划，Direct Policy）

#### (1) LIBERO（6000 trials，Paper Table 1，单位：%）

| 方法 | Spatial | Object | Goal | Long | **Average** |
|---|---:|---:|---:|---:|---:|
| Diffusion Policy | 78.3 | 92.5 | 68.3 | 50.5 | 72.4 |
| $\pi_0$ | 96.8 | 98.8 | 95.8 | 85.2 | 94.2 |
| $\pi_{0.5}$ | **98.8** | 98.2 | 98.0 | 92.4 | 96.9 |
| OpenVLA-OFT | 97.6 | 98.4 | 97.9 | 94.5 | 97.1 |
| CogVLA | 98.6 | 98.8 | 96.6 | 95.4 | 97.4 |
| **Cosmos Policy (Ours)** | 98.1 | **100.0** | **98.2** | **97.6** | **98.5** |

#### (2) RoboCasa 24 厨房任务（全未见物体实例，3600 trials，Paper Table 2）

| 方法 | 每任务示教数 | **Average SR (%)** |
|---|---:|---:|
| GR00T-N1 | 300 | 49.6 |
| UVA | **50** | 50.0 |
| DP-VLA | 3000 | 57.3 |
| UWM | 1000 | 60.8 |
| $\pi_0$ | 300 | 62.5 |
| GR00T-N1.5 | 300 | 64.1 |
| Video Policy / FLARE / GR00T-N1.5+HAMLET | 300 | 66.0 / 66.4 / 66.4 |
| **Cosmos Policy (Ours, 5 步)** | **50** | **67.1** |
| **Cosmos Policy (仅 1 步去噪, 0.16 s)** | **50** | **66.4** |

*极高数据效率*：仅用 **50 条人类遥操作示教**即超越使用 **300–3000 条示教**的各类 VLA/WAM！

#### (3) 真机 ALOHA 四项双臂任务（101 trials，总分 100，Paper Table 3）

| 方法 | Put X on Plate (Full) | Fold Shirt (Full) | Put Candies in Bowl (Full) | Put Candy in Ziploc Bag (Full) | **In-Dist 均值** | **OOD 均值** | **总均值 (Full)** |
|---|---:|---:|---:|---:|---:|---:|---:|
| Diffusion Policy | 63.3 | 23.5 | 32.8 | 14.6 | 39.2 | 24.1 | 33.6 |
| OpenVLA-OFT+ | 68.3 | **99.5** | 21.6 | 58.5 | 67.1 | 51.7 | 62.0 |
| $\pi_0$ | 85.0 | 98.5 | 71.2 | 56.9 | 81.3 | 71.7 | 77.9 |
| $\pi_{0.5}$ | 98.3 | **99.5** | **95.2** | 61.5 | 87.8 | **92.5** | 88.6 |
| **Cosmos Policy (Ours)** | **100.0** | **99.5** | 89.6 | **85.4** | **96.3** | 89.3 | **93.6** |

*细粒度对比*：Cosmos Policy 在高精密与强多模态任务（尤其是拉链袋装糖 85.4 vs $\pi_{0.5}$ 61.5，OpenVLA-OFT+ L1 回归在两颗糖之间取平均导致仅 21.6）上优势巨大；但论文同样如实指出，在纯 OOD 泛化子集上，经历海量具身预训练的 $\pi_{0.5}$ 略高（92.5 vs 89.3）。

### 5.2 Best-of-N 模型规划与逐项消融（Paper Fig. 7 & Tables 4–5）

1. **Best-of-N 规划增益（Paper Fig. 7，ALOHA 高难初态两任务）**：使用 648 条 Rollout 精调的 Planning Model 做 $V(s')$ 模型规划，平均得分在基础 Cosmos Policy 之上再提升 **+12.5 分**，并显著优于无模型 $Q(s, a)$ 搜索（证明显式预测未来视觉状态 $s'$ 比直接学 $Q(s, a)$ 样本效率更高、更不易过拟合）。
2. **RoboCasa 联合目标逐层剥离消融（Paper Table 5，3600 trials）**：
   - 完整 Cosmos Policy（5 步）：**67.1%**
   - 去除 Value 训练样本（改 50% Policy + 50% WM）：66.6%（-0.5 pp）
   - 去除 WM + Value 样本（100% Policy 样本，保留辅助目标）：64.0%（-3.1 pp）
   - 再去除 Policy 的 Value 辅助目标，仅预测 $\pi(a, s' \mid s)$：62.5%（-4.6 pp）
   - **再去除未来状态辅助目标，退化为纯动作策略 $\pi(a \mid s)$**：**44.4%（暴跌 -22.7 pp！）**
   - *单步加速发现*：完整模型仅用 **1 步去噪**在 RoboCasa 仍达 **66.4%**，单 H100 延迟从 **0.61 s** 骤降至 **0.16 s**（近 **4× 提速**，仅掉 0.7 pp）！
3. **LIBERO 预训练与辅助目标消融（Paper Table 4）**：去除辅助目标降 **-1.5 pp**（98.5% $\to$ 97.0%）；去掉 Cosmos-Predict2 预训练权重从头训练降 **-3.9 pp**（94.6%），且在真机 ALOHA Fold Shirt 上从头训练暴跌 **-18.7 分**并出现可能损伤硬件的剧烈抖动。

---

## 6. 同类 WAM 横向对比

| 模型 | 底座与架构改造度 | 动作/价值编码方式 | 是否内置价值函数与规划 | 推理延迟（单块） | 训练数据需求 | 核心代表指标 |
|---|---|---|---|---|---|---|
| **Cosmos Policy** (NVlabs, 2026-01) | Cosmos-Predict2-2B，**零架构改动** | 隐帧平铺覆写（无需新头） | **是（Policy+WM+Value 三合一，Best-of-N）** | 160 ms (1步) / 610–950 ms (5–10步)；Best-of-N 4.9 s (8×H100) | 单阶段直接任务微调（50 demos 可打 RoboCasa） | LIBERO **98.5%**、RoboCasa **67.1%**、ALOHA **93.6** |
| **DreamZero** (NVIDIA, 2026-02) | Wan2.1-14B，加轻量状态/动作头 | 独立 MLP 编解码 + 局部寄存器 token | 否 | 150 ms (GB200 Flash) / 0.6–3 s (H100) | 500 h 非重复异构数据 | 零样本未见动词泛化 2×+ 超越 VLA |
| **LingBot-VA** (Robbyant, 2026-01) | Wan2.2-5B，加动作投影/MoT | 交错时空序列 + 30D 统一接口 | 否 | 异步 2× 隐藏延迟 | 16K h 跨本体视动预训练 | RoboTwin Easy 92.9% / LIBERO 98.5% |
| **Fast-WAM** (Tsinghua, 2026-03) | Wan2.2-5B + 1B ActionDiT (MoT) | 独立 ActionDiT 专家 | 否 | **190 ms**（RTX 5090D） | 无需具身预训练 | RoboTwin 91.8% / LIBERO 97.6% |
| **UWM** (UW/TRI, 2025-04) | 自建统一 DiT（从头训练） | 独立双扩散时间步 $(t_v, t_a)$ | 否（支持 Policy/FD/IDM/Video 切换） | 轻量高频 | 支持混训无动作人类视频 | RoboCasa 60.8%（1000 demos） |
| **GR00T 2 / Turbo** (NVIDIA, 2026-11) | Cosmos-Predict2.5-2B + 每本体动作头 | 联合流匹配 + 16× VAE Turbo | 外接 Reasoner / RL 精调 | **124 ms**（板载 Jetson Thor） | 402k h 人类视频 + 23.5k h 遥操 | 50 未见任务 5-shot 微调 30 min 达 95% |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 核心局限性
1. **规划模式延迟过高**：尽管单步直出已可压到 160 ms，但真机 ALOHA 的 Best-of-N（$N=8$，3×5 集成）即使动用 **8 张 H100 并行** 仍需 **4.9 秒/块**，难以胜任高动态交互或足式运动控制，且仅支持单层搜索树（1-step lookahead）。
2. **纯马尔可夫无长程历史**：序列仅编码单时刻 $s_t$ 到单未来时刻 $s_{t+K}$，不包含观测历史窗口与跨块 KV-Cache，难以解决强非马尔可夫计数或长程遮挡记忆问题。
3. **重度微调算力消耗与空间浪费**：每个下游基准仍需 8–64 张 H100 训练 48 小时（全量微调 2B DiT）；同时用整张 $16 \times 28 \times 28$ 隐帧去重复存储 1 个标量 Value 或几十维动作，在 token 计算效率上存在固有冗余。
4. **规划精调高度依赖在线 Rollout 覆盖率**：若没有包含失败案例的策略 Rollout（论文收集了 648 条），仅靠成功示教训练出的世界模型与价值函数无法识别真实失败模式。

### 7.2 工程实践启示
- **“零架构魔改”是最强的快速验证基线**：当你想把最新一代视频基础模型（如 Cosmos 2.5/3、Wan 2.2）迁移到具身控制时，隐帧注入方案无需调教新初始化的跨模态注意力或动作头，能最大程度保住原模型的预训练物理先验。
- **未来状态辅助监督是防崩溃核心**：RoboCasa 消融显示，即使部署时不规划，去掉训练期未来状态预测目标也会让成功率从 62.5% 暴跌至 44.4%（与 Fast-WAM 结论跨架构高度呼应！）。
- **单步去噪 + $\sigma_{\min}=4$ 截断是立竿见影的提速技巧**：对于高精度连续动作扩散，并非越接近 $\sigma=0$ 越准，在验证集上网格搜索推理 $\sigma_{\min}$ 往往能同时提速与提精度。

### 7.3 参考文献
1. Kim, M. J., Gao, Y., Lin, T.-Y., Lin, Y.-C., Ge, Y., Liu, M.-Y., Finn, C., & Gu, J. (2026). *Cosmos Policy: Fine-Tuning Video Models for Visuomotor Control and Planning*. arXiv:2601.16163.
2. NVIDIA et al. (2025). *Cosmos World Foundation Model Platform for Physical AI* (Cosmos-Predict2). arXiv:2501.03575.
3. Karras, T., Aittala, M., Aila, T., & Laine, S. (2022). *Elucidating the Design Space of Diffusion-Based Generative Models* (EDM). NeurIPS 2022.
4. Nasiriany, S., et al. (2024). *RoboCasa: Large-Scale Simulation of Everyday Tasks for Generalist Robots*. RSS 2024.
5. Liu, B., et al. (2023). *LIBERO: Benchmarking Knowledge Transfer for Lifelong Robot Learning*. NeurIPS 2023.
6. Zhao, T. Z., et al. (2023). *Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware* (ALOHA). RSS 2023.
