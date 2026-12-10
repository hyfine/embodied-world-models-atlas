# LingBot-VLA（实用主义 2 万小时深度对齐 VLA）深度技术解析

> 本文基于技术报告 *LingBot-VLA: A Pragmatic VLA Foundation Model*（Robbyant / 蚂蚁具身团队, 2026-01）与本地克隆仓库 `open_repos/VLA/lingbot-vla/` 的真实源码撰写，深入剖析其 Qwen2.5-VL + MoT 流匹配架构、基于 LingBot-Depth 的深度感知空间对齐蒸馏、20,000 小时 9 构型双臂真机预训练数据体系、GM-100 大规模真机评测以及 FSDP2 + FlexAttention 高吞吐训练工程。

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *A Pragmatic VLA Foundation Model (LingBot-VLA)* |
| **arXiv / 发布** | arXiv:2601.18692（2026-01-26） |
| **核心机构** | Robbyant（蚂蚁灵波 / 具身智能团队：Wei Wu, Fan Lu, Yunnan Wang, Shuai Yang, Yujun Shen, Kecheng Zheng 等） |
| **开源仓库** | [`Robbyant/lingbot-vla`](https://github.com/Robbyant/lingbot-vla)（本地：`open_repos/VLA/lingbot-vla`，Apache 2.0 协议） |
| **GitHub Stars（2026-12）** | **1,912** |
| **参数规模** | **~4B**（`LingBot-VLA-4B` / `LingBot-VLA-4B-Depth`：Qwen2.5-VL-3B 理解专家 + ~1B 流匹配动作专家 MoT） |
| **预训练数据** | **~20,000 小时真机双臂数据**，覆盖 **9 种主流双臂/双足人形平台**，配合 Qwen3-VL-235B-A22B 原子动作级自动标注与人工精修 |
| **核心定位** | **聚焦真实世界泛化、数据效率与集群训练吞吐的“实用主义”国产强开源 VLA 基座** |
| **核心贡献** | 1) **Qwen2.5-VL + MoT 共享自注意力流匹配**：兼顾强视觉语义与 50 步高频连续动作输出；2) **深度感知空间蒸馏（LingBot-Depth）**：训练期通过可学习 Depth Queries 对齐几何深度表征，推理期**零额外深度传感器开销**，RoboTwin 随机场景暴涨 **+9.92%**；3) **2 万小时真机 Scaling Law + GM-100（22,500 次真机测试）**：跨 4 大商业平台全面领先 $\pi_{0.5}$、GR00T N1.6 与 WALL-OSS；4) **极致高吞吐训练框架**：FSDP2 分组切分 + FlexAttention + `torch.compile`，8 卡达 **261 samples/s**（快于主流仓库 **1.5–2.8×**），256 卡近线性扩至 **7,356 samples/s** |

---

## 1. 问题动机与范式定位

尽管 $\pi_0$/$\pi_{0.5}$ 与 GR00T N1 已初步验证 VLA 范式，但面向工业与商业落地仍存在三大“不实用”痛点：
1. **缺乏大规模真实世界数据 Scaling 的系统实证与统一基准**：许多 VLA 在仿真（如 LIBERO）刷出高分，但在真实双臂平台上仅测寥寥数个任务，且缺乏跨商业本体的严格 A/B 同机对比；同时真机预训练数据量从 3,000 小时扩到 20,000 小时究竟遵循怎样的缩放规律尚无公开验证。
2. **2D VLM 缺乏显式 3D 几何与深度感知**：传统基于纯 RGB 图文预训练的 VLM 在抓取遮挡物体、精准对齐插孔与深度定位时容易出现空间误判；但若在推理时强依赖 RGB-D 传感器或外挂深度估计网络，又会带来硬件噪声与推理延迟。
3. **现有 VLA 开源代码库训练吞吐低下**：多模态分块稀疏注意力、异构模块通信冗余使许多 VLA 仓库在 8–256 卡集群上的吞吐远低于理论线性扩展极限，大幅拉高预训练与后训练成本。

LingBot-VLA 以**“实用主义（Pragmatic）”**为核心信条，从 **2 万小时 9 构型真机数据**、**训练期深度知识蒸馏（推理免深度图）** 与 **FSDP2/FlexAttention 底层算子加速** 三条主线同时发力，打造出可直接用于双臂真机后训练的高性价比国产开源基座。

