# V-JEPA 2（含 V-JEPA 2-AC & 2.1）深度解析：百万小时非生成式表征世界模型与真机零样本规划

---

## 0. 核心信息卡片

| 字段 | 详情 |
|---|---|
| **论文标题** | *V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning* |
| **发表与时间** | Meta FAIR 技术报告（arXiv:2506.09985，2025-06-11）；**V-JEPA 2.1** 更新发布于 **2026-03-16** |
| **作者与机构** | Mahmoud Assran*, Adrien Bardes*, David Fan*, Quentin Garrido*, ..., Yann LeCun*, Michael Rabbat*, Nicolas Ballas*（FAIR at Meta / Mila） |
| **开源仓库** | [`facebookresearch/vjepa2`](https://github.com/facebookresearch/vjepa2)（MIT License），**4,966 Stars / 604 Forks**（2026-12） |
| **本地路径** | 源码：`open_repos/WM/vjepa2/`；论文：`papers/WM-2/250611_V-JEPA 2_...pdf` |
| **范式定位** | **非生成式自监督表征世界模型（JEPA 路线）**：大规模无动作互联网视频掩码特征预测 + 冻结编码器上轻量动作条件预测器 + 目标图像 CEM-MPC 规划 |
| **核心贡献** | ① 在 **VideoMix22M（>100 万小时视频 + 100 万图像）** 上将 V-JEPA 扩展至 **1B 参数 ViT-g**，创运动理解（SSv2 **77.3%**）、人类动作预测（EK100 **39.7% R@5**）与 8B Video QA（PerceptionTest **84.0**、TempCompass **76.9**）SOTA；② 冻结编码器仅用 **<62 小时无标注 DROID** 机器人视频后训练 **300M 块因果动作条件预测器（V-JEPA 2-AC）**，在两座未见实验室的 Franka 机械臂上用单目 RGB 实现**零样本抓取与 Pick-and-Place**，且规划速度比视频生成模型 Cosmos 快 **15×**；③ **V-JEPA 2.1** 引入 **Dense Predictive Loss（全 Token 预测）** 与 **Deep Self-Supervision（多层中间特征监督）**，大幅提升稠密时空特征一致性 |

---

## 1. 问题动机与范式定位

### 1.1 生成式视频世界模型的规划困局
如何利用海量无动作标签的互联网视频赋予机器人“物理直觉”？当前主流生成式路线（如 Cosmos、UniSim、Genie）在像素或潜扩散空间生成未来视频帧，但在真实机器人在线控制中面临两大结构性瓶颈：
1. **把算力浪费在不可预测的像素细节上**：像素级预测必须建模光照波动、杂乱背景纹理等与物理交互无关的高频噪声；
2. **MPC 规划延迟极高**：论文实测（Table 3），用基于潜扩散的 Cosmos 在单张 RTX 4090 上执行 80 样本 × 10 轮 CEM 规划，**规划单步动作竟耗时 4 分钟**（完成一次 Pick-and-Place 超过 1 小时），且因多步误差与样本数不足导致真机抓取成功率极低。

### 1.2 V-JEPA 2 的解法：在抽象表征空间“先看懂世界，再轻量接地动作”
秉承 Yann LeCun 的 **JEPA（Joint-Embedding Predictive Architecture）** 理念，V-JEPA 2 采用清晰的两阶段分工：
- **阶段一（Action-Free 互联网观察预训练）**：不预测像素、不用语言标签，直接在表征空间做**时空多块掩码特征预测（Mask Denoising in Representation Space）**，借 1M+ 小时视频学习通用物体恒常性、运动规律与直观物理；
- **阶段二（Action-Conditioned 轻量机器人后训练，V-JEPA 2-AC）**：**完全冻结** 1B 视觉编码器，仅在 <62 小时无奖励的 DROID 机械臂轨迹上训练一个 300M 参数的块因果动作条件预测器；
- **部署期（Reward-Free 零样本目标图 MPC）**：无需采集新实验室数据、无需相机标定、无需微调策略，给定目标图像 $x_g$ 即可用 CEM 在表征空间最小化预测特征与目标特征的 L1 距离，直接输出末端执行器 7-DoF 增量控制动作。

---

## 2. 整体架构拆解

![V-JEPA 2 全景框架](../figures/vjepa2/fig1_p2.png)
*原图来源：Paper Fig. 1, PDF 第 2 页（V-JEPA 2 从 1M 小时视频预训练出发，分支赋能视频理解/动作预测、对齐 LLM 的 Video QA，以及 62h 机器人后训练的 V-JEPA 2-AC 零样本机械臂操作规划）*

![V-JEPA 2 与 V-JEPA 2-AC 两阶段训练机制](../figures/vjepa2/fig2_p4.png)
*原图来源：Paper Fig. 2, PDF 第 4 页（左：基于 EMA 目标编码器与停止梯度的掩码表征预测预训练；右：冻结视觉编码器，输入历史帧特征 + 机器人动作/末端位姿的块因果动作条件预测器 V-JEPA 2-AC）*

### 2.1 四大核心扩展要素（预训练 V-JEPA 2，平均精度 84.2 → 88.2）
1. **数据扩展（VM2M → VM22M）**：聚合 SSv2 (168K)、Kinetics (733K)、HowTo100M (1.1M)、基于聚类检索清洗的 Curated YT-Temporal-1B (19M, 1.6M 小时) 与 ImageNet (1M 静态图，时间维复制为 16 帧)，共 2200 万样本；
2. **模型扩展（300M → 1B）**：ViT-L (300M) → ViT-H (600M) → **ViT-g (1B)**，输入切分为 $2\times 16\times 16$ ($T\times H\times W$) 时空 tubelets，使用 **3D-RoPE**（将特征维均分三段分别施加 $T, H, W$ 一维旋转位置编码）替代绝对位置编码，彻底稳定 1B 大模型训练；
3. **Warmup-Constant-Decay 调度**：由 90K 步延展至 252K 步，支持从恒定学习率阶段任意 checkpoint 分叉执行 cooldown；
4. **渐进式分辨率与时长训练**：先在 16 帧 $256\times 256$ 上跑完 252K 步，仅在最后 12K 步 cooldown 阶段提升至 **64 帧 / $384\times 384$**，相比全程高分辨率训练实现 **8.4× GPU-days 算力节省**。

### 2.2 V-JEPA 2-AC（300M 块因果动作条件预测器）
- 骨架：24 层、16 头、1024 隐藏维、GELU 的 Transformer；
- Token 交错排列：每个时间步 $t$ 包含 `[action_token (7维投影), state_token (7维末端位姿投影), (可选 extrinsics_token), H×W 个冻结编码器空间 patch tokens]`；
- **位置编码拆分**：空间 patch tokens 使用 3D-RoPE，而动作与状态 tokens **仅施加时间维 1D-RoPE**；
- **Block-Causal Attention Mask**：同一时间步内的所有 patch tokens 互相可见并可看到当前步的动作与位姿，同时可 attend 所有历史时间步，但严格屏蔽未来时间步。

```mermaid
flowchart TB
    subgraph S1["Stage 1: V-JEPA 2 自监督预训练 (1M+ 小时视频, 1B ViT-g)"]
        Vid["输入视频 (Tubelet 2×16×16, 3D-RoPE)"]
        Vid -->|多块随机掩码| Enc["Online Encoder E_θ"]
        Vid -->|完整无掩码| EMA["EMA Target Encoder E_θ̄ (stop-grad)"]
        Enc -->|拼接 Mask Tokens| Pred["ViT-Small Predictor"]
        Pred -->|L1 特征回归| Loss1["V-JEPA 2: 仅掩码 Token 损失<br/>V-JEPA 2.1: Dense All-Token + 4层 Deep SSL"]
        EMA --> Loss1
    end

    subgraph S2["Stage 2: V-JEPA 2-AC 后训练 (<62h DROID, 冻结编码器)"]
        FEnc["冻结 V-JEPA 2 ViT-g 编码器"]
        Clips["DROID 轨迹视频帧 x_{0:T}"] --> FEnc --> Z["帧特征图 z_t (H×W×D, LayerNorm)"]
        Act["7-DoF 末端增量动作 a_t<br/>+ 7-DoF 当前位姿 s_t"] --> ACPred["300M Block-Causal Predictor P_φ<br/>(24层, 1024维, 3D-RoPE + 块因果掩码)"]
        Z --> ACPred
        ACPred --> Loss2["Teacher-Forcing L1 (jloss)<br/>+ 多步自回归 Rollout L1 (sloss)"]
    end

    subgraph S3["Stage 3: 真机零样本目标图 CEM-MPC"]
        Obs["单目 RGB 当前帧 x_k & 位姿 s_k"] --> FEnc2["冻结编码器 → z_k"]
        Goal["目标图像 x_g (或 2~3 张子目标图)"] --> FEnc3["冻结编码器 → z_g"]
        FEnc2 & FEnc3 --> CEM["CEM 轨迹优化 (400~800 样本 × 10 轮)<br/>min ||ẑ_{k+T} - z_g||_1 (动作限幅 L1-ball ≤ 0.075)"]
        CEM -->|执行首步动作 + Receding Horizon| Robot["Franka Panda + RobotiQ 夹爪"]
    end

    S1 --> S2 --> S3
```

---

## 3. 核心算法与数学公式

### 3.1 Stage 1：V-JEPA 2 掩码特征预测与 V-JEPA 2.1 稠密升级
- **V-JEPA 2 预训练目标**：对视频 $y$ 施加多块时空掩码得到可见视图 $x = \Delta_y(y)$，预测器 $P_\phi$ 结合掩码位置指示 $\Delta_y$ 回归 EMA 目标编码器 $E_{\bar{\theta}}(y)$ 在被掩码位置的特征（L1 损失，梯度阻断 $\bar{\theta}$）：
  $$\mathcal{L}_{\text{V-JEPA2}} = \Big\| P_\phi\big(E_\theta(x),\, \Delta_y\big) - \mathrm{sg}\big(\mathrm{LN}(E_{\bar{\theta}}(y))\big)_{\text{masked}} \Big\|_1$$
- **V-JEPA 2.1 关键升级（实证来自仓库 `app/vjepa_2_1/`）**：
  1. **Dense Predictive Loss（`predict_all=True`）**：预测器同时输出被掩码区域 `z_pred` 和可见上下文区域 `z_context`，对**所有时空 Token** 施加自监督损失，并对上下文 Token 按其到掩码区域的距离倒数加权 `1 / d_ij`：
     $$\mathcal{L}_{\text{2.1}} = \mathcal{L}_{\text{masked}}(z_{\text{pred}}, h) + \lambda(t)\cdot \mathcal{L}_{\text{context}}(z_{\text{context}}, h;\, w_{\text{dist}})$$
  2. **Deep Self-Supervision（`levels_predictor > 1`）**：从目标编码器提取 **4 个不同深度中间层**的表征，分别独立执行 LayerNorm 后拼接作为预测目标，迫使浅层与深层同时具备时空一致的稠密语义；
  3. **多模态独立 Tokenizer + Register Tokens + Loss Spike Guard**（若单步 loss 超出滑动均值 + $k\sigma$ 则跳过该步优化）。

### 3.2 Stage 2：V-JEPA 2-AC 双项训练目标（Teacher-Forcing + Auto-Regressive Rollout）
为克服自回归滚动规划时的误差累积，V-JEPA 2-AC 在编码器冻结（单帧复制为 2 帧匹配 tubelet=2 编码后经 `F.layer_norm` 归一化）的前提下，联合最小化单步教师强制损失与多步自回归展开损失（论文 Fig. 6 & `app/vjepa_droid/train.py`）：
$$
\mathcal{L}_{\text{AC}}(\phi) = \underbrace{\frac{1}{T}\sum_{t=1}^{T}\big\| P_\phi(z_{1:t}, a_{1:t}, s_{1:t})_t - z_{t+1} \big\|_1}_{\text{Teacher-Forcing Loss (jloss)}} \;+\; \underbrace{\frac{1}{K}\sum_{k=1}^{K}\big\| \hat{z}_{k+1}^{\text{AR}} - z_{k+1} \big\|_1}_{\text{Multi-Step Rollout Loss (sloss)}}
$$
其中自回归分支 $\hat{z}^{\text{AR}}$ 将预测器自身的输出逐步回填作为下一拍输入，显式训练预测器抗暴露偏差。

### 3.3 Stage 3：零样本目标图像能量最小化（CEM-MPC）
给定当前帧特征 $z_k$、当前 7-DoF 末端位姿 $s_k$（三维位置 + 欧拉角 + 夹爪闭合度）以及目标图像特征 $z_g = E_\theta(x_g)$，定义规划视野 $T$ 的表征能量函数并采用交叉熵方法（CEM）求解最优动作序列（论文 Fig. 7）：
$$
a_{k:k+T-1}^* = \arg\min_{a_{k:k+T-1}} \mathcal{E}(a) \doteq \big\| \hat{z}_{k+T}(z_k, s_k, a_{k:k+T-1}) - z_g \big\|_1
$$
- **动作约束**：每次采样的笛卡尔位移 $(\Delta x, \Delta y, \Delta z)$ 截断在半径 `maxnorm`（真机实验为 L1-Ball 0.075，$\approx 13\text{ cm}$；notebook 默认 0.05）内，防止分布外大步跳跃；旋转项在简易抓放规划中可置零，夹爪动作限幅至 $[-0.75, 0.75]$；
- **动量更新 + 滚动时域（Receding Horizon）**：每轮选出能量最低的 Top-$k$（如 `topk=10`）轨迹，以独立动量参数更新位置与夹爪的高斯均值/标准差；规划完成后**仅执行第一步动作**，接收新观测后重新规划。

---

## 4. 源码深度剖析

本地克隆仓库位于 `open_repos/WM/vjepa2/`，涵盖 V-JEPA 2 预训练、V-JEPA 2-AC (DROID) 后训练、V-JEPA 2.1 稠密预训练与真机/Notebook MPC 推理全链路：

```text
open_repos/WM/vjepa2/
├── src/
│   ├── models/
│   │   ├── vision_transformer.py     # V-JEPA 2 ViT-L/H/g 主干（3D-RoPE, Tubelet PatchEmbed）
│   │   ├── predictor.py              # 无动作预训练掩码预测器
│   │   ├── ac_predictor.py           # V-JEPA 2-AC 核心: VisionTransformerPredictorAC (300M)
│   │   ├── attentive_pooler.py       # 下游分类/预测用的 Attentive Probe
│   │   └── utils/modules.py          # ACBlock 与 build_action_block_causal_attention_mask
│   └── masks/multiseq_multiblock3d.py # 3D 时空多块掩码采样器
├── app/
│   ├── vjepa/train.py                # V-JEPA 2 Stage 1 百万小时视频预训练主循环
│   ├── vjepa_droid/
│   │   ├── train.py                  # V-JEPA 2-AC 后训练（冻结编码器 + jloss/sloss 双损失）
│   │   └── droid.py                  # DROID 轨迹加载器（动作/位姿/外参提取）
│   └── vjepa_2_1/
│       ├── train.py                  # V-JEPA 2.1 Dense Predictive Loss + 4 层 Deep SSL
│       └── models/                   # 支持 predict_all / n_registers / modality_embedding
└── notebooks/
    ├── vjepa2_demo.py                # 交互式演示脚本
    └── utils/
        ├── world_model_wrapper.py    # WorldModel 类: encode(), infer_next_action()
        └── mpc_utils.py              # cem(), compute_new_pose(), poses_to_diff(), l1()
```

### 关键代码链路精读
1. **300M 块因果动作条件预测器（`src/models/ac_predictor.py: VisionTransformerPredictorAC`）**：
   - `__init__` 定义 4 个独立线性投影：`predictor_embed`（视觉特征）、`action_encoder`（7 维动作）、`state_encoder`（7 维位姿）及可选 `extrinsics_encoder`（6 维外参）；调用 `build_action_block_causal_attention_mask(grid_depth, grid_height, grid_width, add_tokens=2 or 3)` 预构造块因果注意力掩码，并用 $1/\sqrt{2 \cdot \text{layer\_id}}$ 重标定残差投影权重（`_rescale_blocks`）。
   - `forward(x, actions, states, extrinsics)` 将每帧视觉特征重塑为 `[B, T, H*W, D]`，在空间维度头部拼接动作与位姿 token：`torch.cat([a, s, x], dim=2).flatten(1, 2)`，送入 24 层 `ACBlock`（携带 `T, H, W, action_tokens` 参数使 3D-RoPE 仅对视觉 patch 施加空间旋转、对动作/位姿只施加时间旋转）；最后剥离前缀控制 tokens，经 `predictor_norm` 与 `predictor_proj` 映射回编码器特征维度。
2. **DROID 双损失后训练（`app/vjepa_droid/train.py: train_step`）**：
   - **单帧对齐 Tubelet 技巧**：由于预训练编码器 `tubelet_size=2`，`forward_target(clips)` 将每一帧沿时间维复制 2 份 `.unsqueeze(2).repeat(1, 1, 2, 1, 1)` 再送入冻结的 `target_encoder`，并在输出特征上执行 `F.layer_norm(h, (h.size(-1),))`。
   - **Teacher-Forcing + Auto-Regressive 双支路**：先一步并行计算全序列教师强制预测 `z_tf = _step_predictor(_z, actions, states[:, :-1], extrinsics[:, :-1])`，再用 `for n in range(1, auto_steps)` 逐步将预测输出拼接回上下文计算 `z_ar`；总损失 `loss = jloss + sloss`（默认 `loss_exp=1` 即 L1 损失）。
3. **CEM-MPC 目标图规划与刚体位姿积分（`notebooks/utils/mpc_utils.py` & `world_model_wrapper.py`）**：
   - `WorldModel.infer_next_action()` 定义单步动力学闭包 `step_predictor(reps, actions, poses)`：预测下一帧表征 `next_rep` 并调用 `compute_new_pose(poses[:, -1:], actions[:, -1:])`——注意**未来末端位姿并非靠神经网络猜测，而是用 `scipy.spatial.transform.Rotation` 做精确的 SE(3) 刚体位姿与夹爪闭合度解析积分**，极大减少了多步滚动漂移！
   - `cem()` 维护独立的位移与夹爪动量（`momentum_mean=0.25, momentum_std=0.95` vs `gripper=0.15`），规划结束后用 `round_small_elements(mean[..., -1:], 0.25)` 过滤微小夹爪抖动，输出最终 7-DoF 控制动作。

---

## 5. 实验结果与关键消融

### 5.1 视觉理解、动作预测与 Video QA（Paper Table 4 & Section 1）
| 模型 | 参数量 | 6 项均值 (↑) | SSv2 (运动) | Diving-48 | Jester | K400 | COIN | IN1K | EK100 (R@5) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| DINOv2 (Image SSL) | 1.1B | 81.1 | 50.7 | 82.5 | 93.4 | 83.6 | 90.7 | 86.1 | — |
| SigLIP 2 (Image-Text) | 1.2B | 81.1 | 49.9 | 75.3 | 91.0 | 87.3 | 95.1 | 88.0 | — |
| InternVideo2-s2 | 1B | 87.0 | 69.7 | 86.4 | 97.0 | 89.4 | 93.8 | 85.8 | — |
| V-JEPA ViT-H (v1) | 600M | 85.2 | 74.3 | 87.9 | 97.7 | 84.5 | 87.1 | 80.0 | — |
| V-JEPA 2 ViT-L | 300M | 86.0 | 73.7 | 89.0 | 97.6 | 85.1 | 86.8 | 83.5 | — |
| V-JEPA 2 ViT-g (256px) | 1B | 87.5 | 75.3 | 90.1 | 97.7 | 86.6 | 90.7 | 84.6 | — |
| **V-JEPA 2 ViT-g (384px)** | **1B** | **88.2** | **77.3** | **90.2** | **97.8** | **87.3** | **91.1** | **85.1** | **39.7** (vs PlausiVL 27.6) |

- **对齐 8B LLM 的 Video QA**：在不经过语言监督预训练的视觉主干上对齐 8B LLM，达到 **PerceptionTest 84.0**、**TempCompass 76.9**、**MVP 44.5**、**TOMATO 40.3**、**TemporalBench 36.7**，均创同量级 SOTA。
- **扩展消融（Paper Fig. 3 & Fig. 4）**：VM2M→VM22M (+1.0)、YT1B 聚类检索清洗 (+1.4)、ViT-L→ViT-g (+1.5)、长训练 (+0.8)、高分辨率与 64 帧 cooldown (+0.7)，四步累积带来 **+4.0** 平均准确率提升。

### 5.2 真机零样本机械臂操作（两座未见实验室 Franka Panda + RobotiQ，Paper Table 2 & 3）
| 方法 | 部署环境 / 规划配置 | 单步规划耗时 (RTX 4090) | Reach | Grasp Cup / Box | Reach w/ Obj Cup / Box | Pick-&-Place Cup / Box |
|---|---|---:|---:|---:|---:|---:|
| **Octo (DROID FT)** | Lab 1 & 2 均值 (BC VLA) | 毫秒级 | 100% | 15% / 0% | 15% / 70% | 15% / 10% |
| **Cosmos (WM + CEM)** | Lab 2 (80 样本 × 10 轮, $H=1$) | **4 min** | 80% | 0% / 20% | — | 0% / 0% |
| **V-JEPA 2-AC (ours)** | Lab 1 & 2 均值 (800 样本 × 10 轮, $H=1$) | **16 sec (快 15×)** | **100%** | **65% / 25%** | **75% / 75%** | **80% / 65%** |

*注：Pick-and-Place 任务提供 2 张中间子目标图像 + 1 张最终目标图像（分别规划 4 / 10 / 4 步自动切换）。Energy Landscape 分析（Paper Fig. 9）表明，V-JEPA 2-AC 诱导的表征 L1 能量面在目标动作附近呈现**平滑且局部凸**的几何形态，极其利于无梯度 CEM 优化。*

---

## 6. 同类 WM 横向对比表

| 路线类别 | 代表模型 | 编码器训练方式 | 防坍塌机制 | 规划/决策方式 | 真机控制优势 | 核心局限 |
|---|---|---|---|---|---|---|
| **大规模非生成式 JEPA WM** | **V-JEPA 2 / 2-AC / 2.1** | 1M+ 小时视频自监督预训练 + **冻结编码器** | EMA 目标编码器 + Stop-Gradient | 目标图像 CEM-MPC（L1 表征距离） | 零样本跨实验室真机抓放；比视频 WM 规划快 15×；极强通用物理表征 | 16s/步仍偏慢；对未标定相机位姿敏感；依赖目标图且视野短 |
| **端到端像素 JEPA WM** | **LeWorldModel (LeWM)** | 15M 端到端从像素联合训练（无预训练） | **SIGReg** 各向同性高斯正则（无 EMA/SG） | 目标图像 CEM-MPC（<1 秒完成全规划） | 1 个超参、48× 规划提速、单卡数小时可训 | 仅 15M 规模，尚未在开放真机场景验证 |
| **预训练特征 JEPA WM** | **DINO-WM** | 冻结 DINOv2 静态图像特征 | 冻结预训练基础模型 | CEM-MPC | 零样本离线规划基线 | 静态图像预训练缺运动先验；Token 多导致规划慢（~47s） |
| **生成式物理基础视频 WM** | **NVIDIA Cosmos** | 2000 万小时视频扩散/AR 预训练 | 像素/VAE 潜空间重建与去噪 | 外接 CEM 规划（4 min/步）或转 Cosmos Policy | 高保真物理视频生成与合成数据管线 | 直接用于在线 MPC 过于缓慢，须蒸馏或转 WAM |
| **隐空间 MBRL** | **DreamerV3 / TD-MPC2** | 结合奖励/价值端到端训练 | 像素重建+KL / SimNorm+TD | 想象 Actor-Critic / MPPI + 终端 Q | 毫秒级高频闭环控制；擅长长期奖励最大化 | 依赖显式奖励信号，难吃百万小时无标视频 |
| **视频世界模型 + 离线 RL** | **Dreamer 4** | 离线视频 Shortcut Forcing 预训练 | 数据空间 x-pred 去噪 | 冻结 WM 内 PMPO 想象 RL | 可解 20K 步无子目标长程任务 | 闭源、训练算力极大、主要面向高算力视频域 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性（论文 Section 4.3 坦诚披露）
1. **单目相机位姿敏感性**：V-JEPA 2-AC 无显式相机外参标定，当机械臂底座不在画面中时，从单目 RGB 隐式推断笛卡尔动作坐标系是不适定问题，导致不同机位成功率波动（实测需手动挑选较好机位）；
2. **短视野规划与单步 16 秒延迟**：真机实验采用 $H=1$ 步（800 样本 × 10 轮）且仍需 16 秒/步（阻塞式控制）；随着展开视野拉长，自回归误差放大且搜索空间呈指数增长，因此 Pick-and-Place 必须人为拆分为 3 张子目标图像；
3. **目标形式受限于“目标图像”**：现实部署中用户更习惯用自然语言指定任务，当前架构尚需对齐语言条件或高层 VLM 规划器；
4. **表征边界**：对于极细粒度灵巧操作（如抓取扁平小盒 Grasp Box 仅 25%），冻结的 256px/384px patch 表征空间分辨率仍显粗糙（这也是 V-JEPA 2.1 引入 Dense Predictive Loss 的直接动因）。

### 7.2 实践启示
- **“海量无标视频预训练 + 极少量机器人数据动作接地（62h）”是一条已跑通的具身数据效率捷径**：无需百万级遥操作数据，冻结强时空表征编码器即可快速学出可规划的物理动力学；
- **解析运动学与神经世界模型混合（Hybrid Physics + Neural WM）**：`mpc_utils.py` 中用解析 SE(3) 旋转矩阵精准递推末端位姿 `compute_new_pose`，而把难以解析的“物体交互后果”交给神经预测器，是机器人世界模型工程落地的最佳实践；
- **V-JEPA 2.1 的 Dense + Deep Self-Supervision** 指明了非生成式编码器从“全局动作识别”走向“像素级稠密操作控制”的必经升级路径；未来将 V-JEPA 2-AC 与前馈策略（替代/暖启动 CEM）或梯度规划结合，有望把 16 秒/步压至实时级（10–30Hz）。

### 7.3 完整参考文献
1. Assran, M., Bardes, A., Fan, D., Garrido, Q., Howes, R., ..., LeCun, Y., Rabbat, M., & Ballas, N. (2025). *V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning*. arXiv:2506.09985. Code: `https://github.com/facebookresearch/vjepa2`.
2. Bardes, A., Garrido, Q., Ponce, J., Chen, X., Rabbat, M., LeCun, Y., Assran, M., & Ballas, N. (2024). *Revisiting Feature Prediction for Learning Visual Representations from Video* (V-JEPA). arXiv:2404.08471.
3. Assran, M., Duval, Q., Misra, I., Bojanowski, P., Vincent, P., Rabbat, M., LeCun, Y., & Ballas, N. (2023). *Self-Supervised Learning from Images with a Joint-Embedding Predictive Architecture* (I-JEPA). CVPR 2023.
4. LeCun, Y. (2022). *A Path Towards Autonomous Machine Intelligence*. OpenReview.
5. Khazatsky, A., Pertsch, K., Nair, S., et al. (2024). *DROID: A Large-Scale In-The-Wild Robot Manipulation Dataset*. RSS 2024.
6. Mur-Labadia, L., Muckley, M., Bar, A., ..., LeCun, Y., Ballas, N., & Bardes, A. (2026). *V-JEPA 2.1: Dense Predictive Self-Supervised Video Models*. Meta FAIR (`facebookresearch/vjepa2`).
