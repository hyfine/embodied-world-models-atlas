# NVIDIA Isaac GR00T N1（及 N1 → N1.7 演进）深度技术解析

> 本文基于原论文 *GR00T N1: An Open Foundation Model for Generalist Humanoid Robots*（NVIDIA, 2025-03）与本地克隆仓库 `open_repos/VLA/Isaac-GR00T/`（已演进至 **GR00T N1.7 GA**）的真实源码撰写，系统剖析其双系统（System 2 VLM + System 1 DiT Flow Matching）架构、跨本体专属路由投影、数据金字塔（真机+仿真+神经视频+人类视频）、Real-Time Chunking（RTC）以及从 N1 到 N1.7 的工程跃迁。

---

## 0. 核心信息卡片

| 维度 | GR00T N1（论文初版） | GR00T N1.7 GA（本地仓库当前主线） |
|---|---|---|
| **论文标题** | *GR00T N1: An Open Foundation Model for Generalist Humanoid Robots* | 延续 N1 技术路线并集成 Cosmos-Reason2 与 EgoScale 升级 |
| **arXiv / 发布** | arXiv:2503.14734（2025-03-28） | N1.5 → N1.6 → **N1.7 GA**（Apache 2.0 代码 + NVIDIA Open Model License 商业可用权重） |
| **核心机构** | NVIDIA GEAR / Research（Linxi "Jim" Fan, Yuke Zhu, Dieter Fox 等） | NVIDIA Isaac / GEAR Team |
| **开源仓库** | [`NVIDIA/Isaac-GR00T`](https://github.com/NVIDIA/Isaac-GR00T)（本地：`open_repos/VLA/Isaac-GR00T`） | 同左（`gr00t/model/gr00t_n1d7/` 主包，历史版位于 `n1d5`/`n1d6` 分支） |
| **GitHub Stars（2026-12）** | **8,455** | — |
| **参数规模** | **2.2B**（1.34B Eagle-2 VLM + ~0.86B DiT 动作头） | **~3B**（`nvidia/Cosmos-Reason2-2B` [Qwen3-VL] + 16 层 `AlternateVLDiT`） |
| **预训练数据** | **8,375.7 小时 / 592.9M 帧**数据金字塔（3,288.8h 真机 + 2,517h 人类视频 + 1,742.6h 仿真 + 827.3h 神经生成视频） | 进一步融入 **20,000 小时 EgoScale 人类视频** + 多构型双臂/半人形/人形数据 |
| **核心定位** | **首个面向通用人形机器人的开源双系统基础 VLA 模型** | **可商用、支持全流程 ONNX/TensorRT 边缘部署（Jetson Thor 28Hz）的通用跨本体 VLA** |
| **核心贡献** | 1) Kahneman 双系统端到端耦合（10Hz Eagle-2 System 2 + 120Hz DiT System 1）；2) 跨本体 `CategorySpecificMLP` 编码/解码器；3) 四层异构数据金字塔（Latent Actions + Cosmos/Wan 神经轨迹 10× 增广 + DexMimicGen 11h 生成 78 万条轨迹）；4) 4 步 Flow Matching 63.9ms 实时推理 | 1) 主干全面切换为 `Cosmos-Reason2-2B`（Qwen3-VL 原生宽高比）；2) 统一 **Relative EEF** 动作空间直接打通 20k 小时人类视频与机器人迁移；3) 动作维度扩至 132D、Horizon 扩至 40、内置 **RTC** 实时分块平滑与 `state_dropout_prob`；4) 支持 `UNITREE_G1_SONIC` 全身控制与 TensorRT 加速 |

---

## 1. 问题动机与范式定位

人形机器人（Humanoid Robots）拥有类似人类的双臂灵巧手与全身运动自由度，是通往通用物理智能最具潜力的硬件形态，但同时面临两大核心障碍：
1. **“数据孤岛”与真机遥操作成本墙**：不同机器人（单臂 Franka、双臂 GR-1、灵巧手、移动底座）的运动学结构、自由度与控制模式迥异，纯靠人工遥操作收集互联网规模的真机数据呈线性人力成本，难以独立撑起基础模型泛化。
2. **慢速高层语义推理与高频连续动作生成的矛盾**：一方面需要大规模预训练 VLM 理解开放世界场景、物体与长程语言指令（System 2），另一方面灵巧双臂操作要求 20–120Hz 的平滑连续高频动作输出（System 1）。