---

## 2. 整体架构拆解

### 2.1 模型总览与 9 构型双臂真机预训练集群

![LingBot-VLA 整体框架与真机技能概览](../figures/lingbot_vla/fig1_p2.png)
*原图来源：LingBot-VLA Paper Fig. 1, PDF 第 2 页（Qwen2.5-VL 理解专家 + Action Expert 双通路 MoT、可学习 Depth Query 空间蒸馏、原子动作级标注与复杂双臂真机任务）*

![LingBot-VLA 2 万小时 9 种双臂机器人预训练平台](../figures/lingbot_vla/fig2_p3.png)
*原图来源：LingBot-VLA Paper Fig. 2, PDF 第 3 页（覆盖 Agibot G1、AgileX、Qinglong、Galaxea R1 Lite/Pro、ARX Lift2、Bimanual Franka、Realman RS-2、Leju KUAVO 4 Pro 共 9 种双臂与双足平台）*

### 2.2 核心模块拆解

1. **Mixture-of-Transformers (MoT) 双专家主干（`QwenvlWithExpertModel`）**：
   - **理解专家（Understanding Expert）**：初始化自 **`Qwen2.5-VL-3B-Instruct`**（含原生动态分辨率 3D Conv PatchEmbed + `Qwen2_5_VLPatchMerger` + 36 层 Qwen2 解码器，隐藏维 2048），负责编码三路双臂相机图像 $[I_t^1, I_t^2, I_t^3]$（头/顶视角 + 左腕 + 右腕）、任务指令 $T_t$ 以及用于深度对齐的可学习查询 Token $[Q_t^1, Q_t^2, Q_t^3]$。
   - **动作专家（Action Expert）**：同层数的轻量级 Qwen2 风格专家（隐藏维 1024，支持独立 `enable_fp32: true` 保证连续流匹配数值精度），处理统一 75 维动作空间（`max_action_dim = 75, max_state_dim = 75`）下的本体状态 $s_t$ 与长度为 $T=50$ 的带噪动作块 $A_{t,s}$。
   - **三段式分块因果共享自注意力**：沿用 $\pi_0$ 的 3-Block 掩码机制——Block 1 $[I_t^1, I_t^2, I_t^3, T_t]$ 内部双向；Block 2 $[s_t]$ 可见 Block 1；Block 3 $[a_t, \dots, a_{t+49}]$ 内部双向且可见前两块。所有层共享自注意力、分离 FFN 与投影权重，在推理时对 Prefix 仅算一次并缓存 `past_key_values`。
2. **深度感知空间对齐（Depth-Aware Spatial Distillation）**：
   - 仅在**训练阶段**引入冻结的 3D 几何教师模型：**MoGe-2 (`moge2-vitb-normal`) + LingBot-Depth (`model_mdm_pre.pt`, Masked Depth Modeling `MoRGBD`)**，为三路 RGB 图像提取密集空间几何 Token $[D_t^1, D_t^2, D_t^3]$（每视图 256 个 Token，维度 1024）。
   - 在 VLM 输入中为每路图像附加可学习 `Depth Queries` $[Q_t^1, Q_t^2, Q_t^3]$（通过 `make_att_2d_masks_with_query` 构造专用掩码），将其经 VLM 编码后的输出送入交叉注意力重采样头 `DepthHead`（`Resampler`：`num_layers=1, num_heads=4, dim_head=32, num_queries=256, dim_out=1024`），在特征空间直接对齐教师深度 Token，从而将 3D 几何感知隐式内化进 VLM 权重，**真机推理时无需加载教师模型、也无需深度相机输入**。
3. **高吞吐训练引擎（FSDP2 + Module Sharding + FlexAttention）**：
   - 借鉴 VeOmni 思路，基于 PyTorch **FSDP2** 为 Action Expert 单独划分 Sharding Group（`module_fsdp_enable: true`），混合精度采用 BF16 存储通信 + FP32 归约（及可选 Action Expert FP32）；
   - 将多模态分块稀疏掩码编译为 PyTorch 2.5+ **`FlexAttention`**（`torch.compile(flex_attention, mode="max-autotune-no-cudagraphs")`），大幅削减显存带宽与 Kernel 启动开销，并预留了 **Async Ulysses 序列并行**（`lingbotvla/distributed/sequence_parallel/async_ulysses.py`）。

