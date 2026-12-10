# NVIDIA Cosmos 深度解析：从 Cosmos WFM 平台、Predict2.5 到 Cosmos 3 全模态 MoT 世界基础模型

---

## 0. 核心信息卡片

| 维度 | Cosmos WFM (Predict1) | Cosmos-Predict2.5 / Transfer2.5 | Cosmos 3 (Omnimodal MoT) |
|---|---|---|---|
| **论文/报告** | *Cosmos World Foundation Model Platform for Physical AI*（arXiv:2501.03575，2025-01 / rev. 2025-07） | *World Simulation with Video Foundation Models for Physical AI*（arXiv:2511.00062，2025-10 / v2: 2026-02） | *Cosmos 3: Omnimodal World Models for Physical AI*（2026-05 发布；Edge 4B 2026-07；Simulation 2026-10） |
| **机构与开源仓库** | NVIDIA — 主平台仓库 [`NVIDIA/cosmos`](https://github.com/NVIDIA/cosmos)（**12,566 Stars / 980 Forks**，2026-12，OpenMDW-1.1）；子仓库 `nvidia-cosmos/cosmos-predict2.5`（1,407 Stars，Apache-2.0） | 同左 | 同左（`NVIDIA/cosmos` 已全面演进为 Cosmos 3 落地总仓库） |
| **本地路径** | 源码：`open_repos/WM/cosmos/`；论文：`papers/WM-3/250107_Cosmos WFM_...pdf` & `251028_Cosmos-Predict2.5_...pdf` | 同左 | 同左（`README.md`, `COOKBOOK.md`, `docs/reference/models.md`, `skills/`） |
| **范式定位** | **Physical AI 开源世界基础模型总平台**：数据策展 + 因果视频 Tokenizer + Diffusion/AR 双路线 + 安全护栏 | **统一 Flow Matching 物理仿真底座**：合并 T2W/I2W/V2W + Cosmos-Reason1 VLM 文本编码 + GRPO RL 后训练 | **全模态双塔 Mixture-of-Transformers（MoT）**：同一模型统一视觉推理（Reasoner）+ 视听动作生成（Generator）+ 闭环多传感器仿真 |
| **核心规模** | 2000 万小时视频；10,000 H100 × 3 个月；Diffusion 7B/14B + AR 4B/5B/12B/13B | 3500 万小时原始视频 → 2 亿精选片段；Flow DiT 2B / 14B + Transfer2.5 2B（缩小 3.5×） | **Edge 4B / Nano 16B / Super 64B**（支持 FP8 与 4-step 蒸馏）；多视角+LiDAR 闭环仿真 |

---

## 1. 问题动机与范式定位

### 1.1 Physical AI 的“数字孪生”数据瓶颈
大语言模型受益于互联网文本的无限规模化，但**具身物理智能（Physical AI：机器人、自动驾驶、智慧工业）**受制于交互数据采集的高成本与物理危险性——早期半训练策略在真实世界试错极易损毁硬件与环境。NVIDIA 将 Physical AI 拆解为两个数字孪生：**策略模型（自身的数字孪生）** 与 **世界基础模型（WFM，物理世界的数字孪生）**。

Cosmos 的战略定位并非做一个单一封闭的生成 Demo，而是打造类似 Linux/CUDA 地位的**开放 Physical AI 世界模型基础设施平台**：
1. **第一代（Cosmos WFM / Predict1，2025-01）**：打通“工业级数据策展（Curator）→ 高效因果 Tokenizer → Diffusion & Autoregressive 双范式 WFM → 领域后训练（相机/机械臂/自动驾驶）→ Pre/Post 安全护栏（Guardrail）”完整栈；
2. **第二代（Cosmos-Predict2.5 / Transfer2.5，2025-10）**：从 EDM 升级为 **Flow Matching**，单模型统一 Text2World / Image2World / Video2World，将 T5-XXL 替换为 Physical AI 专用 VLM **Cosmos-Reason1**，引入 **Model Soup 融合 + VideoAlign GRPO 强化学习后训练 + 步数蒸馏**，成为后续 Cosmos Policy、GR00T 等 WAM 的核心视频预训练基座；
3. **第三代（Cosmos 3，2026-05 → 2026-10）**：突破“视频预测器与推理器割裂”的局限，基于 **Mixture-of-Transformers（MoT）** 将自回归推理塔（Reasoner）与扩散生成塔（Generator）融为一体，输入输出全面扩展至**文本 + 图像/视频 + 48kHz 立体声音频 + 多本体动作（9D/10D/20D/29D/57D）+ 11 路相机与 LiDAR**，并推出面向 Jetson Thor/Orin 的 4B 端侧实时版（Cosmos3-Edge）。

---

## 2. 整体架构拆解

### 2.1 Cosmos WFM 平台与 Pretrain→Post-train 范式（第一代）

![Cosmos WFM 双范式生成与领域微调](../figures/cosmos/fig1_p2.png)
*原图来源：Paper Fig. 1, PDF 第 2 页（Cosmos-Predict1 的 Diffusion 与 Autoregressive 预训练模型，以及后训练得到的相机控制、机器人操作与自动驾驶世界模型）*

![WFM 通用预训练到垂直后训练飞轮](../figures/cosmos/fig2_p3.png)
*原图来源：Paper Fig. 2, PDF 第 3 页（通用预训练 WFM 通过少量特定本体 prompt-video 对微调为专用物理世界模型的范式）*

Cosmos-Predict1 包含五大支柱组件：
1. **Cosmos Video Curator（基于 AnyScale Ray + NVDEC 流式管线）**：从 2000 万小时原始视频出发，经 **分镜切分 → 5 重过滤（运动/画质/字幕/类型/VLM）→ 13B VILA（TensorRT-LLM FP8 提速 10×，单 H100 达 1.96 clips/s）标注 → 语义去重 → 分片** 五大阶段；
2. **Cosmos Tokenizer（连续 CV + 离散 DV 因果架构）**：
   - 采用 **3D Haar 小波变换 + 因果 3D 残差块 + 因果时空解耦自注意力 + LayerNorm（弃用 GroupNorm 防潜空间局部极值）**；
   - 时间因果性保证单帧图像与长视频统一处理；连续版 `CV8×8×8-720p` 与离散版 `DV8×16×16-720p`（FSQ 64,000 词表）在 DAVIS 上比同类快 **2×–12×**，单 A100 80GB 一次编码 10 秒 720p 视频；
3. **Diffusion WFM（7B / 14B）**：
   - 基于 `CV8×8×8` 潜空间 + $(1,2,2)$ 3D Patchify + DiT 块（Self-Attn + T5-XXL Cross-Attn + FFN）；
   - 核心工程创新：**Q/K RMSNorm** 抑制注意力熵坍塌；**FPS-aware 3D RoPE + 绝对位置编码**；**AdaLN-LoRA** 将 7B 模型参数量压缩 36%（原 11B→7B）且精度无损；Video2World 通过时间维拼接条件帧（加轻度增强噪声 $P_{\text{mean}}=-3.0, P_{\text{std}}=2.0$）+ 通道二值掩码实现；
4. **Autoregressive WFM（4B / 5B / 12B / 13B）+ Medusa + Diffusion Decoder**：
   - Llama3 风格 GPT 架构（SwiGLU、GQA 32Q/8KV、3D RoPE $\theta=500,000$、64,000 离散词表）；4B/12B 为纯视频续写，5B/13B 插入 Cross-Attn 接收 T5 文本；
   - 配套 **Medusa 多头推测解码**（仅解冻末两层与 unembedding 微调，9 头使 5B 吞吐从 303.6 暴涨至 **982.8 tokens/s**，320×512 达 10.08 FPS）和 **7B Diffusion Decoder**（将高压缩 `DV8×16×16` 映射回高清 `CV8×8×8` 消除模糊）。

### 2.2 Cosmos-Predict2.5 七阶段数据管线与统一 Flow DiT 架构（第二代）

![Cosmos-Predict2.5 七阶段视频策展管线](../figures/cosmos25/fig1_p4.png)
*原图来源：Paper Fig. 1, PDF 第 4 页（Cosmos-Predict2.5 升级版七阶段视频策展管线：分镜→GPU 转码→裁剪→多级过滤→Qwen2.5-VL-7B 多粒度标注→在线语义去重→分片）*

![Cosmos-Predict2.5 架构与 Cosmos-Reason1 融合](../figures/cosmos25/fig2_p9.png)
*原图来源：Paper Fig. 2, PDF 第 9 页（Cosmos-Predict2.5 统一 Flow Matching DiT 架构，以 Cosmos-Reason1 VLM 取代 T5-XXL 作为条件编码器，支持 0/1/2+ 帧统一条件替换）*

- **数据量级与纯度跃升**：处理 **3500 万小时**原始视频（60 亿+ 片段），过滤留存率从 Predict1 的 30% 严苛压降至 **4%**，最终保留 **2 亿高质量片段**，并集成 Delta Lake + Milvus 向量库；以 **Qwen2.5-VL-7B** 按 5 秒窗口生成短/中/长三级物理事实标注，专建 310 万条 7 视角自动驾驶与经典/流体力学物理数据集；
- **架构简化与统一**：移除绝对位置编码仅留 **3D RoPE** 以支持分辨率/长度外推；视觉编码器换用 **Wan2.1 Causal VAE（$4\times 8\times 8$）**；文本编码器换用 **Cosmos-Reason1**（Physical AI 专用 VLM）；在单模型内用条件帧替换机制以概率 0.5 / 0.25 / 0.25 采样 0/1/2 条件帧，统一 Text2World、Image2World 与 Video2World（2B: 32 层 2048 维；14B: 36 层 5120 维，均保留 `AdaLN-LoRA dim=256`）。

### 2.3 Cosmos 3 全模态 MoT 架构（第三代）

```mermaid
flowchart TB
    subgraph Inputs["全模态输入 (Cosmos 3)"]
        InText["Text / Prompt"]
        InVis["Image / Video / Multi-View (1–11 路) / Depth·Seg·Edge"]
        InAud["Audio (48kHz Stereo)"]
        InAct["Action (9D Cam/AV, 10D Single-Arm, 20D Dual-Arm, 29D Humanoid, 57D Ego) + LiDAR"]
    end

    subgraph MoT["Cosmos 3 统一 Mixture-of-Transformers (4B Edge / 16B Nano / 64B Super)"]
        MRoPE["统一 3D mRoPE 时空编码 + 共享多模态注意力层"]
        Reasoner["Reasoner 塔 (Autoregressive)<br/>因果自注意力 · Next-Token 预测<br/>视觉理解 / 定位 / 物理合理性 / 任务规划"]
        Generator["Generator 塔 (Flow/Diffusion)<br/>全注意力去噪 · 4-Step 蒸馏 & FP8 量化<br/>视听生成 / 动作前向动力学 / 逆动力学 / 策略"]
        MRoPE --- Reasoner
        MRoPE --- Generator
    end

    subgraph Deploy["产业级仿真与执行落地 (skills/)"]
        Auto["Cosmos3-Nano-Sim-Auto<br/>闭环多视角视频 + LiDAR 仿真"]
        Rob["Cosmos3-Nano-Sim-Bimanual & Policy-DROID<br/>双臂闭环神经仿真 & 端到端策略"]
        Trans["Cosmos3-Nano-Sim-Transfer<br/>自回归 Sim2Real (单 GB200 跑 8 路并行实时)"]
    end

    Inputs --> MRoPE
    Reasoner & Generator --> Deploy
```

---

## 3. 核心算法与数学公式

### 3.1 从 EDM（Predict1）到 Shifted Rectified Flow Matching（Predict2.5）
- **Cosmos-Predict1（EDM）**：采用去噪分数匹配损失 $\mathcal{L}(D_\theta, \sigma) = \mathbb{E}_{x_0, n}[\|D_\theta(x_0 + n; \sigma) - x_0\|_2^2]$，对潜变量做零均值单位方差标准化以保证 SNR 尺度不变性，且视频批次噪声尺度相对图像批次乘以 $\sqrt{T}$ 以平衡帧间冗余带来的梯度衰减；
- **Cosmos-Predict2.5（Flow Matching + 分辨率感知时间偏移 + 高噪尾部过采样）**：
  采用速度预测流匹配目标：
  $$x_t = (1-t)x_0 + t\epsilon, \qquad \mathcal{L}_{\text{FM}}(\theta) = \mathbb{E}_{x_0, \epsilon, t}\Big[\big\|u_\theta(x_t, t, c) - (\epsilon - x_0)\big\|_2^2\Big]$$
  时间步从 logit-normal 分布采样并施加随分辨率递增的移位因子（256p 时 $\beta=1$ → 720p 时 $\beta=5$）；更关键的是，为消除视频帧间突变伪影，NVIDIA 专门规定 **5% 的训练样本强制采自最高 2% 的极高噪声尾部**，显著稳固长程时序过渡。

### 3.2 Predict2.5 三步后训练飞轮：Domain SFT + Model Soup + GRPO RL + 蒸馏
1. **Domain-Specific SFT + 4K Cooldown + Model Soup 合并**：分别在物体恒常性、剧烈运动、复杂场景、自动驾驶、机器人操作等域做 SFT，再与高质量 4K Cooldown 模型通过网格搜索做 **Model Soup**（优于 TIES / DARE-TIES / DARE-Linear 的简洁权重平均），兼得各领域专长与通用质量；
2. **基于 VideoAlign 的 GRPO 强化学习后训练（Section 4.2.2）**：将条件视为状态、整条 20 步去噪轨迹视为动作，每条件生成 $G=8$ 条视频由 VLM 奖励模型 **VideoAlign**（文本对齐 + 运动质量 + 视觉质量）打分并计算组内归一化优势 $\hat{A}_i = (r_i - \mu_r)/\sigma_r$，将轨迹概率拆解为每 2 步梯度累积更新（共 256 步，batch=32），并附加 SFT 扩散损失正则防 Reward Hacking；配合基于 CUDA IPC 零拷贝 + Redis 异步队列的 **Elastic Reward Service** 消除解码阻塞；
3. **Timestep Distillation**：将 20–35 步流匹配蒸馏为 **4 步**（Cosmos3-Super 达 17–25× 提速），在 PAI-Bench I2W 上甚至反超教师模型（0.816 vs 0.810）。

### 3.3 分布式万卡扩展配方
- **Predict1 Diffusion（10,000 H100 × 3 个月）**：512p（57 帧, 10,240 tokens, FSDP=64, CP=2）→ 720p（121 帧, 56,320 tokens, FSDP=64, **Context Parallelism CP=8**），省去 TP/SP 仍获同级 MFU；
- **Predict1 AR（12B 需 192GB 状态显存）**：采用 **Tensor Parallelism (TP) + Sequence Parallelism (SP)**；
- **Cosmos 3 推理栈**：支持静态 **FP8 量化**（边界去噪步与 Reasoner 保留 A16 激活策略）、vLLM / vLLM-Omni / SGLang / FlashDreams / NIM 多后端。

---

## 4. 源码深度剖析

本地克隆仓库 `open_repos/WM/cosmos/`（已于 2026-12 更新至 **Cosmos 3** 平台）采用了面向 AI Agent 与生产工作流的新型 **Skills + Simulation 工程组织架构**：

```text
open_repos/WM/cosmos/
├── README.md & COOKBOOK.md               # Cosmos 3 全家桶 (Edge 4B/Nano 16B/Super 64B) 与任务配方索引
├── docs/reference/models.md              # 完整模型矩阵、MoT 双塔 I/O、多本体动作维度表与采样默认参数
└── skills/
    ├── cosmos3-inference-action/
    │   └── scripts/cosmos_action_paths.py           # 动作策略 / 正逆动力学推理路径与输入校验
    ├── cosmos3-inference-simulation-auto/
    │   └── scripts/
    │       ├── helpers/{auto_helpers,sim_auto_helpers,sim_auto_vllm_omni_helpers,sim_auto_sglang_helpers,lidar_rangemap}.py
    │       └── wsm/cosmos_auto/
    │           ├── lidar/{render,sensor_model,rangemap,hdmap_points,shutter,control}.py  # 激光雷达物理传感器/卷帘快门/RangeMap 渲染管线
    │           └── wm/{camera/{pinhole,ftheta},bbox_utils,laneline_utils,minimap_utils,occupancy_utils,chunk_utils}.py  # 多视角(Pinhole+F-Theta鱼眼)世界场景图渲染
    ├── cosmos3-inference-simulation-bimanual/
    │   └── scripts/{bimanual_helpers,validate_output_video,validate_unified_v1}.py  # AgiBot/YAM 双臂 30FPS 闭环自回归神经仿真
    ├── cosmos3-inference-simulation-transfer/       # 自回归 Sim2Real (Depth/Seg/Edge/Blur, 单 GB200 8 路并发)
    └── cosmos3-inference-transfer/                  # 多控制条件空间迁移推理
```

### 关键工程代码链路解析
1. **Diffusers 极简全模态推理入口（`README.md`）**：
   - Cosmos 3 已直接上游合入 Hugging Face `diffusers`，通过 `Cosmos3OmniPipeline.from_pretrained("nvidia/Cosmos3-Nano", torch_dtype=torch.bfloat16)` 一行即可执行文本/图像/音频/视频联合推理，且默认集成 `nvidia/Cosmos-1.0-Guardrail` 输入输出安全护栏。
2. **闭环自动驾驶多视角 + LiDAR 世界仿真管线（`skills/cosmos3-inference-simulation-auto/scripts/wsm/cosmos_auto/`）**：
   - `wm/camera/{pinhole.py, ftheta.py}`：支持标准针孔与车规级 F-Theta 鱼眼相机模型（1–11 路同步视角），将 HDMap 车道线（`laneline_utils.py`）、动态障碍物 3D 包围盒（`bbox_utils.py`）与占用体素（`occupancy_utils.py`）实时光栅化为世界场景控制视频；
   - `lidar/{sensor_model.py, rangemap.py, shutter.py}`：精确模拟多线激光雷达的卷帘快门运动畸变与距离图（RangeMap），作为同步控制流送入 `Cosmos3-Nano-Sim-Auto`，通过 `sim_auto_vllm_omni_helpers.py` / `sim_auto_sglang_helpers.py` 驱动闭环自回归视频+LiDAR 同步生成。
3. **双臂机器人闭环神经仿真与多本体动作统一接口（`skills/cosmos3-inference-simulation-bimanual/` & `docs/reference/models.md`）**：
   - 支持 **AgiBot / YAM** 等双臂本体在 480p 30FPS 下逐帧自回归展开长达 **901 帧（30 秒）** 的交互仿真；
   - 模型底座原生统一 **6 大动作空间**：相机运动（9D）、自动驾驶（9D）、第一人称手部/人体（57D）、单臂机械臂（10D：DROID/UR/Fractal/Bridge/UMI）、双臂（20D）与人形机器人（29D：AgiBot），并直接提供 `Cosmos3-Nano-Policy-DROID` 与 `Cosmos3-Edge-Policy-DROID` 闭环控制权重。

---

## 5. 实验结果与关键消融

### 5.1 Cosmos-Predict2.5 在 PAI-Bench 客观指标与人工盲测对比（Paper Table 8, 10, 11 & Fig. 6–7）
| 模型 | 参数量 | PAI-Bench T2W Overall (Domain / Quality) | PAI-Bench I2W Overall (Domain / Quality) | 人工盲测胜率（vs 更大 Wan 模型） |
|---|---:|---:|---:|---|
| Wan2.1-1.3B / 14B | 1.3B / 14B | 0.756 / 0.761 | — / 0.797 | — |
| Wan2.2-5B | 5B | 0.764 (0.797 / 0.730) | 0.804 (0.834 / 0.774) | — |
| Wan2.2-27B-A14B | 27B (14B 激活) | **0.769** (0.810 / 0.728) | 0.806 (0.841 / 0.772) | — |
| Cosmos-Predict2.5-2B [pre-train] | 2B | 0.751 (0.782 / 0.720) | 0.799 (0.824 / 0.775) | — |
| **Cosmos-Predict2.5-2B [post-train]** | **2B** | 0.768 (0.804 / 0.732) | **0.810** (0.840 / 0.779) | 胜 Wan2.2-5B (**30.0% vs 26.2%**)，追平 Wan2.1-14B (33.0% vs 34.8%) |
| **Cosmos-Predict2.5-2B [distilled]** | **2B** | — | **0.816** (0.842 / 0.790) | 少步蒸馏后画质与总分反超教师 |
| **Cosmos-Predict2.5-14B [post-train]** | **14B** | 0.768 (0.803 / 0.732) | **0.810** (0.838 / 0.781) | 大胜 Wan2.1-14B (**48.6% vs 31.8%**)，小胜半参量的 Wan2.2-27B (**38.1% vs 35.9%**) |

### 5.2 关键技术消融实证
1. **后训练三板斧收益（Predict2.5 Fig. 3–5）**：
   - Domain SFT 在物体恒常性、高动态、驾驶与机器人操作上均以 28%–35% vs 21%–23% 胜过预训练基座；
   - Model Soup 在保持通用域（52.5%）的同时将高动态与机器人操作胜率推至 56.8%–63.7%；
   - **VideoAlign GRPO RL** 带来最大跃升：在已合并模型上 RL 后训练以 **46.7% vs 16.3%** 压倒性击败 RL 前版本！
2. **Cosmos-Predict1 关键工程收益**：
   - **AdaLN-LoRA**：7B Diffusion 模型参数减重 **36%**（11B→7B）精度无损；
   - **Medusa 9 头推测解码**：5B AR 模型单步前向次数大幅下降，吞吐提升 **3.2×**（303.6 → 982.8 tokens/s）；
   - **Cosmos Tokenizer**：同等 PSNR 压缩率曲线显著领先 CogVideoX / FLUX / Open-MAGVIT2 / VideoGPT，编解码速度提升 **2×–12×**；
3. **Cosmos 3 工业仿真效率**：`Cosmos3-Nano-Sim-Transfer` 可在单颗 GB200 上实时并发运行 **8 路 Sim2Real 仿真环境**；4-step 蒸馏版 `Cosmos3-Super` 提速 **17–25×**。

---

## 6. 同类 WM 横向对比表

| 路线类别 | 代表模型 | 定位与模态覆盖 | 架构范式 | 实时与部署形态 | 核心优势 | 局限 |
|---|---|---|---|---|---|---|
| **工业级全栈 Physical AI WFM** | **NVIDIA Cosmos (1→2.5→3)** | 文本+视听+动作+多视角+LiDAR | DiT/AR → Flow DiT → **全模态 MoT** (4B/16B/64B) | FP8 + 4-step 蒸馏；vLLM-Omni/NIM/Jetson 端侧 | 最全生态（Curator/Transfer/Reason/Policy/Sim）；强物理先验与工业多传感器支持 | 预训练算力极巨（万卡级）；未蒸馏版直接做在线 MPC 极慢（4 min/步） |
| **实时流式交互视频 WM** | **LingBot-World / Matrix-Game 3.0** | 图像+文本+键鼠/相机 | 因果自回归扩散 + Self-Forcing/DMD + 记忆检索 | 16–40 FPS @ 480p–720p | 极低交互延迟与显式分钟级视角重访记忆 | 聚焦第一/第三人称导航漫游，缺少工业多传感器与内建 VLM 推理塔 |
| **闭源交互世界标杆** | **Genie 1–4** | 视听+交互+Gemini 导演 | ST-Transformer/LAM → 实时视频生成 | 720p/24FPS 实时流式 | 开放世界想象力与交互体验标杆 | 完全闭源，无法二次微调或私有化部署 |
| **离线视频 WM + 想象 RL** | **Dreamer 4** | 视频+键鼠动作+任务/奖励 | Causal Tokenizer + 2D Block-Causal Shortcut Forcing | 单 H100 21 FPS @ 360p | 极高物体交互精度，原生验证长程离线 RL 挖钻 | 闭源，面向单一游戏/机器人控制而非通用多传感器平台 |
| **非生成式 JEPA WM** | **V-JEPA 2 / LeWM** | 纯视觉表征空间 | 掩码特征预测 / SIGReg 潜预测 | CEM-MPC 0.98s–16s/步 | 避开像素重建负担，真机零样本抓放快于 Cosmos 15× | 无法输出仿真视频/合成数据，无 Sim2Real 渲染能力 |
| **隐空间 MBRL** | **DreamerV3 / TD-MPC2** | 紧凑隐空间 (RSSM / SimNorm) | 在线/离线控制导向世界模型 | 毫秒级高频闭环 | 低维/中等复杂度控制任务样本效率极高 | 缺乏互联网规模视觉与物理常识预训练 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **直接用于在线像素 MPC 极其昂贵**：Meta 在 V-JEPA 2 论文（Table 3）中实测用 Cosmos 1 做单步 CEM 规划需 4 分钟/动作；因此 Cosmos 在机器人控制中的正确打开方式不是直接拿大模型跑在线视频 MPC，而是 **（a）作为闭环仿真器/Sim2Real 数据工厂（Transfer2.5 / Sim-Bimanual）**，或 **（b）直接微调为 World Action Model（Cosmos Policy / Cosmos3-Policy-DROID）**；
2. **长程物理幻觉与几何漂移**：官方 `docs/reference/models.md` 明确提示 Cosmos 3 在超长、高分辨率复杂物理场景下仍可能出现物体变形、音画错位、动作-状态不一致或非物理动力学，安全关键场景（如自动驾驶 L4）不能直接绕过确定性物理验证与 Guardrail；
3. **重度依赖高端硬件栈**：除 Cosmos3-Edge (4B) 外，Nano (16B) 与 Super (64B) 面向 H100/H200/B200/RTX Pro 6000 与多卡集群，中小团队难以复现从零预训练（10,000 H100）。

### 7.2 实践启示
- **数据策展比堆参数更决定物理保真度**：从 Predict1（留存 30%）到 Predict2.5（留存仅 **4%**，2B 参数即可在人工盲测中击败 5B Wan2.2 并追平 14B Wan2.1），充分验证了“严苛过滤 + VLM 物理事实多粒度标注 + 在线去重”在世界模型中的第一性价值；
- **GRPO RL + Model Soup + 4-Step 蒸馏是视频世界模型后训练的标准三件套**：能够同时解决物理对齐、多域能力不遗忘与推理延迟三大难题；
- **向全模态 MoT（统一 Reasoner + Generator + Action）收束**：Cosmos 3 的架构演进清晰昭示了 2026 年的行业终局——“理解世界的 VLM”、“预测世界的 WM”与“执行动作的 VLA”正在统一为一个共享 3D mRoPE 与注意力的全模态世界模型底座。

### 7.3 完整参考文献
1. NVIDIA (Agarwal, N., Ali, A., Bala, M., et al.). (2025). *Cosmos World Foundation Model Platform for Physical AI*. arXiv:2501.03575.
2. NVIDIA (Ali, A., Bai, J., Bala, M., et al.). (2025/2026). *World Simulation with Video Foundation Models for Physical AI* (Cosmos-Predict2.5 & Cosmos-Transfer2.5). arXiv:2511.00062.
3. NVIDIA Cosmos Team. (2026). *Cosmos 3: Omnimodal World Models for Physical AI*. Technical Report & Open Platform: `https://github.com/NVIDIA/cosmos`.
4. Kim, M.-J., et al. (2026). *Cosmos Policy: Fine-Tuning Video Models for Visuomotor Control and Planning*. arXiv:2601.16163.
5. Lipman, Y., Chen, R. T. Q., Ben-Hamu, H., Nickel, M., & Le, M. (2022). *Flow Matching for Generative Modeling*. ICLR 2023.
6. Cai, T., Li, Y., Geng, Z., Peng, H., Lee, J. D., Chen, D., & Dao, T. (2024). *Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads*. ICML 2024.