GR00T N1 给出的范式答案是**“模型双系统耦合 + 数据四层金字塔”**：
- 在**模型侧**，参考 Daniel Kahneman 的快慢双系统认知理论，将 VLM 语义主干（System 2）与 DiT 流匹配动作头（System 1）通过 Cross-Attention 与跨本体专属 MLP 紧耦合端到端联合训练——不同于 $\pi_0$ 的同构共享自注意力（MoT），GR00T 让 DiT 保持独立宽度、交替执行 Self-Attention 与面向 VLM 隐状态的 Cross-Attention，从而可灵活冻结或解冻 VLM 并仅用 **4 步欧拉积分**完成推理。
- 在**数据侧**，构建从海量无动作标签的人类第一视角视频（Latent Action 提取）、到视频生成模型合成的反事实神经轨迹（Neural Trajectories）与物理仿真（DexMimicGen）、再到金字塔尖高保真真机遥操作的协同训练体系；而在 **N1.7** 中，更是通过 **Relative EEF** 统一动作空间直接将 20,000 小时人类视频与机器人操控对齐。

---

## 2. 整体架构拆解

### 2.1 数据金字塔与双系统总览

![GR00T N1 训练数据金字塔](../figures/gr00t_n1/fig1_p2.png)
*原图来源：GR00T N1 Paper Fig. 1, PDF 第 2 页（自底向上：互联网与人类视频 → 物理仿真与神经生成合成数据 → 真机遥操作数据；数量递减、本体特异性递增）*

![GR00T N1 双系统模型总览](../figures/gr00t_n1/fig2_p3.png)
*原图来源：GR00T N1 Paper Fig. 2, PDF 第 3 页（System 2 VLM 编码多模态图文 Token，System 1 Diffusion Transformer 结合本体状态与噪点动作去噪输出连续电机控制）*

### 2.2 核心模块拆解（对比 N1 论文原版与 N1.7 现役源码）

1. **System 2：视觉-语言主干（VLM Backbone）**：
   - **N1 原版**：采用 **NVIDIA Eagle-2 VLM（1.34B）**，由 SigLIP-2 视觉编码器 + SmolLM2 LLM 构成；将 $224\times 224$ 图像经 Pixel Shuffle 压缩为每帧仅 **64 个视觉 Token**，在 L40 GPU 上可跑 ~10Hz，提取中间层特征 $\phi_t$ 供 System 1 条件交叉注意力使用。
   - **N1.7 升级版（`gr00t/model/modules/qwen3_backbone.py`）**：全面切换为 **`nvidia/Cosmos-Reason2-2B`（基于 Qwen3-VL 架构）**，支持**原生宽高比（Native Aspect Ratio）**无填充图像编码，提取第 12 层（`select_layer=12`）的 2048 维 VL 隐特征，随后可选经过 `vlln`（LayerNorm）与 `vl_self_attention` 精炼。
2. **跨本体专属投影层（Embodiment-Specific Encoders & Decoders）**：
   - 为了在同一套 DiT 主干中无缝兼容单臂、双臂、灵巧手、全身体（甚至人类视频与 SONIC 潜空间），GR00T 为每种本体分配唯一 `embodiment_id`（`max_num_embodiments=32`）。
   - `state_encoder`（`CategorySpecificMLP`）：将机器人本体状态 $q_t$（N1.7 扩至最大 132 维）按 `embodiment_id` 索引专属权重投影到 1536 维；训练期施加极高比例的 **`state_dropout_prob`（模型默认 0.8，微调 CLI 默认 0.2）** 防止策略过度依赖本体状态而忽略视觉反馈。
   - `action_encoder`（`MultiEmbodimentActionEncoder`）：按本体专属线性层 $W_1, W_2, W_3$ 将带噪动作块 $\mathbf{A}_t^\tau$ 与正弦时间步编码 $\phi(\tau)$ 拼接后经 Swish 融合为 1536 维 Token 序列，再叠加上位置编码 `position_embedding`。
   - `action_decoder`（`CategorySpecificMLP`）：按本体专属两层 ReLU MLP 将 DiT 末端 $H$ 个动作 Token（N1 为 $H=16$，N1.7 扩至 $H=40$）解码为目标速度场 $\mathbf{V}_\theta \in \mathbb{R}^{H \times D}$。
3. **System 1：交替跨模态流匹配扩散变换器（`AlternateVLDiT`）**：
   - 由 **16 层** `BasicTransformerBlock` 堆叠而成（`num_attention_heads=32`, `attention_head_dim=48`, 内部宽度 1536, `output_dim=1024`, `norm_type="ada_norm"` [AdaLayerNorm]）。
   - **交替注意力机制（`interleave_self_attention=True`, `attend_text_every_n_blocks=2`）**：在 `[state_tokens, action_tokens]` 内部执行 Self-Attention 以捕捉关节耦合与时序连贯性，同时交替通过 Cross-Attention 检索 System 2 输出的视觉-语言 Token $\phi_t$（`AlternateVLDiT` 按隔层节奏交替关注图像与文本 Token，提升指令遵循与计算效率）。