### 2.3 LingBot-VLA 架构与深度蒸馏数据流图（Mermaid）

```mermaid
flowchart TB
    subgraph Inputs["三视角 RGB + 指令 + 75D 统一双臂空间"]
        IMG["三路图像 I1, I2, I3<br/>(头/顶视角 + 左腕 + 右腕)"]
        TXT["任务/原子子任务指令 T_t<br/>(Qwen3-VL-235B 标注)"]
        DQ["可学习 Depth Queries<br/>[Q1, Q2, Q3] (仅训练对齐)"]
        ST["本体状态 s_t (75D 统一)"]
        NOISE["带噪动作块 A_{t,s} (50 x 75)<br/>+ SinCos 时间步 s"]
    end

    subgraph MoT["LingBot-VLA-4B MoT 主干 (QwenvlWithExpertModel + FlexAttention)"]
        VLM["Understanding Expert<br/>Qwen2.5-VL-3B (2048d)"]
        ACT["Action Expert<br/>Qwen2 轻量专家 (1024d, 可选FP32)"]
        ATTN["逐层共享 Blockwise Causal Self-Attention<br/>[I, T, Q] -> [s_t] -> [A_{t,s}]<br/>(推理缓存 Prefix KV Cache)"]
        VLM <--> ATTN
        ACT <--> ATTN
    end

    subgraph Distill["训练期深度空间蒸馏 (推理完全移除, 零延迟)"]
        TEACHER["冻结教师: MoGe-2 + LingBot-Depth (MoRGBD)<br/>输出几何深度 Token D_t (256 x 1024)"]
        DHEAD["DepthHead (Cross-Attn Resampler)<br/>Proj(Q_t) -> 1024d"]
        DLOSS["L_distill (L1 + 可选对比损失)<br/>weight=0.004"]
        IMG --> TEACHER --> DLOSS
        DHEAD --> DLOSS
    end

    IMG --> VLM
    TXT --> VLM
    DQ --> VLM
    VLM -->|"outputs_embeds (Depth Query 隐状态)"| DHEAD
    ST --> ACT
    NOISE --> ACT
    ACT -->|"action_out_proj -> v_t (50x75)"| ODE["10步欧拉积分 (t: 1.0 -> 0.0)<br/>输出连续双臂动作块"]
```

---

## 3. 核心算法与数学公式

### 3.1 条件流匹配（Conditional Flow Matching）

沿用线性最优传输概率路径：
- **论文符号（$s \in [0,1],\; s=0 \to \text{noise},\; s=1 \to \text{data}$）**：
  $$\mathbf{A}_{t,s} = s\mathbf{A}_t + (1-s)\boldsymbol{\epsilon}, \qquad \mathcal{L}_{\text{FM}}(\theta) = \mathbb{E}_{s, \mathbf{A}_t, \boldsymbol{\epsilon}} \left\| v_\theta(\mathbf{A}_{t,s}, O_t, s) - (\mathbf{A}_t - \boldsymbol{\epsilon}) \right\|_2^2$$
- **源码实现（`modeling_lingbot_vla.py:FlowMatching.forward`）**：与 `openpi` 一致采用 $t=1 \to \text{noise},\; t=0 \to \text{data}$ 约定（`x_t = time * noise + (1 - time) * actions`, `u_t = noise - actions`），使用 `sample_beta` 采样时间步，并支持标准 MSE（`loss_type='fm'`）与 L1 流匹配（`loss_type='L1_fm'`）两种变体；推理通过 `sample_actions()` 缓存 Prefix KV 后，以 $\Delta t = -1/N$ 从 $t=1.0$ 欧拉积分至 $t=0$。

### 3.2 深度感知空间对齐蒸馏目标（Eq. 5 + 源码联合损失）

