# DreamZero 深度技术解析：14B 自回归视频扩散世界动作模型（WAM）与实时闭环零样本控制

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *World Action Models are Zero-shot Policies*（arXiv:2602.15922，2026-02-17） |
| **开源仓库** | [`dreamzero0/dreamzero`](https://github.com/dreamzero0/dreamzero)（本地：`open_repos/WAM/dreamzero`） |
| **社区热度（2026-12）** | **2,807 Stars** / 253 Forks（开源 WAM 综合热度排名第 1），License: Apache-2.0 |
| **研发机构** | NVIDIA GEAR Lab（Seonghyeon Ye, Yunhao Ge, Kaiyuan Zheng, Yuke Zhu, Linxi "Jim" Fan, Joel Jang 等） |
| **模型底座与规模** | **14B Wan2.1-I2V-14B-480P**（开源仓库后续亦兼容 5B `Wan2.2-TI2V-5B` 底座），冻结 T5 / CLIP / 3D Causal VAE，全量微调 DiT + 状态/动作编码解码器 |
| **范式定位** | **端到端联合式（Joint）自回归块级流匹配 WAM** —— 推理期同时去噪未来视频隐帧与连续动作块，并利用闭环真实观测覆写 KV-Cache |
| **核心贡献** | 1. 提出 14B 自回归 WAM，在**高度异构、非重复（non-repetitive）**机器人数据上实现超过主流 VLA（$\pi_{0.5}$ / GR00T N1.6）**2×+** 的未见任务与环境泛化；<br>2. 利用闭环**真实观测替换 KV-Cache（Ground-Truth KV Replacement）**，根除自回归视频生成的累积误差；<br>3. 提出算法（**DreamZero-Flash 解耦噪声调度**）+ 系统（CFG 并行 + DiT 缓存）+ 底层（`torch.compile` / CUDA Graphs / NVFP4 / TensorRT）全栈加速，实现 **38× 加速**，使 14B 视频扩散模型在 GB200 上达到 **~7 Hz（~150 ms）** 实时闭环控制；<br>4. 仅用 **10–20 分钟跨本体纯视频**（人类或 YAM 机器人）即可使未见任务进度相对提升 **42%+**；仅用 **30 分钟 Play Data** 即可将 AgiBot G1 预训练模型迁移至全新本体 YAM 并保留零样本指令跟随。 |

---

## 1. 问题动机与范式定位

### 1.1 为什么基于 VLM 的 VLA 难以泛化到“未见动作（Unseen Motions）”？

以 OpenVLA、$\pi_0$ / $\pi_{0.5}$、GR00T N1.x 为代表的主流 VLA 模型从静态图文预训练的视觉语言模型（VLM）出发，擅长**语义级泛化**（知道“做什么 / 找什么物体”），但在以下两类场景中存在结构性短板：

1. **缺乏时空物理动力学先验（Spatiotemporal Priors）**：VLM 预训练数据为静态图像-文本对，几乎不包含物理交互如何随时间演化的几何与动力学约束；因此面对训练集中未出现过的新动词/新运动原语（如“解开鞋带”、“熨烫衣服”、“拉小推车”），VLA 往往只能回退到训练集中最高频的 Pick-and-Place 习惯动作。
2. **强依赖高重复度的任务示教数据**：纯动作监督 $\pi(a \mid o, l)$ 是高度稀疏的低维信号，在高度多样、非重复的长程遥操作数据（平均 4.4 分钟/条、包含 42.4 个子任务）上，from-scratch VLA 几乎完全无法收敛（论文中 AgiBot G1 上平均任务进度 $< 1\%$）。

### 1.2 范式定位：联合式（Joint）vs 级联式（Cascaded），推理期想象 vs 训练期辅助

按 World Action Model（WAM）设计光谱的两个核心维度定位 DreamZero：

- **耦合方式：单网络端到端联合建模（Joint WAM），而非两阶段级联（Cascaded WAM）**
  - 级联式路线（如 UniPi、DreamGen+IDM）将策略拆分为独立视频生成器 $p(o_{l:l+H} \mid o_{0:l}, c)$ 与独立逆动力学模型 $p(a_{l:l+H} \mid o_{0:l+H})$，存在模态失配与级联误差放大。
  - DreamZero 在同一个 14B 自回归 DiT 中**联合去噪未来视频隐状态与连续动作块**，将“直接从像素学动作”转化为“继承视频基座的物理预测能力 + 在统一注意力隐空间中学习隐式逆动力学（Implicit IDM）”。
- **推理期预测策略：闭环自回归块级联合预测（Test-Time Joint Imagination + Real-Obs KV Replacement）**
  - 与双向视频扩散 WAM（如 Cosmos Policy、UWM）不同，双向模型在固定长度窗口内处理任务中段（mid-task）时需要下采样视频以对齐语言标注，从而破坏原生 FPS 并损伤视动对齐（Paper Appendix B, Fig. 13）。
  - DreamZero 仅对**视频模态**采用块级因果自回归（Chunk-wise AR），动作在当前块内直接预测而非自回归滚动，并通过 **KV-Cache 真实观测覆写** 截断视频幻觉的误差累积。
  - 与 Fast-WAM / GigaWorld-Policy 等“推理期完全跳过视频去噪”的路线不同，DreamZero 在**基础版**中于推理期完整联合去噪视频与动作，在 **DreamZero-Flash** 变体中则通过**解耦噪声调度**允许视频停留在高噪声态而仅将动作去噪至干净态，从而以最小代价保留推理期视觉动力学条件。

---

## 2. 整体架构拆解

### 2.1 论文原图与宏观能力全景

![DreamZero Overview](../figures/dreamzero/fig1_p1.png)
> *原图来源：Paper Fig. 1, PDF 第 1 页 —— DreamZero 概览：通过联合预测未来视频与连续动作，实现（1）异构非重复数据高效学习、（2）未见任务与未见环境零样本泛化、（3）跨本体纯视频迁移、（4）30 分钟 Play Data 少样本新本体适配。*

![DreamZero Joint Video and Action Prediction](../figures/dreamzero/fig2_p3.png)
> *原图来源：Paper Fig. 2, PDF 第 3 页 —— DreamZero 在完全未见任务（如“Hit the Cymbal”、“Fry vegetables in pan with spatula”）上的联合视频生成与真实机械臂执行高度对齐。*

### 2.2 端到端数据流与推理闭环架构（Mermaid）

```mermaid
flowchart TB
    subgraph Inputs["多模态输入（多视角拼接为单帧）"]
        V_hist["历史/当前多视角 RGB 图像<br/>(exterior_1, exterior_2, wrist)"]
        Lang["自然语言指令 c"]
        Prop["本体状态 q_k<br/>(Joint + Gripper)"]
    end

    subgraph FrozenEnc["冻结预训练编码器（Eval & bf16）"]
        VAE["Wan 3D Causal VAE<br/>(4x8x8 或 Wan2.2 4x16x16)"]
        CLIP["XLM-RoBERTa-Large CLIP<br/>图像编码器 (clip_feas)"]
        T5["umT5-XXL 文本编码器<br/>(prompt_embs, L=512)"]
    end

    subgraph ActionIO["轻量级可训练本体适配模块 (Multi-Embodiment)"]
        StateEnc["State Encoder<br/>CategorySpecificMLP(embodiment_id)"]
        ActEnc["MultiEmbodimentActionEncoder<br/>(W1->concat tau->Swish W2->W3)"]
        ActDec["Action Decoder<br/>CategorySpecificMLP -> v_action"]
    end

    subgraph Backbone["14B 自回归因果 DiT 主干 (CausalWanModel, 40 Layers, 40 Heads)"]
        Patch["3D Patchify (1,2,2) + Causal 3D RoPE<br/>(视频 3D RoPE + 动作/状态 1D RoPE)"]
        Block["CausalWanAttentionBlock x 40<br/>• Self-Attn + Per-GPU KV-Cache (cond / uncond)<br/>• Cross-Attn + CrossAttn-Cache (T5 + CLIP)<br/>• AdaLN-Zero (timestep + timestep_action)"]
        Head["CausalHead -> 视频速度场 v_video"]
    end

    subgraph Exec["异步闭环执行与 KV-Cache 真实观测替换"]
        Sched["双 FlowUniPC 调度器<br/>(支持耦合 / DreamZero-Flash 解耦)"]
        Cache["DiT Caching<br/>(静态 dit_step_mask 或动态余弦相似度跳过)"]
        Robot["机械臂 30Hz/15Hz 执行动作块<br/>(H=48 AgiBot / H=24 DROID)"]
        GT["采集真实观测帧 -> VAE Encode<br/>以 t=0 覆写写入 KV-Cache (消除累积误差)"]
    end

    V_hist --> VAE --> Patch
    V_hist --> CLIP --> Block
    Lang --> T5 --> Block
    Prop --> StateEnc --> Block
    ActEnc --> Block
    Patch --> Block
    Block --> Head --> Sched
    Block --> ActDec --> Sched
    Sched <--> Cache
    Sched -->|"action_pred (Savitzky-Golay 平滑)"| Robot
    Robot --> GT -->|"update_kv_cache=True, t=0"| Block
```

### 2.3 关键架构细节

1. **多视角零改动拼接（Multi-View Frame Concatenation）**：为了最大程度保留 Wan2.1 预训练视频权重，DreamZero **不对 DiT 主干引入多相机跨视角注意力模块**，而是直接将多路相机图像拼接（concat）成单张宽画幅帧输入 3D Causal VAE。
2. **极简增量参数（Minimal Embodiment Modules）**：仅在冻结的 T5 / CLIP / VAE 与 14B Wan2.1 DiT 之外新增三个轻量级、按 `embodiment_id` 索引权重槽的模块（`CategorySpecificLinear` / `CategorySpecificMLP`）：状态编码器、带正弦时间步编码的 `MultiEmbodimentActionEncoder`、以及动作速度场解码器。
3. **仅视频流维持 KV-Cache（Video-Only Autoregression）**：动作块与本体状态作为当前块的局部寄存器 token（`action_register_length = num_action_per_block + num_state_per_block`）参与当前块注意力计算，但**不写入跨块 KV-Cache**；跨块状态由真实视频隐帧（Chunk size $K = 2$ latent frames，对应 AgiBot 5 FPS 视频与 30 Hz 动作下的 $H = 48$ 步 = 1.6 s；DROID 15 Hz 动作下 $H = 24$ 步 = 1.6 s）承载，避免闭环动作预测的误差向后传递。

---

## 3. 核心算法与数学公式

### 3.1 联合概率分解：从“直接策略”转向“视频预测 + 隐式 IDM”

给定语言指令 $c$、当前本体状态 $q_l$ 以及历史至当前视觉观测 $o_{0:l}$，DreamZero 对未来长度为 $H$ 的视觉轨迹与动作块建立联合条件分布（Paper Eq. 1）：

$$\pi_\theta\bigl(o_{l:l+H},\, a_{l:l+H} \mid o_{0:l},\, c,\, q_l\bigr) = \underbrace{\pi_\theta\bigl(o_{l:l+H} \mid o_{0:l},\, c,\, q_l\bigr)}_{\text{Autoregressive Video Prediction}} \cdot \underbrace{\pi_\theta\bigl(a_{l:l+H} \mid o_{0:l+H},\, q_l\bigr)}_{\text{Implicit Inverse Dynamics Model (IDM)}}$$

与级联模型用两个独立参数网络不同，DreamZero 使用单一参数集 $\theta$ 端到端联合拟合两项，使动作预测隐式对齐视觉未来演化。

### 3.2 块级 Teacher-Forcing 流匹配（Chunk-wise Flow Matching）

将一条轨迹划分为 $M$ 个块（默认 $M=4$，每块包含 $K=2$ 个 VAE 隐帧，对应第 0 帧干净条件 $C_0$ 与后续块 $k=1,\dots,M$）。设第 $k$ 块的干净视频隐变量为 $z_1^k$、干净动作块为 $a_1^k$，高斯噪声为 $z_0^k, a_0^k \sim \mathcal{N}(0, I)$。在流匹配时间步 $t_k \in [0, 1]$ 处线性插值得到加噪样本：

$$z_{t_k}^k = t_k z_1^k + (1 - t_k) z_0^k, \qquad a_{t_k}^k = t_k a_1^k + (1 - t_k) a_0^k$$

对应目标速度场（velocity target）为：

$$v^k := \bigl[\, z_1^k - z_0^k,\; a_1^k - a_0^k \,\bigr]$$

在 Teacher Forcing 范式下，第 $k$ 块噪声视频 $Z_k$ 与噪声动作 $Y_k$ 仅能关注**干净的历史观测块** $C_{0:k-1}$ 以及当前块内部的 $(Z_k, Y_k, q_k)$，单次前向即可并行计算整条轨迹的流匹配损失：

$$\mathcal{L}_{\text{DreamZero}}(\theta) = \mathbb{E}\left[ \sum_{k=1}^{M} w(t_k)\,\Bigl( \bigl\| v_\theta^{\text{vid}}(z_{t_k}^k, a_{t_k}^k, t_k \mid C_{0:k-1}, c, q_k) - (z_1^k - z_0^k) \bigr\|_2^2 + \mathbb{I}_{\text{real}} \cdot \bigl\| m_a \odot \bigl(v_\theta^{\text{act}}(\cdot) - (a_1^k - a_0^k)\bigr) \bigr\|_2^2 \Bigr) \right]$$

其中 $w(t_k) > 0$ 为 `FlowMatchScheduler.training_weight` 给出的时间步权重，$m_a$ 为多本体有效动作维度掩码（`action_mask`），$\mathbb{I}_{\text{real}}$（代码中的 `has_real_action`）使得无动作的纯视频数据（人类第一视角或跨本体机器人视频）可以无缝混训并自动置零动作损失。

### 3.3 Teacher-Forcing 训练与闭环推理的注意力掩码机制

根据 Paper Appendix C (Fig. 14) 与 `CausalWanSelfAttention` 源码，序列由干净条件块 $C_0, C_1, C_2$、加噪视频块 $Z_1, Z_2, Z_3$、加噪动作块 $Y_1, Y_2, Y_3$ 与本体状态块 $S_1, S_2, S_3$ 组成，其可见性规则如下：

| Query 类型 | 允许 Attend 的 Key/Value 范围 | 工程意义 |
|---|---|---|
| 干净首帧 $C_0$ | 仅 $C_0$ 自身 | 初始条件帧独立编码 |
| 干净历史块 $C_i$ | $C_0$ + 历史滑窗内干净块 $C_{\le i}$ | 模拟推理时真实观测不断写入 KV-Cache |
| 加噪视频块 $Z_i$ | 干净历史 $C_{0:i-1}$ + 当前 $Z_i$ + 当前 $Y_i$ + 当前 $S_i$ | Teacher Forcing：基于干净历史预测当前块视觉演化，同时与动作块双向耦合 |
| 加噪动作块 $Y_i$ | 干净历史 $C_{0:i-1}$ + 当前 $Z_i$ + 当前 $Y_i$ + 当前 $S_i$ | 隐式 IDM：结合历史记忆与当前正在去噪的未来视频块解码连续动作 |
| 本体状态块 $S_i$ | 仅当前块 $S_i$ 自身 | 防止状态 token 泄露未来或污染历史缓存 |

### 3.4 DreamZero-Flash：解耦噪声调度（Decoupled Noise Schedules）

标准 DreamZero 令视频与动作共享同一均匀分布时间步 $t_k^{\text{video}} = t_k^{\text{action}} \sim \mathcal{U}(0, 1)$，以加快前期收敛；但当推理强行压至 1–4 步时，视频隐帧仍有较强残留噪声，导致训推分布失配。

**DreamZero-Flash** 在主训练完成后引入解耦微调阶段：
- **视频时间步偏向高噪声区**：采样 $\eta \sim \text{Beta}(\alpha, \beta)$（$\alpha > \beta$，论文取 $\text{Beta}(7, 1)$，代码默认配置 `video_noise_beta_alpha=3.0, beta=1.0` 可调），令 $t_k^{\text{video}} = 1 - \eta$，从而使视频噪声水平期望偏高（$\text{Beta}(7, 1)$ 对应 $\mathbb{E}[t_k^{\text{video}}] = 0.125$）；
- **动作时间步保持独立均匀分布**：$t_k^{\text{action}} \sim \mathcal{U}(0, 1)$；
- **推理期解耦去噪**：动作始终沿标准 schedule 从 $1000 \to 0$ 完全去噪，而视频 schedule 可截断停在较高噪声水平（代码参数 `video_inference_final_noise=0.8`），使单步去噪（1-step）在 Table Bussing 上从直接降步的 52% 恢复到 **74%**（延迟 350 ms $\to$ 150 ms）。

### 3.5 38× 全栈实时加速栈与动作平滑

从朴素单卡 14B 模型的 **5.7 秒/块** 降至 GB200 上 **~150 ms/块（~7 Hz）**：
1. **异步闭环执行（Async Execution）**：机械臂在 30 Hz 下执行 48 步（1.6 s）当前块时，后台并发推理下一块，将延迟约束从“动作前必须算完”放松为“远小于块执行时长（$<200$ ms）”。
2. **CFG 并行（2-GPU Inference Parallelism）**：将 Classifier-Free Guidance 的条件（cond）与无条件（uncond）两路前向拆分到 2 张 GPU 上通过 `dist.batch_isend_irecv` 交换预测，单步耗时降低 **47%**。
3. **DiT 速度场缓存（DiT Caching）**：利用流匹配相邻步速度场的方向一致性，支持静态跳过掩码 `dit_step_mask` 或基于相邻步余弦相似度（`>0.95` 跳过 4 步，`>0.93` 跳过 2 步）的动态跳过，将有效 DiT 步数从 16 步压至 4–8 步。
4. **底层优化**：`torch.compile(mode="reduce-overhead")` + CUDA Graphs、cuDNN Attention 后端、GPU 侧 Scheduler、Blackwell NVFP4 权重/激活量化（QKV/Softmax 保持 FP8，非线性保持 FP16）及 TensorRT 引擎（`trt_engine`）。
5. **Savitzky-Golay 动作块平滑**：先 2× 上采样，经 Savitzky-Golay 滤波抑制高频抖动后再下采样回原始频率。

---

## 4. 源码深度剖析

### 4.1 本地仓库真实目录结构（`open_repos/WAM/dreamzero/`）

```text
open_repos/WAM/dreamzero/
├── socket_test_optimized_AR.py               # 分布式 WebSocket 推理服务端 (Rank 0 接请求 + Worker 循环)
├── test_client_AR.py                         # 推理客户端测试脚本
├── eval_utils/
│   ├── policy_server.py / policy_client.py   # RoboArena 协议 WebSocket 封装
│   ├── run_sim_eval.py                       # DROID / PolaRiS 仿真评测入口
│   └── serve_dreamzero_wan22.py              # Wan2.2-TI2V-5B 底座推理服务
├── groot/control/tensorrt_utils.py           # TensorRT 14B AR 引擎加载工具
├── groot/vla/model/dreamzero/
│   ├── base_vla.py                           # DreamZero 顶层封装
│   ├── action_head/
│   │   └── wan_flow_matching_action_tf.py    # [核心] WANPolicyHead: 训练 forward / 推理 lazy_joint_video_action / DiT Cache / CFG 并行
│   └── modules/
│       ├── wan_video_dit_action_casual_chunk.py  # [核心] CausalWanModel / CausalWanSelfAttention / MultiEmbodimentActionEncoder
│       ├── flow_match_scheduler.py           # 训练流匹配调度器
│       ├── flow_unipc_multistep_scheduler.py # 推理 FlowUniPC 调度器
│       ├── wan_video_vae.py                  # Wan2.1 (16ch) & Wan2.2 VAE38 (48ch, 16x)
│       ├── wan_video_text_encoder.py         # umT5-XXL 文本编码器
│       ├── wan_video_image_encoder.py        # OpenCLIP ViT-H/14 图像编码器
│       └── cudnn_attention.py / attention.py # cuDNN / FlashAttn 注意力实现
└── scripts/
    ├── train/droid_training_full_finetune*.sh / agibot_training.sh / yam_training.sh
    └── inference/build_trt_engine.py         # TensorRT 引擎构建脚本
```

### 4.2 核心类与方法链路追踪

#### (1) 训练前向链路：`WANPolicyHead.forward()`
位于 `groot/vla/model/dreamzero/action_head/wan_flow_matching_action_tf.py`：
1. **视频与文本编码**：将输入 `videos`（`b t h w c` $\to$ `b c t h w`）归一化到 `[-1, 1]`，调用 `encode_prompt()`（umT5-XXL）、`encode_video()`（冻结 3D VAE，支持 Tiled 编码）与 `encode_image()`（首帧 CLIP + 首帧 Mask 拼接 `ys`）。
2. **三种噪声采样模式切换**：
   - `STANDARD`：视频与动作块共享均匀时间步 `timestep_id`（块内每帧广播同一 `timestep_id_block[:, :, 0:1]`）；
   - `HIGH_NOISE_EMPHASIS`：视频与动作同时用 `Beta(high_noise_beta_alpha, 1.0)` 偏向高噪声；
   - `DECOUPLED`（DreamZero-Flash）：视频由 `video_beta_dist` 采高噪声时间步，动作由 `torch.randint(0, 1000, ...)` 独立均匀采样。
3. **块级 Teacher-Forcing DiT 前向**：调用 `self.model(noisy_latents, ..., clean_x=latents)`（即 `CausalWanModel.forward`），内部在 `CausalWanSelfAttention` 中分别调用：
   - `_process_clean_image_only()`：干净历史帧的块因果自注意力；
   - `_process_noisy_image_blocks()`：第 $i$ 块噪声视频 attend 到 `clean_image[:clean_end] + noisy_image[i] + noisy_action[i] + noisy_state[i]`；
   - `_process_noisy_action_blocks()`：第 $i$ 块噪声动作 attend 到相同上下文；
   - `_process_state_blocks()`：状态块仅做块内自注意力。
4. **加权联合损失**：`dynamics_loss_per_sample * training_weight(timestep)` 与 `action_loss_per_sample * action_mask * has_real_action[:, None] * training_weight(timestep_action)` 求和；若样本无动作（`actions.numel() == 0`），自动退化为纯视频世界模型损失。

#### (2) 闭环推理与 KV-Cache 真实观测替换：`WANPolicyHead.lazy_joint_video_action()`
位于 `wan_flow_matching_action_tf.py`：
1. **指令/重置检测**：当 `self.language` 变化、单帧重置（`videos.shape[2] == 1`）或达到滑窗上限 `self.current_start_frame >= self.model.local_attn_size` 时，清零 `current_start_frame` 并通过 `_create_kv_caches()` / `_create_crossattn_caches()` 重建 40 层 Per-GPU KV-Cache。
2. **真实观测写回 KV-Cache（防累积误差核心）**：
   - 首步（`current_start_frame == 0`）：将首帧干净隐特征以 **`timestep = 0`、`update_kv_cache = True`** 送入 `_run_diffusion_steps()`，写入第 0 帧 KV-Cache；
   - 后续每步（`current_start_frame != 1`）：将机械臂刚执行完动作块后采集到的**真实视频帧**经 VAE 编码为 `current_ref_latents`，同样以 **`timestep = 0`、`update_kv_cache = True`** 调用 `_run_diffusion_steps()`，**覆写/追加至对应槽位的 KV-Cache**。
3. **双调度器去噪与 DiT Caching**：
   - 创建独立的 `sample_scheduler`（视频）与 `sample_scheduler_action`（动作），均为 `FlowUniPCMultistepScheduler`；开启 `decouple_inference_noise` 时将视频 `sigmas` 重映射到 `[sigma_max, video_inference_final_noise]`。
   - 在每步去噪循环中调用 `should_run_model(index, current_timestep, prev_predictions)`：静态模式查表 `self.dit_step_mask`（如 8 步掩码 `[T,T,T,F,F,F,T,F,F,F,T,F,F,T,T,T]`），动态模式计算前后两步速度场余弦相似度，超过 `0.95` / `0.93` 时直接复用缓存速度场 `prev_predictions[-1]` 并设置 `skip_countdown = 4 / 2`。
   - 需要运行 DiT 时，在 `_run_diffusion_steps()` 中当 `update_kv_cache=False` 且存在 `self.trt_engine` 时优先走 TensorRT 引擎；在 2-GPU CFG 并行（`self.ip_size == 2`）下，Rank 0 仅算正提示词、Rank 1 仅算负提示词，并通过 `_exchange_predictions()` 中的 `dist.batch_isend_irecv` 双向同步结果。

#### (3) 分布式 WebSocket 推理服务：`socket_test_optimized_AR.py`
- `ARDroidRoboarenaPolicy` 负责将 RoboArena 的单帧字典（`observation/exterior_image_0_left` 等）累积为 `FRAMES_PER_CHUNK = 4` 帧的多视角张量，首次调用用 1 帧、后续每次取最近 4 帧（不足则前端补齐）。
- `WebsocketPolicyServer` 采用 **Rank 0 接管 WebSocket + Worker 循环** 架构：Rank 0 收到观测后先通过 `self._signal_group` 广播控制信号（`0=继续, 1=退出, 2=空闲`），再将 `pickle.dumps(obs)` 的字节大小与内容广播给所有 Worker，随后所有 Rank 在 `dist.barrier()` 同步执行 `self._policy.lazy_joint_forward_causal(batch)`，从而在无需阻塞式 RPC 的前提下透明实现多卡 CFG 并行。

---

## 5. 实验结果与关键消融

### 5.1 基准口径警示：Task Progress vs Success Rate 的关键区分

阅读 DreamZero 论文数据时必须严格区分 **Average Task Progress（部分完成进度分，0–100%）** 与 **Average Success Rate（完整任务成功率，0–100%）**：
- **AgiBot G1** 主实验（Fig. 8/9/10）汇报的是 **Average Task Progress**（如衬衫折叠按 5 阶段计分、装水果按 10 个计分、清理桌面按 10 件计分），所有评测均在**异地未见环境 + 未见物体**下进行（80 rollouts/模型）。
- **DROID-Franka** 主实验（Fig. 8/9，20 Seen + 20 Unseen 任务 × 2 rollouts = 80 rollouts）同时汇报了 **Task Progress** 与 **Success Rate**，可以清楚看到两者落差：在未见任务上，Task Progress 为 **49%**，而严格完整成功率（Success Rate）为 **22.5%**——这说明零样本泛化已显著超越 VLA，但离工业级“一次全对”仍有相当距离。

### 5.2 主实验：异构数据学习与零样本未见任务泛化（Paper Fig. 8 & Fig. 9）

| 模型与初始化 | AgiBot Seen (Progress) | AgiBot Unseen (Progress) | DROID Seen (Prog / SR) | DROID Unseen (Prog / SR) | AgiBot Post-Train 3任务均值 (Progress) |
|---|---:|---:|---:|---:|---:|
| GR00T N1.6 (From Scratch) | 0.6% | 0.7% | — | — | 9.8% |
| GR00T N1.6 (Pretrained) | 8.4% | 5.0% | 62% / 42% | 31% / 12.5% | 53.3% |
| $\pi_{0.5}$ (From Scratch) | 0.0% | 0.0% | — | — | 0.5% |
| $\pi_{0.5}$ (Pretrained) | 27.4% | 16.3% | 69% / 42% | 33% / 7.5% | 79.8% |
| **DreamZero (From Scratch, 仅单本体数据)** | **62.2%** | **39.5%** | **82% / 75%** | **49% / 22.5%** | **90.5%** |

*注：AgiBot Seen 细分（DreamZero vs 最佳 Pretrained VLA $\pi_{0.5}$）：PnP-Easy **93.8% vs 52.1%**、PnP-Hard **48.4% vs 22.7%**、Contact-Rich（叠衣/叠裤/叠衣堆）**49.0% vs 9.2%**；Post-Train 3 任务（未见环境）：Shirt Folding 92.5%、Fruit Packing 96.0%、Table Bussing 83.0%。*

### 5.3 跨本体迁移、DreamZero-Flash 与核心消融（Paper Tables 1–4）

1. **跨本体纯视频迁移（Paper Table 2，9 个 AgiBot 未见任务，仅 72 条纯视频）**：
   - 基线 DreamZero：**38.3% ± 7.6%**
   - + 12 分钟人类第一视角纯视频共训：**54.3% ± 10.4%**（相对提升 **+41.8%**）
   - + 20 分钟 YAM 双臂机器人纯视频共训：**55.4% ± 9.5%**（相对提升 **+44.6%**）
2. **DreamZero-Flash 单步去噪（Paper Table 3，Table Bussing）**：
   - DreamZero (4 步)：**83% ± 6.1%**（350 ms，1.0×）
   - DreamZero (直接降为 1 步)：**52% ± 10.2%**（150 ms，2.33×，掉点 31 pp）
   - **DreamZero-Flash (1 步)**：**74% ± 10.1%**（150 ms，2.33×，挽回绝大部分性能）
3. **推理全栈加速拆解（Paper Table 1，相对单卡基线 5.7 s）**：
   - H100：Baseline 1× $\to$ +CFG 并行 1.9× $\to$ +DiT Cache 5.5× $\to$ +Compile/CUDA Graph 8.9× $\to$ +Kernel/Scheduler 9.6×；
   - GB200：Baseline 1.1× $\to$ +CFG 1.8× $\to$ +DiT Cache 5.4× $\to$ +Compile/Graph 10.9× $\to$ +Kernel 14.8× $\to$ +NVFP4 16.6× $\to$ **+DreamZero-Flash 38×（~150 ms）**。
4. **数据多样性 / 模型规模 / 架构消融（Paper Table 4，50K steps, BS=32, PnP-Easy）**：
   - **数据多样性**：同为 500 h，非重复多样数据 **50% ± 6.3%** vs 70 任务重复示教 **33% ± 4.2%**（证明 WAM 隐式 IDM 受益于动作覆盖广度而非单一任务重复）；
   - **模型规模缩放**：DreamZero 5B (**21%**) $\to$ 14B (**50%**)，缩放收益明确；而同等规模的 VLA 5B / 14B 在异构数据上均为 **0%**；
   - **AR vs 双向（BD）**：两者进度均为 50%，但 AR 方差更小（±6.3% vs ±14.4%）、动作更平滑且借助 KV-Cache 推理快 **3–4×**。

---

## 6. 同类 WAM 横向对比

| 模型 | 核心底座与参数量 | 耦合范式与注意力结构 | 推理期是否去噪视频 | 历史记忆 / 闭环纠偏 | 推理延迟 / 控制频率 | 核心优势与代表指标 |
|---|---|---|---|---|---|---|
| **DreamZero** (NVIDIA, 2026-02) | Wan2.1-I2V-**14B**（亦支持 Wan2.2-5B） | 单 DiT 联合流匹配 + 块级因果 AR（仅视频进 Cache） | 是（Flash 版视频可停在高噪态） | 真实观测帧 $t=0$ 覆写 KV-Cache | GB200 ~150 ms (~7 Hz)；H100 ~0.6–3 s | 异构非重复数据零样本泛化（DROID Seen SR 75%、Unseen Prog 49%） |
| **LingBot-VA** (Robbyant, 2026-01) | Wan2.2-**5B** (+350M Action MoT) | 因果 AR 扩散 + 交错视频-动作序列（开源为共享主干） | 是（部分去噪至 $s=0.6$） | 真实观测+动作写回 Cache + FDM 异步对齐 | 异步并行隐藏延迟（2× 提速） | 长程与精密双臂操作（RoboTwin Easy 92.9%、LIBERO 98.5%） |
| **Fast-WAM** (Tsinghua, 2026-03) | Wan2.2-TI2V-5B + VLM (Qwen2.5-VL) | MoT 双专家 + 结构化单向隔离掩码 | **否（推理完全跳过视频生成）** | 仅看当前观测（无跨块视频缓存） | **190 ms**（单卡 H100/A100 级，4×+ 加速） | 证明“训练期视频监督是主要增益源”，低延迟高吞吐 |
| **Cosmos Policy** (NVlabs, 2026-01) | Cosmos-Predict2-**2B** | 单 DiT 零架构改动 + 隐帧注入（动作/状态/价值全作隐帧） | 是（一步生成动作+未来+价值） | 单步 Markov 帧序列 | 单次约 0.9 s（H100，49 帧级或短序列） | 零结构魔改 + 内生 Value Head 支持 Best-of-N 规划 |
| **UWM** (UW/TRI, 2025-04) | 自建统一 DiT（~百 M 级） | 独立双时间步 $(t_v, t_a)$ 统一双向扩散 | 可切换（Policy / FD / IDM / Video） | 无长时 KV-Cache | 轻量化高频控制 | 一模型四用，通过 $t_a=1$ 噪声掩码无缝吸收无动作人类视频 |
| **GR00T 2 / Turbo** (NVIDIA, 2026-11) | Cosmos-Predict2.5-**2B**（Turbo 配 Wan2.2 16× VAE） | 单 DiT 联合视频-动作流匹配 + 每本体小动作头 | 是（Turbo 高压缩隐空间） | 最近 0.8 s 三路视频上下文 | **124 ms**（Unitree G1 板载 Jetson Thor） | 402k h 人类视频预训练，5 条示教微调 30 min 达 95% |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 核心局限性
1. **算力与显存门槛极高**：14B DiT + 40 层 KV-Cache + 2-GPU CFG 并行，论文的 7 Hz（~150 ms）依赖 Blackwell GB200 + NVFP4 量化 + Flash 单步微调；在普通 H100 上开启 DiT Cache 仍需 ~0.6–3 s，难以直接上机载边缘芯片。
2. **错误上限受制于视频生成质量**：论文多次观察到“策略几乎忠实执行了预测视频里的动作”，大部分失败源自视频幻觉（如物体穿模或抓取点偏移），而非动作头失准。
3. **亚厘米级精密操作与长时记忆窗口受限**：以多样性优先的预训练缺乏高密度精密示教，插钥匙等精细任务仍弱；且 KV-Cache 受 `local_attn_size` 截断，超长程记忆与高层语义推理（System 2）仍需外接 Reasoner。
4. **评测方差与口径**：DROID 仅每任务 2 条 rollout，且零样本未见任务严格成功率（22.5%）仍远低于部分进度分（49%）。

### 7.2 工程实践启示
- **数据采集范式转换**：面向 WAM 预训练时，**应优先扩大场景、物体与动词多样性（非重复 Play / 广域遥操）**，而非把相同小时数堆在少数固定任务的机械重复上。
- **全量微调优于 LoRA**：论文脚注明确指出在视频扩散主干上做 LoRA 效果次优，新本体适配若显存允许应优先全量微调 DiT + 动作/状态模块（同时冻结 T5/CLIP/VAE）。
- **训推噪声对齐是低步数部署关键**：若想把扩散步数压到 1–4 步，切忌直接截断推理步数，务必采用 DreamZero-Flash 的高噪视频 + 均匀动作解耦微调。

### 7.3 参考文献
1. Ye, S., Ge, Y., Zheng, K., Gao, S., Yu, S., et al. (2026). *World Action Models are Zero-shot Policies* (DreamZero). arXiv:2602.15922.
2. Team Wan (2025). *Wan: Open and Advanced Large-Scale Video Generative Models*. arXiv:2503.20314.
3. Lipman, Y., Chen, R. T. Q., Ben-Hamu, H., Nickel, M., & Le, M. (2023). *Flow Matching for Generative Modeling*. ICLR 2023.
4. Khazatsky, A., et al. (2024). *DROID: A Large-Scale In-The-Wild Robot Manipulation Dataset*. RSS 2024.
5. Physical Intelligence (2025). *$\pi_{0.5}$: a Vision-Language-Action Model with Open-World Generalization*. arXiv:2504.16054.
6. Bjorck, J., et al. (2025). *GR00T N1: An Open Foundation Model for Generalist Humanoid Robots*. arXiv:2503.14734.