### 2.3 GR00T N1 → N1.7 演进对比表（源自真实代码库）

| 演进维度 | GR00T N1（2025-03 论文） | GR00T N1.6（`n1d6` 分支） | **GR00T N1.7 GA（当前 `main`）** |
|---|---|---|---|
| **VLM 主干 (System 2)** | Eagle-2 (1.34B: SigLIP-2 + SmolLM2) | `nvidia/Eagle-Block2A-2B-v2` | **`nvidia/Cosmos-Reason2-2B` (Qwen3-VL)** |
| **VLM 特征抽取层 (`select_layer`)** | 中间层 | 第 16 层（微调顶 4 层） | **第 12 层**（`tune_top_llm_layers=0`） |
| **状态/动作最大维度** | 32D | 29D | **132D**（兼容灵巧手/全身/双臂） |
| **动作分块长度 (`action_horizon`)** | $H=16$ | $H=16$ | **$H=40$** |
| **DiT 层数** | 16 层 | 32 层 | **16 层 `AlternateVLDiT`**（更高效推理） |
| **核心动作空间创新** | 关节/EEF + 人类视频 Latent Actions | 关节/EEF | **统一 Relative EEF** + 20k 小时 EgoScale 人类视频 |
| **推理增强与部署** | PyTorch BF16（L40: 63.9ms） | Server/Client | **内置 RTC 实时分块平滑 + ONNX/TensorRT（RTX PRO 6000 ~40Hz / Jetson Thor ~28Hz）** |

### 2.4 双系统与跨本体路由数据流图（Mermaid）

```mermaid
flowchart LR
    subgraph S2["System 2: VLM 推理主干 (N1: Eagle-2 / N1.7: Cosmos-Reason2-2B Qwen3-VL)"]
        IMG["多视角图像<br/>(N1: 224x224->64 tok<br/>N1.7: 原生宽高比)"] --> VLM["VLM Forward<br/>(select_layer=12)"]
        TXT["语言指令"] --> VLM
        VLM --> VLLN["vlln (LayerNorm)<br/>+ vl_self_attention"]
        VLLN --> PHI["VL 隐状态 phi_t<br/>(B, L_vl, 2048)"]
    end

    subgraph ESpec["Embodiment-Specific 路由 (embodiment_id in 0..31)"]
        ST["本体状态 q_t (最大132D)"] --> SENC["CategorySpecificMLP<br/>state_encoder + State Dropout"]
        NOISE["带噪动作 A_t^tau (H=40, D=132)<br/>+ 离散化时间步 t_discretized"] --> AENC["MultiEmbodimentActionEncoder<br/>W1/W2/W3(cat_ids) + SinCos"]
    end

    subgraph S1["System 1: AlternateVLDiT (16层, 32x48=1536d, AdaLayerNorm)"]
        CAT["序列拼接 [state_features, action_features + pos_emb]"]
        DIT["16 x Transformer Blocks<br/>交替 Self-Attn & VL Cross-Attn"]
        DEC["CategorySpecificMLP<br/>action_decoder(cat_ids)"]
        EULER["K=4 步前向欧拉积分<br/>+ 可选 RTC 指数斜坡重绘"]
    end

    SENC --> CAT
    AENC --> CAT
    CAT --> DIT
    PHI -->|Cross-Attention K/V| DIT
    DIT --> DEC --> EULER --> OUT["连续动作块 A_t (H x D)<br/>(Relative EEF / 关节 / SONIC 潜动作)"]
```

---

## 3. 核心算法与数学公式

### 3.1 跨本体条件流匹配（Conditional Flow Matching）与 Masked Loss

