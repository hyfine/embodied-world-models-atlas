# LingBot-World & Matrix-Game (2.0 / 3.0) 深度解析：开源实时流式交互视频世界模型与长时记忆架构

---

## 0. 核心信息卡片

| 维度 | LingBot-World | Matrix-Game 系列（2.0 → 3.0 → 4.0） |
|---|---|---|
| **代表论文** | *Advancing Open-source World Models*（arXiv:2601.20540，2026-01-28） | Matrix-Game 2.0（arXiv:2508.13009，2025-08）；**Matrix-Game 3.0**: *Real-Time and Streaming Interactive World Model with Long-Horizon Memory*（arXiv:2604.08995，2026-04 / v3: 2026-09） |
| **作者与机构** | Robbyant Team（蚂蚁灵波 / Ant Group） | Skywork AI（昆仑万维） |
| **开源仓库与热度** | [`Robbyant/lingbot-world`](https://github.com/Robbyant/lingbot-world)（Apache-2.0），**4,602 Stars / 415 Forks**（2026-12） | [`SkyworkAI/Matrix-Game`](https://github.com/SkyworkAI/Matrix-Game)（MIT / v4 Apache-2.0），**3,040 Stars / 318 Forks**（2026-12） |
| **本地路径** | 源码：`open_repos/WM/lingbot-world/`；PDF：`papers/WM-3/260128_LingBot-World_...pdf` | 源码：`open_repos/WM/Matrix-Game/`（含 v1–v4）；PDF：`papers/WM-3/260410_Matrix-Game-3.0_...pdf` & `250818_Matrix-Game 2.0_...pdf` |
| **底座与规模** | **Wan2.2-I2V-A14B MoE（总 28B，双 14B 高/低噪专家，单步激活 14B）**；Fast 版因果蒸馏 | Matrix-Game 2.0（1.3B 因果流式，25 FPS）；**Matrix-Game 3.0**（**Wan2.2-TI2V-5B** 实时版 + **2×14B MoE 28B** 高质版）；4.0 迈向引擎联合神经渲染 |
| **核心里程碑** | ① 开源通用开放域实时交互世界模型（**480p 16 FPS，延迟 <1s**，支持 720p 与**长达 10 分钟**连贯生成）；② 涌现无需显式 3D 的 **60 秒级空间记忆**与 Promptable 世界事件；③ Plücker 射线自适应归一化注入动作/相机控制 | ① **720p @ 40 FPS** 超实时流式生成（5B 模型，8+1 异步 GPU + INT8 + MG-LightVAE + GPU 检索）；② **显式相机感知 FOV 重叠记忆检索 + 共享误差缓冲（Error Buffer）自纠错**；③ **双向多段自回归 DMD 蒸馏**对齐训练-推理分布 |

---

## 1. 问题动机与范式定位

### 1.1 打破“画质—长时记忆—实时交互”不可能三角
随着 Google DeepMind 的 Genie 3 展示出 720p/24FPS 与分钟级场景记忆，开源社区面临三大核心壁垒：
1. **双向视频扩散模型无法实时流式交互**：Wan2.1/2.2、HunyuanVideo 等基础视频模型采用全局双向注意力 + 30–50 步采样，只能离线生成 5 秒短视频，无法响应玩家/智能体逐帧输入的键盘与鼠标控制；
2. **自回归展开的灾难性遗忘与暴露偏差（Exposure Bias）**：强行将视频模型改为滑动窗口因果生成后，不仅几秒后即忘记转身离开的场景，而且细微预测误差会沿自回归链条指数放大，导致画面色彩崩坏与几何扭曲；
3. **高质量“视频-位姿-动作-文本”四元组交互数据极度稀缺**。

### 1.2 两条开源巅峰路径的异同与共振
**LingBot-World** 与 **Matrix-Game 2.0/3.0** 共同奠定了 2026 年开源实时交互视频世界模型的工程范式，二者均以 **Wan2.2 视频扩散基座** 为起点，以 **多源数据引擎（UE5 合成 + 实机游戏录制 + 真实世界视频）** 为燃料，以 **分布匹配蒸馏（DMD / Self-Forcing）** 为实时引擎，但在“长时记忆架构”上走了极具互补性的两条技术路线：
- **LingBot-World（隐式涌现记忆 + 因果块注意力）**：在 Middle-Training 阶段直接将双专家 28B MoE 渐进式拉长至 **60 秒序列训练**，靠超长全局自注意力让空间记忆自然**涌现**（无需显式 3D 重建）；随后在 Post-Training 将高噪专家改编为 **Block-Causal + KV-Cache + Sink Token** 的实时流式学生，并通过 **DMD + 对抗判别器（GAN Head）** 弥补高/低噪专家合一后的细节损失；
- **Matrix-Game 3.0（显式相机 FOV 记忆检索 + 双向段自回归 + 系统级极速部署）**：在 Matrix-Game 2.0（纯因果 Self-Forcing 25FPS）基础上，针对长程遗忘引入 **Camera-Aware GPU 视锥重叠记忆检索** 与 **共享误差缓冲（Error Buffer）注入**，在 **同一 DiT 自注意力空间内联合处理 `[检索记忆帧, 近期历史帧, 当前加噪帧]`**，再以**多段自生成双向 DMD 蒸馏 + 注意力层 INT8 量化 + 75% 剪枝 MG-LightVAE** 将 720p 吞吐推至惊人的 **40 FPS**。

---

## 2. 整体架构拆解

### 2.1 LingBot-World 三阶段演进与 Plücker 动作注入架构

![LingBot-World 开放域实时交互仿真](../figures/lingbot_world/fig1_p1.png)
*原图来源：Paper Fig. 1, PDF 第 1 页（LingBot-World 在写实风景、科学可视化、二次元卡通等跨域环境中响应 WASD 交互控制的分钟级仿真示例）*

![LingBot-World 游戏与 UE 合成数据采集引擎](../figures/lingbot_world/fig2_p3.png)
*原图来源：Paper Fig. 2, PDF 第 3 页（LingBot-World 同步采集视频流、用户控制动作与相机外参/内参的混合数据获取系统）*

LingBot-World 的三阶段构建流程（Paper Fig. 4–6）：
1. **Stage I（Pre-training）**：以 **Wan2.2-I2V-A14B（双 14B 专家 MoE，总 28B）** 提供强视觉与物体恒常性先验（高噪专家负责早期全局布局，低噪专家负责后期高频纹理）；
2. **Stage II（Middle-Training — 世界知识与长时记忆注入）**：
   - 保持双向注意力，采用 **5s → 60s 渐进式课程学习** 并随视频时长递增 Flow Shift（强化高噪步对全局结构的锁定），依托 **FSDP2 + Ulysses Context Parallelism** 突破分钟级显存墙；
   - **动作/相机控制注入**：将 6-DoF 相机位姿（或由 `wasd_ijkl_to_c2ws.py` 转换的键盘轨迹）经 **Plücker Encoder** 映射为逐像素射线嵌入，在每个 DiT Block 内经**自适应归一化（Scale & Shift）**直接调制视频潜特征；
   - **三级分层标注（Hierarchical Captioning）**：全局叙事标注 + 场景静态标注 + 逐 5 秒时间戳事件标注，赋予模型“Promptable World Event（文本触发烟花、闪电、昼夜/季节切换）”能力；
3. **Stage III（Post-Training — 实时因果交互蒸馏 `LingBot-World-Fast`）**：
   - 从高噪专家初始化单个 14B 因果学生，将注意力替换为 **Block-Causal Attention + KV-Cache + Attention Sink**（按块逐段生成，块内双向、块间因果）；
   - 先用少量选定离散时间步 + $t=0$ 干净帧监督做 Diffusion Forcing 因果适配，再以 28B MoE 双向教师作 `real score` 执行 **4 步 DMD 蒸馏**，并在 `fake score` 特征上外挂**跨注意力 GAN 判别头**消除长程漂移与画质退化。

### 2.2 Matrix-Game 3.0 显式记忆检索 + 误差自纠错 + 720p@40FPS 全栈架构

![Matrix-Game 3.0 长时记忆与 40FPS 实时生成总览](../figures/matrix_game_3/fig1_p1.png)
*原图来源：Paper Fig. 1, PDF 第 1 页（Matrix-Game 3.0 实现长达分钟级的场景重访空间记忆一致性与高达 40 FPS 的实时交互渲染）*

![Matrix-Game 3.0 数据-训练-加速协同设计](../figures/matrix_game_3/fig2_p3.png)
*原图来源：Paper Fig. 2, PDF 第 3 页（Matrix-Game 3.0 涵盖 UE5 合成/AAA 游戏录制/真实视频数据引擎、带 Error Buffer 与记忆检索的 DiT 训练，以及少步蒸馏+量化+剪枝部署的完整框架）*

Matrix-Game 3.0 围绕 **Wan2.2-TI2V-5B**（前 15 个 DiT Block 嵌入双分支 `ActionModule`：鼠标连续控制走 Self-Attention、键盘离散控制走 Cross-Attention）与 28B 扩展版构建四大创新：
1. **统一自注意力联合记忆建模**：放弃易不稳的 MoC 路由与收敛慢的外部记忆 Cross-Attention，直接将 **`[5 帧检索记忆潜特征 (含首帧 Sink), 4 帧近期历史潜特征, 10 帧当前加噪目标潜特征]`** 拼接送入同一 DiT 自注意力空间，并附带目标帧相对记忆帧的 **相对 Plücker 几何编码** 以及源自 LoL 的 **Multi-Head RoPE 频基扰动（$\sigma_\theta=0.8$）** 防长程外推退化；
2. **GPU 采样近似视锥重叠检索（Camera-Aware Memory Retrieval）**：取代昂贵的 CPU 精确 3D 视锥交体积计算，在 GPU 上并行蒙特卡洛采样视锥重叠度，直接决定能否跑上 40 FPS；
3. **共享误差缓冲自纠错（Shared Error Buffer，源自 SVI）**：训练期持续收集模型预测流推算出的 $x_0$ 残差 $\delta = \hat{z}_i - z_i$ 存入缓冲池 $\mathcal{E}$，并以随机系数注入到**近期历史帧与检索记忆帧**中，教会模型在长程推理中主动自我纠偏；
4. **多段自生成双向 DMD 蒸馏 + 8+1 异步部署**：学生在多段滚动中自己生成历史与在线更新记忆库，随机截断末段交由教师和评论网络算逆向 KL 梯度，彻底消除单段蒸馏的暴露偏差。

```mermaid
flowchart TB
    subgraph Shared["共同基座与数据燃料"]
        Data["多源四元组数据引擎 (Video + Pose + Action + Prompt)<br/>UE5 自动探索渲染 + AAA 游戏帧同步录制 + 真实世界视频 + VLM 标注"]
        Wan["Wan2.2 视频扩散基座 (Causal 3D VAE + DiT)"]
    end

    subgraph LingBot["路线 A: LingBot-World (隐式涌现记忆 + 因果流式)"]
        L1["28B 双专家 MoE 双向训练<br/>5s→60s 渐进长序列 + Plücker AdaLN"]
        L2["14B Block-Causal 学生 + KV-Cache/Sink<br/>DMD 蒸馏 + Fake-Score GAN 判别头"]
        L3["480p @ 16 FPS (<1s 延迟)<br/>隐式 60s 记忆 & 10 分钟连贯展开"]
        L1 --> L2 --> L3
    end

    subgraph MG3["路线 B: Matrix-Game 3.0 (显式 FOV 记忆检索 + 极速部署)"]
        M1["5B/28B 交互基座 (鼠标 SA + 键盘 CA)<br/>共享 Error Buffer 注入自纠错"]
        M2["GPU FOV 视锥重叠检索 5 帧记忆 + 相对 Plücker<br/>统一自注意力联合处理 [记忆 | 历史 | 当前]"]
        M3["多段自生成双向 DMD 蒸馏<br/>INT8 Attn + 75% 剪枝 MG-LightVAE + 8+1 异步"]
        M4["720p @ 40 FPS 超实时流式<br/>精准视角重访长时空间记忆"]
        M1 --> M2 --> M3 --> M4
    end

    Data & Wan --> L1
    Data & Wan --> M1
```

---

## 3. 核心算法与数学公式

### 3.1 动作条件流匹配与共享误差缓冲自纠错（Matrix-Game 3.0 Eq. 1–5）
设当前需预测的潜块为 $x_{k+1:N}$，历史帧为 $x_{1:k}$，检索得到的长时记忆帧为 $m_{1:r}$。训练时由模型速度预测反推出干净估计 $\hat{z}_i$ 并收集残差进入共享误差缓冲 $\mathcal{E}$：
$$
\delta = \hat{z}_i - z_i \in \mathcal{E}, \qquad \tilde{x}_{1:k} = x_{1:k} + \gamma_h \delta_h, \qquad \tilde{m}_{1:r} = m_{1:r} + \gamma_m \delta_m
$$
随后在受扰动的真实上下文条件下优化 Flow Matching 速度预测目标：
$$
\mathcal{L}_{\text{FM}}(\theta) = \mathbb{E}_{x, t, \epsilon, \delta}\left[\Big\|(\epsilon - x_{k+1:N}) - v_\theta\big(x_{k+1:N}^{(t)},\, t \mid \tilde{x}_{1:k},\, \tilde{m}_{1:r},\, a,\, P_{\text{rel}}\big)\Big\|_2^2\right]
$$
其中 $P_{\text{rel}}$ 为当前目标帧与检索记忆帧之间的相对 Plücker 射线编码。

### 3.2 相机感知 GPU 视锥重叠检索（Matrix-Game 3.0 Eq. 9–11）
对于当前查询视角 $i$，从候选历史帧池 $\mathcal{C}_k$ 中选出几何视锥重叠度最高的历史帧：
$$
j_i^\star = \arg\max_{j\in \mathcal{C}_k} s(i, j), \qquad s_{\text{exact}}(i, j) = \frac{\mathrm{Vol}\big(\mathcal{F}(E_i) \cap \mathcal{F}(E_j)\big)}{\mathrm{Vol}\big(\mathcal{F}(E_i)\big)} \approx s_{\text{approx}}(i, j) = \frac{1}{N}\sum_{n=1}^{N}\mathbb{1}_n^{(j)}
$$
GPU 版将昂贵的 3D 多面体交集求解替换为对当前视锥内采样 $N$ 个 3D 点并并行投影判断是否落入历史帧 $j$ 视锥内的指示函数均值，将检索延迟从吞吐杀手（去掉 GPU 检索 FPS 暴跌 **33.4**）降至近乎零开销；同时常驻第 0 帧作为全局 **Sink Latent** 锁定整体画风。

### 3.3 自回归分布匹配蒸馏（DMD）与对抗纠偏（LingBot-World Eq. 3–4 & Matrix-Game 3.0）
两者的少步实时化（将 20–50 步压缩至 4 步）均建立在 **DMD（Distribution Matching Distillation）** 的逆向 KL 散度最小化上：
$$
\nabla_\theta \mathbb{E}_t\Big[D_{\text{KL}}\big(p_{\theta, t} \,\|\, p_{\text{data}, t}\big)\Big] = -\mathbb{E}_{t, \hat{x}_t, \tilde{x}\sim p_\theta(\cdot|a)}\left[\Big(s_{\text{real}}(\hat{x}_t, t, a) - s_{\text{fake}}(\hat{x}_t, t, a)\Big)\frac{\partial \tilde{x}}{\partial \theta}\right]
$$
等价为可微回归目标（其中 $\mu_{\text{real}}$ 冻结为预训练教师，$\mu_{\text{fake}}^\phi$ 交替以双时间尺度在学生输出上做标准扩散训练追踪学生分布）：
$$
\mathcal{L}_{\text{DMD}}(\theta) = \mathbb{E}_{t, \hat{x}_t, \hat{x}, a}\left[\frac{1}{2}\Big\|\hat{x} - \mathrm{sg}\big[\hat{x} - (\mu_{\text{real}}(\hat{x}_t, t, a) - \mu_{\text{fake}}^\phi(\hat{x}_t, t, a))\big]\Big\|_2^2\right]
$$
- **LingBot-World 的强化**：在 `fake score` 隐特征上挂载跨注意力 **GAN 判别器 $D(\cdot)$**，引入真实数据监督克服纯 DMD 继承教师偏差与丢弃低噪专家细节的问题；
- **Matrix-Game 3.0 的强化**：采用 **Self-Forcing 思想的多段双向自回归滚动蒸馏**（先用单段冷启动防坍塌，再执行多段自生成滚动，随机抽末段算 DMD 损失），让 4 步学生完全适配多段自生成上下文分布。

---

## 4. 源码深度剖析

### 4.1 LingBot-World 本地源码链路（`open_repos/WM/lingbot-world/`）
```text
open_repos/WM/lingbot-world/
├── generate.py / generate_fast.py       # 双向 Base 与实时因果 KV-Cache Fast 推理入口
├── run_fast.sh / run_act2cam_string.sh  # 快捷启动脚本（支持 "w-10,a-10,iw-15,j-10" 紧凑动作 DSL）
└── wan/
    ├── image2video.py / image2video_fast.py  # 双向长视频生成 & 分块因果流式推理管线
    ├── modules/
    │   ├── model.py                     # 双专家 MoE 双向 DiT + Plücker 动作调制
    │   ├── model_fast.py                # 因果流式核心: CausalWanSelfAttention (KV-Cache + Sink 驱逐), causal_rope_apply
    │   ├── attention.py / vae2_1.py / vae2_2.py / t5.py
    ├── distributed/{fsdp,sequence_parallel,ulysses}.py  # FSDP + Ulysses 序列并行
    └── utils/
        ├── cam_utils.py                 # 相机位姿与 Plücker 射线嵌入计算
        └── wasd_ijkl_to_c2ws.py         # parse_action_string_segments(), action_string_to_wasd_ijkl() 动作转相机轨迹
```
- **零同步高速 KV-Cache 与 Attention Sink 驱逐（`wan/modules/model_fast.py: CausalWanSelfAttention`）**：
  - 源码明确注释借鉴了 `Self-Forcing`，实现了两套缓存策略：（1）当 `local_attn_size == -1`（全局缓存）时，全部用纯 Python `int` 索引避开 `.item()` CPU↔GPU 同步；（2）当启用滑动局部窗口并配置 `sink_size > 0` 时，超出缓存容量的最老 Token 被左移覆盖，而头部 `sink_tokens = self.sink_size * frame_seqlen` 被**永久锁死保留**；
  - `WanCrossAttention` 同样缓存静态文本 Prompt 的 K/V（`crossattn_cache`），并以 Python bool `cross_attn_first_call` 消除首帧判断同步开销；
  - `causal_rope_apply(..., start_frame=current_start_frame)` 按当前块起始帧偏移精准施加 3D 因果旋转位置编码。
- **用户友好动作控制 DSL（`wan/utils/wasd_ijkl_to_c2ws.py`）**：将 `"w-10,a-10,iw-15,none-10"` 这类紧凑控制串解析为 `(F, 4)` WASD 平移与 IJKL 视角数组，并自动对齐至 VAE 时间步长 `4n + 1`（`pad_frame_num_to_4n_plus_1`），再积分转换为 `c2ws` 相机矩阵驱动 Plücker 调制。

### 4.2 Matrix-Game 本地源码链路（`open_repos/WM/Matrix-Game/`）
仓库完整保留 **Matrix-Game-1 → 2 → 3 → 4** 四代演进代码，核心在 `Matrix-Game-3/`（以及 `Matrix-Game-2/pipeline/causal_inference.py`）：
```text
open_repos/WM/Matrix-Game/
├── Matrix-Game-2/
│   ├── pipeline/causal_inference.py     # 2.0 因果块流式 Self-Forcing 25FPS 推理
│   └── demo_utils/{memory,taehv,vae_torch2trt}.py  # 轻量 VAE 与 TensorRT 加速工具
├── Matrix-Game-3/
│   ├── generate.py                      # 3.0 推理入口
│   ├── pipeline/
│   │   ├── inference_interactive_pipeline.py  # MatrixGame3Pipeline：键盘/鼠标实时交互、INT8 量化、8+1 异步 VAE 进程
│   │   └── vae_worker.py                # 独立 GPU 进程专职运行 MG-LightVAE 解码
│   ├── wan/modules/
│   │   ├── action_module.py             # ActionModule：鼠标(Self-Attn)+键盘(Cross-Attn)双通路动作注入
│   │   ├── model.py                     # 统一记忆-历史-当前帧 DiT + convert_model_to_int8
│   │   └── triton_kernels.py            # 自定义加速核
│   └── utils/{cam_utils,utils,conditions}.py  # select_memory_idx_fov() 视锥检索、get_plucker_embeddings()、compute_relative_poses()
└── Matrix-Game-4/                       # 2026-10 最新：可执行游戏引擎 + 因果神经渲染 (RTX 5080 达 67 FPS)
```
- **鼠标 Self-Attention + 键盘 Cross-Attention 双通道动作注入（`Matrix-Game-3/wan/modules/action_module.py: ActionModule`）**：
  - 鼠标 2D 连续增量按时间窗口 `vae_time_compression_ratio * windows_size` 展开后与视觉特征拼接，过 `mouse_mlp` 与带 QK-RMSNorm 的时间自注意力 (`t_qkv`, `proj_mouse`) 直接融合进帧特征；
  - 键盘 6D 离散键位先过 `keyboard_embed` MLP，再作为 K/V（`keyboard_attn_kv`）与视觉 Query（`mouse_attn_q`）执行 Cross-Attention（`proj_keyboard`）。
- **异步 8+1 推理与交互闭环（`Matrix-Game-3/pipeline/inference_interactive_pipeline.py`）**：
  - 支持交互式读取鼠标 `[I,K,J,L,U]` 与键盘 `[W,S,A,D,Q]` 指令，调用 `compute_all_poses_from_actions()` 实时递推相机位姿，经 `select_memory_idx_fov()` 在线挑出视锥重叠度最高的记忆帧并计算相对 Plücker 编码；
  - 开启 `--use_int8` 时调用 `convert_model_to_int8` 仅量化注意力投影层；开启 `--use_async_vae` 时通过 `start_vae_worker_process()` 拉起独立 GPU 进程专跑剪枝后的 `MG-LightVAE`，实现 DiT 生成与像素解码完全流水线重叠。

---

## 5. 实验结果与关键消融

### 5.1 LingBot-World 客观指标（VBench 100 条 >30 秒长视频测试集，Paper Table 2）
| 模型 | Imaging Quality (↑) | Aesthetic Quality (↑) | Dynamic Degree (↑) | Motion Smooth (↑) | Temporal Flickering (↑) | Overall Consistency (↑) | 实时性 & 开源 |
|---|---:|---:|---:|---:|---:|---:|---|
| Yume-1.5 | 0.5838 | 0.5185 | 0.7612 | 0.9709 | 0.9545 | 0.1994 | 非实时 / 开源 |
| HY-World 1.5 | 0.6512 | 0.5487 | 0.7217 | **0.9897** | **0.9773** | 0.2016 | 实时 / 开源 |
| **LingBot-World** | **0.6683** | **0.5660** | **0.8857** | 0.9895 | 0.9648 | **0.2178** | **480p 16 FPS (<1s 延迟) / Apache-2.0 开源** |

- **涌现空间记忆与超长边界（Paper Fig. 12–13）**：在无任何显式 3D 缓存的情况下，巨石阵等静态地标离开视野 **60 秒**后再回头仍保持结构完整；更难得的是，离开视野的行驶车辆会在画面外继续向前推进并在合理位置重现；连续生成边界最高验证至 **10 分钟（600 秒）** 不崩坏。

### 5.2 Matrix-Game 3.0 推理加速与 MG-LightVAE 剪枝消融（720p, 5B 模型, 8+1 异步 GPU，Paper Table 1–2）

#### （1）系统加速组件消融（Table 1）
| 配置 | 720p 吞吐 FPS (↑) | 移除该项导致的 FPS 暴跌 (↓) | 结论 |
|---|---:|---:|---|
| **Full（INT8 + 75% 剪枝 MG-LightVAE + GPU 检索）** | **~40.0** | — | 达成 720p 级超实时电影帧率 |
| 去掉 INT8 注意力量化 | 27.38 | -12.62 | 仅量化注意力投影层即换回 >30% 吞吐且保画质 |
| 去掉 MG-LightVAE（换回原版 Wan2.2 VAE） | 25.79 | -14.21 | 高分辨率流式解码是仅次于检索的第二大瓶颈 |
| **去掉 GPU 近似检索（退回 CPU 精确视锥交）** | **6.60** | **-33.40** | **最关键瓶颈**：CPU 精确 3D 几何检索直接锁死实时性 |

#### （2）MG-LightVAE 剪枝权衡（720×1280，17 帧，Table 2）
| VAE 版本 | PSNR (↑) | SSIM (↑) | 全流程时间 (s ↓) | 仅 Decoder 解码时间 (s ↓) | 解码加速比 |
|---|---:|---:|---:|---:|---:|
| 原版 Wan2.2 VAE | 33.79 | 0.99 | 0.99 | 0.76 | 1.0× |
| **MG-LightVAE（50% 剪枝）** | 31.84 | 0.99 | 0.52 | **0.30** | **2.53× (~2.6×)** |
| **MG-LightVAE（75% 剪枝）** | 31.14 | 0.99 | 0.35 | **0.13** | **5.85× (~5.2×)** |

*注：后续 **Matrix-Game 4.0（2026-10）** 进一步转向“可执行游戏引擎负责物理与状态 + 因果神经渲染器负责高保真画面”，在消费级单卡 RTX 5080 / 5070 Ti（864×480）上实现 **67 FPS / 58 FPS** 实时游玩。*

---

## 6. 同类 WM 横向对比表

| 路线类别 | 代表模型 | 记忆机制 | 加速蒸馏与实时 FPS | 分辨率与控制接口 | 开源状态 | 主要短板 |
|---|---|---|---|---|---|---|
| **开源隐式记忆实时视频 WM** | **LingBot-World** | 60s 渐进长序列涌现记忆 + KV-Cache/Sink | 4 步 DMD + GAN 判别头；**16 FPS**（480p, 节点级） | 480p/720p；相机 6-DoF / WASD-IJKL / 事件 Prompt | **Apache-2.0 开源** | 多卡部署门槛高（默认 8 卡 Ulysses/FSDP）；缺少显式视角重访几何锁 |
| **开源显式记忆实时视频 WM** | **Matrix-Game 3.0** | **GPU FOV 视锥重叠检索** + 相对 Plücker + 首帧 Sink + Error Buffer | 多段自生成 DMD + INT8 + MG-LightVAE；**40 FPS**（720p, 8+1 异步） | 720p；连续鼠标 + 6D 离散键盘 | **MIT 开源** | 40FPS 需 9 卡集群（8+1）；重度依赖相机位姿追踪做检索 |
| **闭源实时交互标杆** | **Genie 3 / 4** | 分钟级持久空间记忆 + Promptable Events | 闭源实时优化；**24 FPS**（720p） | 720p；键盘导航 + 文本事件 + Genie 4 原生音频 | 闭源 | 无法私有化微调或接机器人控制闭环 |
| **离线视频 WM + 想象 RL** | **Dreamer 4** | 9.6s (192 帧) Block-Causal 上下文 | Shortcut Forcing (4 步)；**单 H100 21 FPS** | 640×360；底层键鼠（含 UI 交互） | 闭源 | 9.6s 短记忆；强项在于物体交互精度与离线 RL 而非开放世界旅游漫游 |
| **Physical AI 基础平台** | **NVIDIA Cosmos 2.5 / 3** | 帧条件替换 / MoT 长上下文 | 4-step 蒸馏 + FP8；多传感器仿真 | 256p–720p；文本/多视角/LiDAR/6 类机器人动作 | 开放权重 | 偏向工业合成数据与通用 WAM，非单一游戏级流式漫游 |
| **3D 几何显式空间 WM** | **HunyuanWorld / GEN3C / World Labs Marble** | 显式 3DGS / 点云 / Mesh 缓存 | 几何投影重渲染 | 任意 6-DoF 相机漫游 | 部分开源 | 极强静态几何一致性，但动态物体与代理交互能力弱 |
| **非生成式 JEPA / 隐空间 MBRL** | **V-JEPA 2 / LeWM / TD-MPC2 / DreamerV3** | 潜空间向量 / RSSM 状态 | 无像素解码，极低算力 | 面向机器人策略/MPC 闭环控制 | 开源 | 不提供人类可沉浸交互的高清视觉仿真环境 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **硬件部署门槛依然高昂**：虽然都突破了 16–40 FPS 实时大关，但 LingBot-World-Fast 标配 8 卡节点（Ulysses 序列并行），Matrix-Game 3.0 的 720p@40FPS 依赖 **8+1 异步 H 系列 GPU** 集群，距离单张消费级显卡跑 720p 长记忆开放世界仍有明显距离（这也解释了为何 Matrix-Game 4.0 选择回归“引擎管物理+轻量神经渲染”实现单 RTX 5080 67FPS）；
2. **强于“场景漫游”，弱于“精细物体因果操控”**：两者的核心交互仍围绕第一/第三人称相机移动（WASD + 视角转向），相比 Dreamer 4 在 Minecraft 中合成工具、操作 UI 背包、打破特定方块的精细物体因果动力学仍有差距；
3. **显式检索的位姿漂移风险 vs 隐式记忆的容量衰减**：Matrix-Game 3.0 的 FOV 检索依赖准确在线相机位姿，在真实非结构化机器人场景中若视觉里程计漂移则记忆检索会错配；而 LingBot-World 的隐式涌现记忆虽不依赖显式 3D，但在超长分钟级多次回访复杂迷宫时仍不如显式外部记忆库稳定。

### 7.2 实践启示
- **“双向教师学长程物理 → 因果/多段自生成 DMD 蒸馏提速”已成为开源实时视频世界模型的黄金流水线**：直接从零训练因果扩散极难兼顾长程结构与画质，而先做双向长序列预训练/中训，再用 Self-Forcing / 多段 DMD + GAN 判别头蒸馏至 4 步，是目前开源复现 Genie 3 级体验的最优解；
- **系统工程与算法同等重要**：Matrix-Game 3.0 的 Table 1 消融极具震撼力——去掉 GPU 检索、MG-LightVAE 或 INT8 任意一项都会让吞吐腰斩甚至跌至 6.6 FPS。实时世界模型必须是 **算法（Error Buffer + DMD）× 架构（MoE / 剪枝 VAE）× 系统（零同步 KV-Cache + 异步解码进程）** 的全栈协同设计；
- **向具身机器人仿真迁移的路径**：LingBot-World 团队随后推出了面向机械臂的因果世界动作模型 **LingBot-VA**，证明此类实时因果视频底座只需替换动作编码头（从 WASD/Plücker 换为 7/14-DoF 关节动作）即可直接转化为具身 WAM 或机器人策略评测沙盒。

### 7.3 完整参考文献
1. Robbyant Team. (2026). *LingBot-World: Advancing Open-source World Models*. arXiv:2601.20540. Code: `https://github.com/Robbyant/lingbot-world`.
2. Wang, Z., Liu, Z., Li, J., Huang, K., Xu, B., ..., He, X., Liu, Y., Li, Y., & Zhou, Y. (2026). *Matrix-Game 3.0: Real-Time and Streaming Interactive World Model with Long-Horizon Memory*. arXiv:2604.08995. Code: `https://github.com/SkyworkAI/Matrix-Game`.
3. He, X., Peng, C., Liu, Z., et al. (2025). *Matrix-Game 2.0: An Open-Source, Real-Time, and Streaming Interactive World Model*. arXiv:2508.13009.
4. Zhang, J., Qian, R., Kong, K., et al. (2026). *Matrix-Game 4.0: Harnessing Video Models for Real-Time Playable Game Worlds*. arXiv:2610.27999.
5. Huang, X., Li, Z., He, G., Zhou, M., & Shechtman, E. (2025). *Self Forcing: Bridging the Train-Test Gap in Autoregressive Video Diffusion*. arXiv:2506.08009.
6. Yin, T., Gharbi, M., Zhang, R., Shechtman, E., Durand, F., Freeman, W. T., & Park, T. (2024). *One-step Diffusion with Distribution Matching Distillation* (DMD / DMD2). CVPR/NeurIPS 2024.
7. Wan Team. (2025). *Wan: Open and Advanced Large-Scale Video Generative Models* (Wan2.1 / Wan2.2). arXiv:2503.20314.