设三路视图的可学习深度查询在经过 VLM 编码后的输出为 $Q_t = [Q_t^1, Q_t^2, Q_t^3]$，冻结教师 **LingBot-Depth（MoRGBD）** 对对应三帧 RGB 提取的深度潜表征为 $D_t = [D_t^1, D_t^2, D_t^3]$。经由 `DepthHead` 交叉注意力重采样投影 $\text{Proj}(\cdot)$ 后，最小化 L1 蒸馏误差（论文 Eq. 5）：
$$\mathcal{L}_{\text{distill}} = \mathbb{E}_{Q_t}\left[ \left| \text{Proj}(Q_t) - D_t \right| \right]$$
在真实配置文件 `configs/vla/real_load20000h_depth.yaml` 中，总训练目标进一步结合了深度回归与对比对齐（`use_contrastive: True`, `contrastive_loss_weight: 0.3`, `depth_loss_weight: 0.004`）：
$$\mathcal{L}_{\text{total}} = \mathcal{L}_{\text{FM}} + \lambda_{\text{depth}} \big(\mathcal{L}_{\text{distill}} + \lambda_{\text{con}} \mathcal{L}_{\text{contrastive}}\big)$$

---

## 4. 源码深度剖析

### 4.1 本地仓库目录结构

```text
open_repos/VLA/lingbot-vla/
├── configs/
│   ├── vla/real_load20000h_depth.yaml          # 2万小时真机+深度蒸馏官方后训练配置 (FSDP2/75D/MoRGBD/depth_loss)
│   ├── vla/robotwin_load20000h_depth.yaml      # RoboTwin 2.0 后训练配置
│   └── robot_configs/robotwin.yaml             # 原始键位到统一特征空间映射表
├── lingbotvla/
│   ├── models/vla/
│   │   ├── pi0/
│   │   │   ├── modeling_lingbot_vla.py         # 核心: QwenvlWithExpertModel / LingbotVlaPolicy / FlowMatching / AdaRMSNorm
│   │   │   ├── qwenvl_in_vla.py                # 深度定制 Qwen2.5-VL (动态3D PatchEmbed + PatchMerger + FlashAttn)
│   │   │   ├── flex_attention.py               # torch.compile(flex_attention) 128对齐块稀疏注意力加速
│   │   │   └── modeling_pi0.py                 # 同仓内置 PaliGemma-pi0 对照实现 (用于吞吐公平基准)
│   │   └── vision_models/align_heads/
│   │       └── depth_head.py                   # DepthHead (Resampler) & TaskTokenDepthHead 深度对齐投影头
│   ├── distributed/
│   │   ├── fsdp/                               # FSDP2 混合分片策略与梯度裁剪
│   │   ├── vescale_parallelize.py              # VeScale/HSDP 分组切分支持
│   │   └── sequence_parallel/async_ulysses.py  # 异步 Ulysses 序列并行
│   ├── ops/
│   │   ├── fused_moe.py & group_gemm/          # Triton Group-GEMM / Fused MoE 底层算子
│   └── data/vla_data/                          # LeRobot v3.0 数据集兼容与特征变换
├── tasks/vla/train_lingbotvla.py               # 分布式训练入口 (DCP Checkpoint)
├── deploy/                                     # WebSocket 远程策略服务端与客户端 (msgpack_numpy)
└── scripts/open_loop_eval.py                   # 开环动作轨迹评测脚本
```

### 4.2 核心前向、训练与推理代码链路追踪

1. **双专家模型前向与深度查询掩码（`lingbotvla/models/vla/pi0/modeling_lingbot_vla.py`）**：
   - `FlowMatching.forward()`（1666–1742 行）：先分别调用 `embed_prefix()`（图像+指令+可选深度 Query）与 `embed_suffix()`（状态+带噪动作+正弦时间步），拼接为 `att_2d_masks = make_att_2d_masks(pad_masks, att_masks)`；若开启 `self.use_depth_align and self.align_type == "query"`，调用 `make_att_2d_masks_with_query()` 将 Depth Query 接入注意力图。
   - 调用 `self.qwenvl_with_expert.forward(inputs_embeds=[prefix_embs, suffix_embs], ..., ada_cond=time_embs if adanorm_time else None)` 完成 36 层 MoT 联合计算；
   - 若 `self.config.align_params != {}`，将理解专家输出 `outputs_embeds` 送入 `self.depth_emb_forward(outputs_embeds, depth_targets, img_masks)`，经 `DepthHead` 交叉注意力重采样器与离线/在线教师 `MoRGBD`（LingBot-Depth）对齐，乘以 `depth_loss_weight=0.004`；
   - 将 `suffix_out[:, -n_action_steps:]` 过 `action_out_proj` 得预测速度 `v_t`，计算 `F.mse_loss(u_t, v_t, reduction="none")` 并返回 `(losses, loss_depth, depth_preds)`。