给定真值动作块 $\mathbf{A}_t = [\mathbf{a}_t, \dots, \mathbf{a}_{t+H-1}] \in \mathbb{R}^{H \times D_{\max}}$、有效维度掩码 $\mathbf{M} \in \{0, 1\}^{H \times D_{\max}}$、本体编号 $e \in \{0,\dots,31\}$ 以及高斯噪声 $\boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$：
1. **偏向高噪声的截断 Beta 时间步采样**（同 $\pi_0$，见 `gr00t_n1d7.py:sample_time`）：
   $$u \sim \text{Beta}(\alpha=1.5,\; \beta=1.0), \qquad \tau = (1 - u) \cdot s, \quad s = 0.999$$
   随后线性插值构造带噪轨迹（注意：GR00T 代码中 $\tau=0$ 为纯噪声、$\tau=1$ 为目标动作，与论文一致、与 `openpi` 代码相反）：
   $$\mathbf{A}_t^\tau = (1 - \tau)\boldsymbol{\epsilon} + \tau \mathbf{A}_t, \qquad \mathbf{v}_{\text{target}} = \mathbf{A}_t - \boldsymbol{\epsilon}$$
   > 细节勘误：GR00T N1 论文 Eq. (1) 文本处笔误写为 $\epsilon - A_t$，而在前向欧拉公式写的是加号 $A_t^{\tau+1/K} = A_t^\tau + \frac{1}{K} V_\theta$；检查 `gr00t_n1d7.py` 第 279 行真实源码可见：`noisy_trajectory = (1 - t) * noise + t * actions`，`velocity = actions - noise`，积分方向从 `t=0` 到 `t=1` 步进 `+dt * pred`，代码内部完全自洽！
2. **掩码均方误差损失（仅在对应本体有效自由度上回传梯度）**：
   $$\mathcal{L}_{\text{FM}}(\theta) = \frac{\sum_{h,d} M_{h,d} \cdot \left\| \mathbf{V}_\theta^{(e)}(\phi_t, \mathbf{A}_t^\tau, \mathbf{q}_t, \lfloor 1000\tau \rfloor)_{h,d} - (\mathbf{A}_t - \boldsymbol{\epsilon})_{h,d} \right\|_2^2}{\sum_{h,d} M_{h,d} + 10^{-6}}$$
3. **4 步前向欧拉推理（`num_inference_timesteps = 4`）**：
   从 $\mathbf{A}_t^{0} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$ 出发，令 $\Delta\tau = \frac{1}{K} = 0.25$，执行 4 步更新：
   $$\mathbf{A}_t^{\tau + \Delta\tau} = \mathbf{A}_t^\tau + \Delta\tau \cdot \mathbf{V}_\theta^{(e)}\!\left(\phi_t,\; \mathbf{A}_t^\tau,\; \mathbf{q}_t,\; \lfloor 1000\tau \rfloor\right), \quad \tau \in \{0,\; 0.25,\; 0.5,\; 0.75\}$$

### 3.2 N1.7 内置的实时分块平滑（Real-Time Chunking, RTC）

在异步推理或 Chunk 切换边界，新旧动作块之间容易产生加速度突变。`gr00t_n1d7.py` 的 `get_action_with_features()` 原生内置了基于重绘（Inpainting）的 **RTC 指数斜坡混合**：
- 将上一轮动作块尾部 `rtc_overlap_steps` 步写入当前初始张量头部；
- 对前 `rtc_frozen_steps` 步（对应推理延迟窗口内必然执行的动作），令速度场调制权重 $w_{\text{vel}} = 0$（完全冻结不更新）；
- 对中间过渡步 $k \in [\text{frozen}, \text{overlap})$，使用指数斜坡函数平滑释放去噪强度：
  $$w_{\text{vel}}(u) = \frac{1 - e^{-\lambda u}}{1 - e^{-\lambda}}, \quad u \in (0, 1), \quad \lambda = \text{rtc\_ramp\_rate}$$
  使轨迹既与历史已下发指令无缝衔接，又能快速响应最新视觉观测。

### 3.3 跨本体批量线性路由（`CategorySpecificLinear`）与神经/人类视频动作提取

1. **向量化本体路由**：参数张量形状为 $\mathbf{W} \in \mathbb{R}^{E \times d_{\text{in}} \times d_{\text{out}}}$、$\mathbf{b} \in \mathbb{R}^{E \times d_{\text{out}}}$（$E=32$）。单个 Batch 内即使混排多种不同机器人，也只需通过张量索引 `self.W[cat_ids]` + 批矩阵乘 `torch.bmm(x, selected_W) + selected_b.unsqueeze(1)` 一次并行完成，零分支开销。
2. **无标签视频的统一动作监督（数据金字塔核心）**：
   - **人类视频（2,517h）**：训练 VQ-VAE 风格的逆动力学潜动作模型（LAPA 风格 Latent Actions），输入帧 $(I_t, I_{t+\Delta})$ 编码离散潜动作 $z_t$ 重建 $I_{t+\Delta}$，将连续潜嵌入作为独立 `embodiment_id` 的流匹配目标。
   - **神经生成轨迹（827.3h）**：基于 Cosmos / Wan 等图生视频大模型，在 88.4h 真机首帧上由多模态 LLM 生成反事实语言提示并合成 10× 规模新视频，经 MLLM 裁判过滤物理不可行样本后，同时用 Latent Actions 与真机训练的逆动力学模型（IDM）打伪动作标签。

---

## 4. 源码深度剖析

### 4.1 本地仓库目录结构（GR00T N1.7 GA）

```text
open_repos/VLA/Isaac-GR00T/
├── gr00t/
│   ├── configs/
│   │   ├── model/gr00t_n1d7.py                 # Gr00tN1d7Config (Cosmos-Reason2-2B, 132D, H=40, 16层DiT)
│   │   ├── data/embodiment_configs.py          # 各机器人模态/视角/归一化配置
│   │   └── finetune_config.py                  # 微调默认超参 (state_dropout_prob=0.2 等)
│   ├── data/
│   │   ├── embodiment_tags.py                  # EmbodimentTag 枚举: PRETRAIN / POSTTRAIN / FINETUNE_ONLY 三类标签
│   │   ├── dataset/lerobot_episode_loader.py   # LeRobot 数据集加载 + torchcodec 视频解码
│   │   └── state_action/
│   │       ├── action_chunking.py              # 动作分块切分与 Relative EEF 变换
│   │       └── state_action_processor.py       # 分位数归一化与状态/动作打包
│   ├── model/
│   │   ├── gr00t_n1d7/
│   │   │   ├── gr00t_n1d7.py                   # Gr00tN1d7ActionHead + Gr00tN1d7 核心前向/训练/4步推理/RTC
│   │   │   └── processing_gr00t_n1d7.py        # 图像预处理与多模态 BatchFeature 组装
│   │   └── modules/
│   │       ├── qwen3_backbone.py               # Cosmos-Reason2-2B (Qwen3VLForConditionalGeneration) 封装与 RoPE 修复
│   │       ├── dit.py                          # DiT / AlternateVLDiT / AdaLayerNorm / BasicTransformerBlock
│   │       └── embodiment_conditioned_mlp.py   # CategorySpecificLinear / CategorySpecificMLP / MultiEmbodimentActionEncoder
│   ├── policy/
│   │   ├── gr00t_policy.py                     # 统一推理接口 Gr00tPolicy
│   │   └── server_client.py                    # ZMQ/Socket 远程推理服务端与客户端
│   └── experiment/
│       ├── launch_finetune.py                  # 单机/多机下游微调启动脚本
│       └── trainer.py                          # HuggingFace Trainer 扩展
└── scripts/deployment/trt/                     # 全流程生产级 TensorRT 部署工具链
    ├── export_onnx_n1d7.py                     # N1.7 ONNX 导出
    ├── build_tensorrt_engine.py                # TensorRT Engine 构建
    └── verify_n1d7_trt.py                      # 精度与延迟验证
```

### 4.2 核心前向、训练与推理代码链路追踪

1. **本体标签与维度路由（`gr00t/data/embodiment_tags.py`）**：
   将本体清晰划分为三组：
   - `PRETRAIN_TAGS`（8 个，直接内置于 `nvidia/GR00T-N1.7-3B` 开箱可推）：`OXE_DROID_RELATIVE_EEF_RELATIVE_JOINT`、`XDOF`、`XDOF_SUBTASK`、`REAL_G1`、`REAL_R1_PRO_SHARPA` 及其人类遥操作/单目变体；
   - `POSTTRAIN_TAGS`（5 个，需加载微调权重）：`UNITREE_G1`、`UNITREE_G1_SONIC`（输出 SONIC 全身潜动作）、`SIMPLER_ENV_GOOGLE`、`SIMPLER_ENV_WIDOWX`、`LIBERO_PANDA`；
   - `FINETUNE_ONLY_TAGS`（3 个，自定义新机器人微调槽位）：`NEW_EMBODIMENT`、`ROBOCASA_PANDA_OMRON`、`ROBOCASA_GR1_TABLETOP`。
   并且 `CategorySpecificLinear.expand_action_dimension()` 甚至支持**安全扩展已预训练权重的动作维度**（通过拼接拷贝既有维度权重实现向更大自由度机器人的平滑热启动）。
2. **训练前向链路（`gr00t/model/gr00t_n1d7/gr00t_n1d7.py:Gr00tN1d7ActionHead.forward()`）**：
   - `set_frozen_modules_to_eval_mode()`：防止 HF Trainer 自动 `model.train()` 误开冻结模块的 Dropout/BN。
   - `process_backbone_output()`：将 VLM 第 12 层隐状态送入 `self.vlln` 和可选 `self.vl_self_attention`。
   - `self.state_encoder(action_input.state, embodiment_id)` 编码状态，并按 `state_dropout_prob` 随机整样本置零（防止状态过拟合）。
   - `sample_time()` 在 CPU/FP32 下从 `Beta(1.5, 1.0)` 采样（源码注释专门指出这是为了防止 `meta` 设备加载或 `bf16` 精度下 Beta 采样器损坏），线性混合得到 `noisy_trajectory` 与目标 `velocity = actions - noise`。
   - `t_discretized = (t[:, 0, 0] * 1000).long()` 量化为离散桶索引，经 `MultiEmbodimentActionEncoder` 编码后叠加 `position_embedding`，与 `state_features` 拼为 `sa_embs` 送入 `AlternateVLDiT`。
   - `self.action_decoder(model_output, embodiment_id)` 切片最后 `H` 个 Token，计算 Masked MSE Loss。