2. **FlexAttention 块对齐加速细节（`lingbotvla/models/vla/pi0/flex_attention.py`）**：
   - 模块级预编译 `_flex_attention = torch.compile(flex_attention, mode="max-autotune-no-cudagraphs")`；
   - 考虑到部分 GPU 不支持 64 块大小，强制按 `block_size = 128` 对 `q_len` 与 `kv_len` 向上取整并 `F.pad` 补零对齐，同时将 2D 注意力掩码显式广播为 4D `(B, H, q_len_rounded, kv_len_rounded)`，通过 `precomputed_mask_factory` 构造 `mask_mod` 回调实现无冗余计算的稀疏注意力。
3. **推理链路与远程部署（`FlowMatching.sample_actions()` + `deploy/websocket_policy_server.py`）**：
   - 推理前仅运行一次 `qwenvl_with_expert.forward(inputs_embeds=[prefix_embs, None], fill_kv_cache=True)` 缓存三路图像+指令的 KV Cache；
   - 随后在 `while time >= -dt / 2:` 循环内通过 `predict_velocity()` 仅驱动 Action Expert 执行欧拉积分（$x_t \leftarrow x_t + \Delta t \cdot v_t$），默认配合 2026-04 更新的 `torch.compile` 推理加速与 `deploy/websocket_policy_server.py` 低延迟服务化。

---

## 5. 实验结果与关键消融

### 5.1 GM-100 大规模跨平台真机评测（Paper Table 1，25 台真机、4 商业平台、100 任务、22,500 次测试）

所有基线均从官方开源预训练权重出发，在严格一致的 130 条/任务数据与相同物理样机上同机配对测试（每任务-平台 15 trials，汇报完整成功率 SR 与阶段进度分 PS）：

| 商业机器人平台（100 任务） | WALL-OSS (SR / PS) | GR00T N1.6 (SR / PS) | $\pi_{0.5}$ (SR / PS) | **LingBot-VLA w/o Depth** | **LingBot-VLA w/ Depth** |
|---|---|---|---|---|---|
| **Agibot G1（轮式双臂）** | 2.99% / 8.75% | 5.23% / 12.63% | 7.77% / 21.98% | **12.82%** / 30.04% | 11.98% / **30.47%** |
| **AgileX（轮式双臂）** | 2.26% / 8.16% | 3.26% / 10.52% | 17.20% / 34.82% | 15.50% / 36.31% | **18.93% / 40.36%** |
| **Galaxea R1 Pro（轮式双臂）** | 6.89% / 14.13% | 14.29% / 24.83% | 14.10% / 26.14% | 18.89% / 34.71% | **20.98% / 35.40%** |
| **Leju KUAVO 4 Pro（双足人形）** | 3.26% / 11.75% | 6.45% / 18.66% | 12.91% / 26.35% | **17.59% / 36.22%** | 15.60% / 34.40% |
| **4 平台综合均值** | 3.85% / 10.70% | 7.31% / 16.66% | 13.00% / 27.32% | 16.20% / 34.32% | **16.87% / 35.16%** |

- **核心结论**：在极具挑战性的真实百任务评测（含拆鲁班锁、削柠檬皮、筛颗粒、倒试管等精细长程任务）中，LingBot-VLA w/ Depth 综合 SR 超越 $\pi_{0.5}$ **+3.87%**（相对提升 **+29.8%**）、PS 超越 **+7.84%**，且大幅领先 GR00T N1.6（+9.56% SR）与 WALL-OSS（+13.02% SR）。

### 5.2 RoboTwin 2.0 仿真 50 任务评测（Paper Table 2）