3. **推理链路（`Gr00tN1d7ActionHead.get_action_with_features()`）**：
   - 仅运行一次 System 2 VLM 与 `_encode_features()` 提取 `backbone_features` 和 `state_features`；
   - 若 `action_input` 中传入上一步历史 Chunk，自动触发 RTC 模式，计算冻结区与指数斜坡区 `vel_strength`；
   - 循环 `for t in range(4)` 执行 4 步欧拉更新（`t_cont = 0, 0.25, 0.5, 0.75`），每步只跑 16 层 `AlternateVLDiT` 与本体解码器，极大压缩推理延迟。
4. **单卡微调吞吐实测（`README.md` 实测数据，BF16，冻结 VLM，训练 Projector + DiT + VLLN）**：
   - **H100 80GB**：Max Batch **409**，吞吐 **192.57 samples/s**（BS=1 单步 115.5 ms）；
   - **RTX PRO 6000 Blackwell (96GB)**：Max Batch **502**，吞吐 **131.33 samples/s**（BS=1 单步 119.3 ms）；
   - **L40**：Max Batch **213**，吞吐 **56.42 samples/s**（BS=1 单步 190.5 ms）。

---

## 5. 实验结果与关键消融

### 5.1 GR00T N1 预训练数据金字塔构成（Paper Table 7）

| 数据层级 | 代表数据集 | 总帧数 | 总时长 (小时) | 占比 (时长) | 动作监督方式 |
|---|---|---:|---:|---:|---|
| **真机遥操作（Peak）** | GR-1 Teleop (88.4h) + Agibot-Alpha (1,979.4h) + DROID (428.3h) + RT-1 (338.4h) + Language Table (195.7h) + Bridge-v2 (111.1h) + RoboSet/RH20T 等 | 262.3M | **3,288.8** | 39.3% | 真值动作 + Latent Actions |
| **人类第一视角视频（Base）** | Ego4D (2,144.7h) + HoloAssist (169.6h) + Ego-Exo4D (123.0h) + EPIC-KITCHENS/Assembly-101/RH20T-Human/HOI4D | 181.3M | **2,517.0** | 30.1% | VQ-VAE Latent Actions |
| **物理仿真（Middle）** | GR-1 DexMimicGen（11h 自动生成 78 万条轨迹） | 125.5M | **1,742.6** | 20.8% | 真值动作 + Latent Actions |
| **神经视频轨迹（Middle）** | Cosmos/Wan 对 88.4h GR-1 做 10× 反事实扩增 | 23.8M | **827.3** | 9.9% | Latent Actions + IDM 伪标签 |
| **总计（GR00T N1）** | 19 个异构数据集 | **592.9M** | **8,375.7** | 100% | 统一 Flow Matching 目标 |

*(注：预训练全局 Batch Size 16,384，AdamW lr=$10^{-4}$，余弦退火，训练 200,000 步；N1.7 进一步引入 20,000 小时 EgoScale 人类视频。)*

### 5.2 仿真多本体评测（Paper Table 2 & Table 4）

在 RoboCasa Kitchen（24 任务）、DexMimicGen 跨本体套件（9 任务）与 GR-1 Tabletop（24 任务）上（各 100 demos/任务口径，及 30/100/300 数据缩放）：

| 模型 | RoboCasa (100d) | DexMG (100d) | GR-1 Tabletop (100d) | **三基准均值 (100d)** | RoboCasa (30 / 100 / 300d) |
|---|---:|---:|---:|---:|---|
| BC Transformer | 26.3% | 53.9% | 16.1% | 26.4% | — |
| Diffusion Policy (from scratch) | 25.6% | 56.1% | 32.7% | 33.4% | 14.7% / 25.6% / 43.2% |
| **GR00T-N1-2B** | **32.1%** | **66.5%** | **50.0%** | **45.0% (+11.6%)** | **17.4% / 32.1% / 49.6%** |

- 在人形双臂 GR-1 Tabletop 套件上，GR00T-N1-2B 领先 Diffusion Policy 高达 **+17.3%**；在需要理解语义的 RoboCasa `Turn Sink Spout` 任务（100 demos）上，GR00T N1 达 **42.2%** vs Diffusion Policy 仅 **11.8%**。

### 5.3 真机 Fourier GR-1 人形机器人评测与低数据效率（Paper Table 3 & Table 5）

- **零微调开箱（Pre-training Eval）**：在真机 GR-1 双手交接放底架任务取得 **76.6% (11.5/15)**，在未见新物体入未见容器任务取得 **73.3% (11/15)**。
- **后训练对比（10% 极低数据 vs 100% 全量数据）**：

| 模型与数据规模 | Pick-and-Place (Seen / Unseen / Avg) | Articulated (抽屉/柜门) | Industrial (工业分拣/倾倒/交接) | Coordination (多机协作) | **全真机均值** |
|---|---:|---:|---:|---:|---:|
| Diffusion Policy (10% Data) | 2.0 / 4.0 / **3.0%** | 14.3% | 6.7% | 27.5% | **10.2%** |
| Diffusion Policy (Full Data) | 42.0 / 30.0 / **36.0%** | 38.6% | 61.0% | 62.5% | **46.4%** |
| **GR00T-N1-2B (10% Data)** | 36.0 / 34.0 / **35.0%** | **62.0%** | 31.0% | 50.0% | **42.6% (+32.4%)** |
| **GR00T-N1-2B (Full Data)** | **92.0 / 72.0 / 82.0%** | **70.9%** | **70.0%** | **82.5%** | **76.8% (+30.4%)** |

- **惊人数据效率**：GR00T-N1-2B 仅用 **10% 真机数据**（42.6%）就几乎追平 Diffusion Policy 用 **100% 全量数据**（46.4%）的表现！

### 5.4 神经轨迹（Neural Trajectories）后训练增广消融（Paper Fig. 9）

- 在 RoboCasa（每任务混入 3k 神经轨迹）上，相比纯真机/仿真轨迹，GR00T N1 在 30 / 100 / 300 demos 三档分别带来 **+4.2% / +8.8% / +6.8%** 的绝对增益；在真机 GR-1 10% 低数据下（每任务仅增广 100 条神经轨迹）带来 **+5.8%** 提升。
- **LAPA vs IDM 规律**：在极低数据（30 demos）时，无监督潜动作 LAPA 略优于 IDM；但当任务数据增至 100/300 demos 时，IDM 逆动力学伪标签与真实动作空间对齐更准，收益反超 LAPA。

---

## 6. 同类 VLA 横向对比表

| 维度 | **Isaac GR00T N1 (2.2B)** | **Isaac GR00T N1.7 (3B)** | **$\pi_0$ / $\pi_{0.5}$ (3.3B)** | **OpenVLA-OFT+ (7.5B)** | **SmolVLA (450M)** | **RDT-1B (1.2B)** | **LingBot-VLA (4B)** |
|---|---|---|---|---|---|---|---|
| **VLM 底座** | Eagle-2 (1.34B) | **Cosmos-Reason2-2B (Qwen3-VL)** | PaliGemma 3B | Prismatic 7B (Llama2) | SmolVLM-2 (剪层) | SigLIP + T5-XXL (冻结) | Qwen2.5-VL 3B |
| **VLM-Action 耦合方式** | **双系统 Cross-Attention** | **AlternateVLDiT 交替 Cross-Attn** | MoT 共享 Self-Attention | 单 Transformer 双向并行 | MoT 交错 SA/CA | DiT 交替图像/文本 CA | MoT 共享 Self-Attention |
| **动作生成机制** | 4 步 DiT Flow Matching | **4 步 DiT Flow + RTC** | 10 步 MoT Flow Matching | 单步并行 L1 回归 | 10 步 Flow Matching | DDPM/DPM-Solver++ 扩散 | 10 步 Flow + 深度对齐 |
| **跨本体适配方案** | `CategorySpecificMLP` (32 槽) | **132D Relative EEF + 32 槽 + SONIC** | 32D 零填充 + 平台 Adapter | 单平台独立 LoRA 微调 | 32D 零填充 | 128D 物理语义槽位 | 75D 统一双臂空间 |
| **人类/合成视频利用** | 2.5k h 人类 + 1.7k h 仿真 + 827h 神经视频 | **+20k h EgoScale 人类视频** | 主要依赖真机+Web VQA | 仅 OXE 真机 | 仅开源社区 LeRobot | 仅多机器人真机+仿真 | 20k h 9 构型真机 + 深度蒸馏 |
| **边缘与生产部署** | PyTorch L40: 63.9ms | **ONNX + TensorRT (Thor 28Hz / 6000 40Hz)** | JAX/PyTorch + WebSocket | PyTorch FastAPI | 异步推理栈 (消费级 GPU/CPU) | PyTorch | FSDP2/Megatron 高吞吐训练 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **短程桌面为主、长程全身规划尚在演进**：N1 论文明确指出其主要聚焦短程桌面与灵巧手操作；虽然 N1.7 通过 `UNITREE_G1_SONIC` 结合全身控制器迈向了移动操作，但内生高层长程任务分解（类似 $\pi_{0.5}$ / Gemini Robotics 1.5 的显式 Thinking CoT）仍处于演进期。
2. **闭源底层依赖与环境约束**：N1.7 的 VLM 主干 `nvidia/Cosmos-Reason2-2B` 为 HuggingFace **Gated Repo**（需申请权限并配置 `HF_TOKEN`），且数据加载强绑定 `torchcodec==0.8.0` 与 FFmpeg 4–7（不支持 FFmpeg 8 或 PyAV/Decord），对老旧或过新 Linux 发行版有一定环境适配门槛。
3. **神经生成视频的物理保真度瓶颈**：尽管 Cosmos/Wan 增广带来 +4%~+9% 增益，但视频生成模型在精细接触物理、刚体穿模与遮挡一致性上仍需 MLLM 裁判大量过滤。
4. **高 `state_dropout_prob` 对状态强依赖任务的调参敏感性**：N1.7 默认模型配置高达 0.8，针对依赖精确关节反馈的接触密集任务需手动调低（如 LIBERO-10 用 0.2，SimplerEnv Bridge 用 0.8）。