| 评测环境（50 任务联合多任务微调） | $\pi_{0.5}$ | LingBot-VLA w/o Depth | **LingBot-VLA w/ Depth** | 相对 $\pi_{0.5}$ 增益 |
|---|---:|---:|---:|---:|
| **Clean Scenes（50 demos/任务，共 2,500）** | 82.74% | 86.50% (+3.76%) | **88.56%** | **+5.82%** |
| **Randomized Scenes（背景/杂物/高度/光照强随机，共 25,000）** | 76.76% | 85.34% (+8.58%) | **86.68%** | **+9.92%** |

- 深度蒸馏在强视觉随机化场景下带来额外的 **+1.34%** 绝对提升（相对 $\pi_{0.5}$ 领先近 10 个百分点），印证几何深度先验能显著增强对桌面高度变化与杂乱背景的鲁棒性。

### 5.3 集群训练吞吐实测（Paper Fig. 4，LIBERO，Local BS=32）

| 标准化模型与框架 | 8 GPUs (samples/s) | 32 GPUs | 128 GPUs | **256 GPUs** | 相对提速 |
|---|---:|---:|---:|---:|---|
| **Qwen2.5-VL-3B-$\pi$**：StarVLA (ZeRO) | 90 | 349 | 1,307 | 2,644 | 1.0× |
| **Qwen2.5-VL-3B-$\pi$**：**LingBot-VLA (FSDP2+FlexAttn)** | **261** | **975** | **3,700** | **7,356** | **2.78×–2.90×** |
| **PaliGemma-3B-$\pi$**：OpenPI (DDP) | 129 | 425 | 1,079 | 1,249 | 1.0× |
| **PaliGemma-3B-$\pi$**：DexBotic (ZeRO) | 142 | 547 | 2,130 | 4,166 | 1.1×–3.3× |
| **PaliGemma-3B-$\pi$**：**LingBot-VLA (FSDP2+FlexAttn)** | **229** | **856** | **3,315** | **6,411** | **1.78× (8卡) / 5.13× (256卡 vs OpenPI)** |

### 5.4 数据 Scaling Law 与后训练样本效率（Figs. 5 & 6）

- **20,000 小时 Scaling Law（Fig. 5）**：在 25 个代表性真机任务上，随着预训练真机数据从 **3,000h → 20,000h** 递增，Agibot G1、AgileX 与 Galaxea R1 Pro 三个独立平台的成功率与进度分均呈现一致、无饱和迹象的单调攀升。
- **后训练样本效率（Fig. 6）**：在 Agibot G1 8 项任务上，LingBot-VLA 仅需 **80 条演示/任务** 即在 SR 和 PS 上全面超越使用全量 **130 条演示/任务** 的 $\pi_{0.5}$（节省近 40% 真机采集成本）。

---

## 6. 同类 VLA 横向对比表

| 维度 | **LingBot-VLA (4B)** | **$\pi_{0.5}$ (3.3B)** | **Isaac GR00T N1.7 (3B)** | **OpenVLA-OFT+ (7.5B)** | **RDT-1B (1.2B)** | **SmolVLA (450M)** |
|---|---|---|---|---|---|---|
| **VLM 主干** | **Qwen2.5-VL-3B** | PaliGemma 3B | Cosmos-Reason2-2B (Qwen3-VL) | Prismatic 7B | 冻结 SigLIP + T5-XXL | 截半 SmolVLM2 |
| **动作专家与生成** | MoT (~1B) + 10 步 Flow | MoT (311M adaRMS) + 10 步 Flow | 16 层 AlternateVLDiT + 4 步 Flow | 双向并行 + L1 MLP | 1.2B DiT + 5 步 DPM++ | 100M 交错专家 + 10 步 Flow |
| **3D 空间/深度先验** | **训练期 LingBot-Depth 蒸馏（推理零开销）** | 纯 2D RGB + Web 检测框 | 纯 2D RGB + 人类手部视频 | 纯 2D RGB (DINOv2 隐式空间) | 纯 2D RGB (2 帧历史) | 纯 2D RGB |
| **预训练真机规模** | **20,000h（9 种双臂/双足真机）** | 10,000h+（多构型+家庭） | 3.3k h 真机 + 20k h EgoScale 人类 | 970k 轨迹 (OXE 单臂) | 1M+ 轨迹 (46 开源集) | 22.9k 社区轨迹 |
| **256 卡训练吞吐** | **7,356 samples/s（FSDP2+FlexAttn）** | ~1,249 samples/s (OpenPI DDP) | 单卡 H100 192.6 samples/s | FSDP / LoRA | DeepSpeed ZeRO-2 | Accelerate |
| **GM-100 真机均值** | **16.87% SR / 35.16% PS** | 13.00% SR / 27.32% PS | 7.31% SR / 16.66% PS (N1.6) | — | — | — |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **GM-100 绝对成功率仍处早期阶段**：尽管 LingBot-VLA 在 GM-100 百任务真机基准上显著领跑所有开源对手，但 4 平台平均完整成功率仍仅 **16.87%**（进度分 35.16%），暴露出当前所有 VLA 在高难度、长程、多步骤工业/家庭真实操作上距离可靠商用仍有巨大空间。
2. **数据侧偏重静态桌面双臂、缺单臂与全向移动**：论文 Section 6 明确指出 20k 小时预训练聚焦双臂桌面操作（底盘与腰部固定），尚未覆盖移动底盘全身协同（Mobile Manipulation）与灵巧手操作；此外，深度蒸馏在双足 KUAVO 与 Agibot G1 的绝对 SR 上略低于无深度版（仅 PS 略高或接近），说明蒸馏权重 `depth_loss_weight` 仍具本体敏感性。
3. **重度依赖较新的软件栈与大体积教师权重**：代码要求 PyTorch 2.8 + CUDA 12.8 + LeRobot v3.0，训练深度版需额外下载 `Qwen2.5-VL-3B-Instruct`、`MoGe-2-vitb-normal` 与 `LingBot-Depth` 三套权重。