### 7.2 实践启示
- **跨本体架构首选 `CategorySpecificMLP` + `Relative EEF`**：相比粗暴零填充，为不同本体分配独立输入/输出 MLP 投影头并统一到相对末端执行器增量（Relative EEF），既避免维度冲突又能直接吸收 EgoScale 人类手部视频的运动先验。
- **4 步流匹配 + 隔层 Cross-Attention + RTC 是边缘实时控制的绝佳组合**：将去噪步数压至 4 步、用 `AlternateVLDiT` 减少冗余跨模态计算并导出 TensorRT，是让 3B 级 VLA 跑在 Jetson AGX Thor 上达到 28Hz 的关键工程路径。
- **善用 `state_dropout_prob` 破除视觉忽略**：训练中随机丢弃状态向量迫使 DiT 从 VLM 视觉 Token 读取空间位置，是解决“策略盲走回放轨迹”的极简有效正则化技巧。

### 7.3 完整参考文献
1. NVIDIA GEAR Team (Bjorck, J., Castañeda, F., Cherniadev, N., Da, X., Ding, R., Fan, L., Fang, Y., Fox, D., Hu, F., Huang, S., Jang, J., Jiang, Z., Kautz, J., Kundalia, K., Lao, L., Li, Z., Lin, Z., Lin, K., Liu, G., Llontop, E., Magne, L., Mandlekar, A., Narayan, A., Nasiriany, S., Reed, S., Tan, Y. L., Wang, G., Wang, Z., Wang, J., Wang, Q., Xiang, J., Xie, Y., Xu, Y., Xu, Z., Ye, S., Yu, Z., Zhang, A., Zhang, H., Zhao, Y., Zheng, R., & Zhu, Y.). (2025). *GR00T N1: An Open Foundation Model for Generalist Humanoid Robots*. arXiv:2503.14734.
2. NVIDIA. (2025–2026). *NVIDIA Isaac GR00T N1.5 / N1.6 / N1.7 Open Foundation Models & Codebase*. GitHub: `NVIDIA/Isaac-GR00T`.
3. Agarwal, N., et al. (2025). *Cosmos World Foundation Model Platform for Physical AI*. arXiv:2501.03575.
4. Li, Z., et al. (2025). *Eagle 2: Building Post-Training Data Strategies from Scratch for Frontier Vision-Language Models*. arXiv:2501.14818.
5. Ye, S., Jang, J., Jeon, B., Joo, S., Yang, J., Peng, B., Mandlekar, A., Tan, R., Chao, Y.-W., Lin, B. Y., Liden, L., Lee, K., Gao, J., Zettlemoyer, L., Fox, D., & Seo, M. (2025). *Latent Action Pretraining from Videos (LAPA)*. ICLR 2025.
6. Jiang, Z., Xie, Y., Lin, K., Xu, Z., Wan, W., Mandlekar, A., Fan, L., & Zhu, Y. (2024). *DexMimicGen: Automated Data Generation for Bimanual Dexterous Manipulation via Imitation Learning*. arXiv:2410.24185.