### 7.2 实践启示
- **“训练期几何蒸馏、推理期纯 RGB”是注入 3D 先验的最优工程折中**：既避免了真机深度相机反光/透明物体黑洞和额外推理延迟，又能让 2D VLM 获得强大的桌高变化与杂乱场景空间感知力。
- **VLA 训练框架的系统工程红利高达 2–5×**：结合 FSDP2 模块级分片（避免小 Action Expert 过度通信）+ 128 块对齐的 `torch.compile(flex_attention)`，能让同一套 3B–4B VLA 在 256 卡上跑出超过传统代码库 2.8×–5× 的有效样本吞吐，直接决定团队的实验迭代速度。
- **国产强开源 VLM（Qwen2.5-VL）已是 PaliGemma 的极佳替代底座**：不仅拥有更强的动态分辨率视觉编码与中英文指令理解能力，还能通过 MoT 无缝复用 $\pi_0$ 风格的流匹配动作头。

### 7.3 完整参考文献
1. Wu, W., Lu, F., Wang, Y., Yang, S., Liu, S., Wang, F., Zhu, Q., Sun, H., Wang, Y., Ma, S., Ren, Y., Zhang, K., Yu, H., Zhao, J., Zhou, S., Qiu, Z., Xiong, H., Wang, Z., Wang, Z., Cheng, R., Li, Y.-L., Huang, Y., Zhu, X., Shen, Y., & Zheng, K. (2026). *LingBot-VLA: A Pragmatic VLA Foundation Model*. arXiv:2601.18692.
2. Tan, B., Sun, C., Qin, X., Adai, H., Fu, Z., Zhou, T., Zhang, H., Xu, Y., Zhu, X., Shen, Y., & Xue, N. (2026). *LingBot-Depth: Masked Depth Modeling for Spatial Perception*. Robbyant Technical Report.
3. Bai, S., Chen, K., Liu, X., Wang, J., Ge, W., Song, S., Dang, K., Wang, P., Wang, S., Tang, J., et al. (2025). *Qwen2.5-VL Technical Report*. arXiv:2502.13923.
4. Black, K., et al. (2025). *$\pi_{0.5}$: a Vision-Language-Action Model with Open-World Generalization*. CoRL 2025 (arXiv:2504.16054).
5. Ma, Q., Zheng, Y., Shi, Z., et al. (2025). *VeOmni: Scaling Any Modality Model Training with Model-Centric Distributed Recipe Zoo*. arXiv:2508.02317.
6. Chen, T., et al. (2025). *RoboTwin 2.0: A Scalable Data Generator and Benchmark with Strong Domain Randomization for Robust Bimanual Manipulation*. arXiv:2506.18088.
