# LeRobot 生态与 SmolVLA（450M 轻量级异步 VLA）深度技术解析

> 本文基于原论文 *SmolVLA: A Vision-Language-Action Model for Affordable and Efficient Robotics*（Shukor et al., Hugging Face, 2025-06）与本地克隆仓库 `open_repos/VLA/lerobot/`（29.3k Stars 开源机器人总生态）的真实源码撰写，深入拆解 450M 紧凑型 VLA 的四大效率工程（VLM 截半跳层、去分块 64-Token 视觉压缩、交错 CA/因果 SA 动作专家、社区小数据集预训练）、异步推理栈与 LeRobot 统一策略/数据集抽象层。

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *SmolVLA: A Vision-Language-Action Model for Affordable and Efficient Robotics* |
| **arXiv / 发布** | arXiv:2506.01844（2025-06-02） |
| **核心机构** | Hugging Face, Sorbonne University, valeo.ai, ENS Paris-Saclay（Mustafa Shukor, Dana Aubakirova, Francesco Capuano, Remi Cadene, Thomas Wolf 等） |
| **开源仓库** | [`huggingface/lerobot`](https://github.com/huggingface/lerobot)（本地：`open_repos/VLA/lerobot`，核心路径 `src/lerobot/policies/smolvla/`） |
| **GitHub Stars（2026-12）** | **29,309**（具身智能与开源机器人社区事实标准基础设施） |
| **参数规模** | **450M**（总计 0.45B：截半 16 层 SmolVLM2 约 350M + 0.75× 宽度轻量级 Action Expert 约 **100M**；消融亦测 0.24B / 2.25B） |
| **预训练数据** | **481 个开源社区数据集**（Hugging Face Hub），仅 **22.9k 条轨迹 / 10.6M 帧**（比 OpenVLA / $\pi_0$ 小 1–2 个数量级） |
| **核心定位** | **“人人可用”的单消费级 GPU 可训练、GPU/CPU 可部署的 450M 社区驱动紧凑 VLA + 开源异步推理栈** |
| **核心贡献** | 1) **极简高效模型裁剪**：采用 SmolVLM2-500M 仅保留前 16 层（截半跳层）、禁用图像 Tiling + Pixel Shuffle 压缩至 **64 视觉 Token/帧**；2) **交错注意力动作专家**：在 Action Expert 中交替排布 Cross-Attention（读冻结 VLM KV Cache）与 **Causal Self-Attention**（防未来动作泄漏）；3) **纯社区小数据范式**：22.9k 开源低成本臂（SO-100/SO-101 等）轨迹预训练即可在 LIBERO（87.3%）与 Meta-World（57.3%）超越 10× 更大参数量的 $\pi_0$ / OpenVLA；4) **异步推理栈**：解耦 `RobotClient` 执行队列与 `PolicyServer` 远端预测，带关节空间去重滤波与解析触发阈值 $g$ |

---

## 1. 问题动机与范式定位

在 SmolVLA 发布前，主流 VLA（RT-2 55B、OpenVLA 7.5B、$\pi_0$ 3.3B、GR00T N1 2.2B）存在两道极高的平民化门槛：
1. **算力与硬件昂贵**：动辄数十亿参数、数万小时私有工业级遥操作数据与 64 卡 A100/H100 集群预训练，普通高校实验室与个人开发者难以负担微调成本，更无法部署在百美元级开源机械臂（如 SO-100 / SO-101）或边缘算力上。
2. **同步开环执行带来的“盲区卡顿（Blind Lags）”**：传统 Chunked Policy 采用同步推理（执行完整个 $n$ 步动作块后停下来等模型推理下一个 Chunk），当部署在消费级 GPU 甚至 CPU 上时，机器人会在 Chunk 衔接处明显停顿、丧失环境响应能力。

SmolVLA 依托 Hugging Face **LeRobot** 生态给出了截然不同的破局路线：**用开源社区采集的碎片化、低成本真机数据（22.9k 轨迹），配合系统消融打磨出的 450M 极致紧凑 VLM+Flow Expert 架构与客户端/服务端异步推理队列**，证明“小模型 + 开源社区数据 + 异步执行栈”完全能够匹敌乃至反超 7×–10× 更大的重型 VLA。

---

## 2. 整体架构拆解

### 2.1 SmolVLA 紧凑双模块架构

![SmolVLA 架构总览](../figures/smolvla/fig1_p1.png)
*原图来源：SmolVLA Paper Fig. 1, PDF 第 1 页（截半 SmolVLM-2 视觉语言主干 + 交错 Cross-Attention / Causal Self-Attention 流匹配动作专家，面向社区低成本机器人数据）*

SmolVLA 由冻结的紧凑 VLM 主干与可训练的 100M 流匹配动作专家组成，其四大核心精简设计在 `src/lerobot/policies/smolvla/` 中均有精确体现：

1. **VLM 主干与截半跳层（Layer Skipping）**：
   - 基座选用针对多图与视频优化的 **`HuggingFaceTB/SmolVLM2-500M-Video-Instruct`**（SigLIP 视觉编码器 + SmolLM2 语言解码器）。
   - **关键剪枝**：直接丢弃 VLM 顶半部分解码层，仅保留前 **`num_vlm_layers = 16`** 层（原 SmolLM2-500M 为 32 层）。论文消融（Table 8）表明，保留 500M 强 VLM 的前 16 层（78.5%）显著优于直接换用更小的 256M VLM（75.8%），同时将 VLM 计算与显存直接腰斩。
2. **视觉 Token 极限压缩（64 Tokens/Frame）**：
   - 禁用 SmolVLM2 原生昂贵的高分辨率图像分块（Image Tiling），仅保留全局 $512\times 512$ 保持宽高比填充图像（`resize_imgs_with_padding=(512, 512)`），经 SigLIP 编码与 `connector` 的 **Pixel Shuffle** 重采样后，每帧图像仅占 **64 个视觉 Token**。
3. **本体状态置于 VLM Prefix 而非 Suffix**：
   - 不同于 $\pi_0$ 将连续状态 $q_t$ 喂入 Action Expert 后缀，SmolVLA 通过线性层 `state_proj` 将零填充至 32 维的本体状态投影为 **1 个与 VLM 隐空间等宽的 Token**，拼接在 `[Image Tokens, Language Tokens, State Token]` 的 **Prefix** 尾部（`att_masks` 对 State 置 1，确保图像与文本不回看 State，而 Action Expert 可统一 Cross-Attend 至全部图文+状态 KV）。Table 11 消融证实该设计比置于 Suffix 高出 **+7.0%**（80.3% vs 73.3%）。
4. **交错 Cross-Attention & 因果 Self-Attention 动作专家（~100M）**：
   - Action Expert 复制 SmolLM2 的层配置，但隐藏宽度按 `expert_width_multiplier = 0.75` 缩减（层数同为 16 层），默认训练期间**冻结全部 VLM（`train_expert_only=True, freeze_vision_encoder=True`）**，仅更新 Action Expert 与投影层。
   - **交错注意力（`self_attn_every_n_layers = 2`）**：
     - **偶数层（`layer_idx % 2 == 0`）**：执行 **Causal Self-Attention**（`att_masks += [1] * chunk_size`），让每个动作步 $a_{t+k}$ 仅能看见当前及过去动作步，**防止未来动作信息泄漏**并保证轨迹平滑；
     - **奇数层（`layer_idx % 2 == 1`）**：执行 **Cross-Attention**，Action Expert 作为 Query，通过重塑后的 `k_proj / v_proj` 直接跨模态关注冻结 VLM 对应层缓存在 `DynamicCache` 中的 Key/Value！

### 2.2 异步推理栈架构（Async Inference Stack）

![SmolVLA 异步推理栈](../figures/smolvla/fig2_p6.png)
*原图来源：SmolVLA Paper Fig. 2, PDF 第 6 页（解耦 `RobotClient` 动作队列执行与 `PolicyServer` 远端 GPU 异步预测的闭环控制栈）*

同步推理中，机器人在耗尽动作队列后必须停机等待下一轮推理；SmolVLA 异步栈将控制环路与推理环路彻底解耦：
- **`RobotClient`（端侧轻量控制线程）**：以固定控制周期 $\Delta t$（如 30fps $\Rightarrow 33\text{ms}$）从本地动作队列 `ActionQueue` 队首弹出并执行 $a_t \leftarrow \text{PopFront}(A_t)$，**永不阻塞等待模型**。
- **队列水位阈值 $g$ 与非阻塞触发**：当剩余队列比例 $|A_t|/n < g$ 时，触发新一帧观测捕获 $o_{t+1}$ 并异步发送给远端（或本地后台）`PolicyServer`。
- **关节空间近重复过滤（Similarity Filter）**：计算新观测与上次送推观测在关节空间的距离，若小于阈值 $\epsilon$ 则丢弃冗余请求，避免网络拥塞与队列被近似静止帧反复覆写导致抖动停滞；仅当队列完全见底时强制绕过过滤发送最新观测。
- **动作队列平滑聚合**：当服务端返回新动作块 $\tilde{A}_{t+1}$ 后，与客户端当前剩余队列对齐合并（在最新 LeRobot 代码中还深度集成了 **RTC** 实时分块续接协议）。

### 2.3 SmolVLA 交错专家与异步执行数据流图（Mermaid）

```mermaid
flowchart TB
    subgraph VLM["冻结 VLM Prefix (SmolVLM2-500M 前16层截断, 仅前向1次填 DynamicCache)"]
        direction LR
        IMG["多视角 RGB (512x512, 无Tiling)<br/>SigLIP + Pixel Shuffle -> 64 tok/帧"] --> P_CAT["Prefix Sequence<br/>[Images, Lang, state_proj(q_t)]"]
        TXT["语言指令 (max_len=48)"] --> P_CAT
        ST["本体状态 q_t (32D 零填充)"] --> P_CAT
        P_CAT --> VLM16["SmolLM2 Layer 0..15<br/>缓存各层 post-RoPE K/V"]
    end

    subgraph Expert["可训练 Action Expert (~100M, width=0.75x, 16层, 10步 Flow Matching)"]
        direction TB
        NOISE["带噪动作块 x_t (H=50, D=32)<br/>+ SinCos Time MLP (Swish)"] --> L_EVEN
        L_EVEN["偶数层 (0,2,...,14): Causal Self-Attention<br/>(动作块内部因果掩码, 防未来泄漏)"] --> L_ODD
        L_ODD["奇数层 (1,3,...,15): Cross-Attention<br/>(Expert Q x 冻结 VLM DynamicCache K/V)"] --> OUT["action_out_proj -> v_t (50 x 32)<br/>10步欧拉去噪 (t: 1.0 -> 0.0)"]
    end

    subgraph Async["异步推理栈 (RobotClient <-> PolicyServer)"]
        direction LR
        Q["RobotClient ActionQueue<br/>每 dt=33ms PopFront 执行"] -->|"|A_t|/n < g 且关节距离 > eps"| SRV["PolicyServer (远程 GPU)<br/>非阻塞计算新 Chunk"]
        SRV -->|"异步回传并聚合/RTC拼接"| Q
    end

    VLM16 -->|"Layer 1,3,...,15 K/V Cache"| L_ODD
    OUT --> Async
```

---

## 3. 核心算法与数学公式

### 3.1 Conditional Flow Matching（遵循 `NOISE_AT_ONE` 约定）

在 `src/lerobot/policies/smolvla/modeling_smolvla.py` 与公共模块 `src/lerobot/policies/common/flow_matching.py` 中，SmolVLA 采用与 `openpi` 一致的流匹配约定（$t=1$ 为标准高斯噪声，$t=0$ 为真值动作块 $\mathbf{A}_t \in \mathbb{R}^{50 \times 32}$）：
1. **偏向高噪声区的 Beta 时间步采样**：
   $$t \sim \text{Beta}(\alpha=1.5,\; \beta=1.0) \cdot 0.999 + 0.001$$
2. **线性最优传输插值与目标速度场**：
   $$\mathbf{A}_t^{(t)} = t \boldsymbol{\epsilon} + (1 - t)\mathbf{A}_t, \qquad \mathbf{u}_t = \boldsymbol{\epsilon} - \mathbf{A}_t, \qquad \boldsymbol{\epsilon} \sim \mathcal{N}(\mathbf{0}, \mathbf{I})$$
3. **有效动作维与轨迹边界掩码 MSE 损失**：
   $$\mathcal{L}_{\text{SmolVLA}}(\theta) = \frac{1}{|\Omega|} \sum_{(h,d) \in \Omega} \left\| v_\theta\!\left(\mathbf{A}_t^{(t)},\; \text{KV}_{\text{VLM}}^{(1:16)}(o_t),\; t\right)_{h,d} - (\boldsymbol{\epsilon} - \mathbf{A}_t)_{h,d} \right\|_2^2$$
   其中 $\Omega$ 排除了超出当前机器人真实自由度（`action_feature.shape[0]`）的零填充列以及超出回合末尾的 `action_is_pad` 时间步。
4. **10 步欧拉采样**：与 $\pi_0$ 相同，先对 Prefix 做一次前向缓存 16 层 VLM 的 `DynamicCache`，再仅在 100M Action Expert 中循环 10 步欧拉更新（$\Delta t = -0.1$）。

### 3.2 异步推理队列防饥饿解析条件

设单次往返异步推理总延迟为随机变量 $\ell = t_{C\to S} + \ell_S + t_{S\to C}$（当网络往返可忽略时 $\mathbb{E}[\ell] \approx \mathbb{E}[\ell_S]$），环境控制周期为 $\Delta t$（30Hz 时 $\Delta t = 33\text{ms}$），单次预测 Chunk 长度为 $n$，触发重预测的剩余队列水位比例为 $g \in [0, 1]$。

为确保在等待服务端返回新 Chunk 期间客户端动作队列**永不耗尽（避免停顿空等）**，触发时剩余可执行时间 $g \cdot n \cdot \Delta t$ 必须覆盖推理期望延迟 $\mathbb{E}[\ell_S]$，即满足解析下界：
$$g \ge \frac{\mathbb{E}[\ell_S] / \Delta t}{n}$$
- 无去重滤波时，客户端平均每 $(1 - g)n \cdot \Delta t$ 秒发出一次请求，每 $(1-g)n\Delta t + \mathbb{E}[\ell_S]$ 秒刷新一次队列；
- 引入关节空间近重复过滤（当 $\|q_{t+1} - q_{\text{last}}\| < \epsilon$ 时跳过，除非 $|A_t|=0$）可防止服务端被高度重复帧打满或反复覆盖队列头部导致机械臂原地卡死。

---

## 4. 源码深度剖析

### 4.1 LeRobot 整体抽象与 SmolVLA 源码目录

```text
open_repos/VLA/lerobot/src/lerobot/
├── policies/                                   # 统一策略抽象层 (已接入 30+ 策略!)
│   ├── pretrained.py                           # PreTrainedPolicy(nn.Module, HubMixin): 统一加载/保存/FSDP2/PEFT/RTC
│   ├── factory.py                              # 策略注册工厂 (act/diffusion/smolvla/pi0/pi05/groot/fastwam/lingbot...)
│   ├── common/flow_matching.py                 # 共享 Flow Matching 工具 (FlowConvention.NOISE_AT_ONE, sample_time_beta)
│   ├── rtc/                                    # Real-Time Chunking 统一配置与处理器 (RTCConfig, RTCProcessor)
│   └── smolvla/                                # SmolVLA 核心实现
│       ├── configuration_smolvla.py            # SmolVLAConfig (num_vlm_layers=16, expert_width_multiplier=0.75, cross_attn)
│       ├── smolvlm_with_expert.py              # SmolVLMWithExpertModel (剪层/重塑KV投影/交错SA-CA/DynamicCache)
│       ├── modeling_smolvla.py                 # SmolVLAPolicy + VLAFlowMatching (embed_prefix/suffix, forward, sample_actions)
│       └── processor_smolvla.py                # 图像/语言/状态预后处理管线
├── datasets/                                   # LeRobot 统一数据集抽象 (事实行业标准)
│   ├── lerobot_dataset.py                      # LeRobotDataset (Parquet 状态动作 + MP4/PyAV 视频帧随机读取)
│   ├── streaming_dataset.py / lance_backend.py # 流式数据集与 Lance 高速存储后端
│   └── multi_dataset.py                        # 跨社区多数据集混合加载器
├── inference/                                  # 模块化本地/异步执行引擎
│   ├── execution.py                            # ChunkRequest / HoldState / ActionQueue 线程安全调度
│   ├── rtc.py / latency.py / policy_runner.py  # 实时分块续接与延迟窗口估计
└── remote_inference/                           # 远程服务端/客户端异步推理栈
    ├── server.py / client.py / engine.py       # 异步 RPC 协议、推理引擎与端侧控制客户端
```

### 4.2 核心代码链路追踪

1. **VLM 剪层与交错注意力构造（`src/lerobot/policies/smolvla/smolvlm_with_expert.py:SmolVLMWithExpertModel.__init__`）**：
   - **剪层**：加载 `HuggingFaceTB/SmolVLM2-500M-Video-Instruct` 后直接切片 `self.get_vlm_model().text_model.layers = ...[:num_vlm_layers]`（默认 16 层）。
   - **宽度缩放与跨模态 K/V 重塑**：深拷贝 `config.text_config`，令 `hidden_size = int(hidden_size * 0.75)` 并调用 `get_intermediate_size()` 对齐到 256 倍数构造 `self.lm_expert`，移除无用的 `embed_tokens`。当 `attention_mode="cross_attn"` 时，遍历每一层：凡满足 `layer_idx % self_attn_every_n_layers != 0` 的奇数层，将其 `k_proj` 与 `v_proj` 的输入维度重塑为 `vlm.num_key_value_heads * vlm.head_dim`，从而直接承接来自 VLM 的键/值向量！
   - **冻结防错检查（`set_requires_grad`）**：默认 `train_expert_only=True` 将整个 `self.vlm` 置于 `eval()` 且冻结梯度；即使解冻训练，也会通过正则校验 `lm_head`、末层 `text_model.norm` 与未对齐层确保分布式训练（DDP/FSDP2）不会触发 unused parameters 报错。
2. **缓存驱动的交错注意力前向（`smolvlm_with_expert.py`）**：
   - **`forward_attn_layer()`**（用于 Prefix 全部层预填充 + 偶数层 Expert 因果自注意力）：对输入层做 `input_layernorm` → QKV 投影 → `apply_rope()`，并将 post-RoPE 的 K/V 存入 HuggingFace `DynamicCache`（自动转置为 `[B, H, S, D]`）。
   - **`forward_cross_attn_layer()`**（用于奇数层 Expert 跨模态关注）：推理时直接从 `past_key_values.layers[layer_idx]` 取出冻结 VLM 缓存的 K/V（**不拼接、不重复算 VLM**），经 Expert 的 `k_proj / v_proj` 映射后与 Expert 局部位置重置（`expert_position_id - min`）后的 Query 执行注意力。
3. **训练与推理封装（`src/lerobot/policies/smolvla/modeling_smolvla.py`）**：
   - `SmolVLAPolicy.forward()`：支持 `reduction="mean"` 与 `reduction="none"`（后者返回逐样本损失以支持 RA-BC 加权），并精准截断至真实动作维度 `losses[:, :, :action_feature.shape[0]]` 和有效步掩码 `~actions_is_pad`；还内置 `_get_default_peft_targets()` 支持一键对 Expert `q/v_proj` 与状态动作投影层施加 LoRA 微调。
   - `VLAFlowMatching.embed_prefix()`：将每个相机图像经 `embed_image()`（SigLIP + Connector Pixel Shuffle）乘以 $\sqrt{D}$ 缩放，拼上乘以 $\sqrt{D}$ 的语言嵌入和 `state_proj(state)`；支持缺失相机用全 -1 填充并把 `img_mask` 置 0（`empty_cameras`）。
   - `VLAFlowMatching.embed_suffix()`：将 `action_in_proj(noisy_actions)` 与 `create_sinusoidal_pos_embedding(timestep, min_period=4e-3, max_period=4.0)` 拼接后经 `action_time_mlp_in -> silu -> action_time_mlp_out` 融合，并给全部 `chunk_size=50` 个 Token 设置 `att_masks = [1] * 50`（**严格因果掩码**，区别于 $\pi_0$ 的双向动作块掩码！）。
4. **LeRobot 生态级统一抽象**：
   - `PreTrainedPolicy`（`src/lerobot/policies/pretrained.py`）统一了 Hub 权重下载（`SafetensorsCheckpoint`）、FSDP2 分片声明（`_fsdp_wrap_modules`）、PEFT 适配以及 `RTCActionSelectKwargs` 实时分块契约；
   - `LeRobotDataset`（`src/lerobot/datasets/lerobot_dataset.py`）采用 Parquet + 视频编码分离存储，不仅被 SmolVLA 使用，也已成为 **OpenPI、Isaac GR00T、LingBot-VLA** 等外部大模型仓库共同采纳的事实数据标准。

---

## 5. 实验结果与关键消融

### 5.1 仿真基准（LIBERO & Meta-World，Paper Table 2）

SmolVLA 仅用 VLM 权重初始化（**表中 VLA Pt.=No**，直接下游微调）即可在两大标准仿真基准超越 7×–10× 更大且经大规模机器人预训练的模型：

| 策略模型 | 参数量 | 机器人预训练 | LIBERO Spatial | Object | Goal | Long | **LIBERO Avg** | Meta-World Avg (50任务) |
|---|---:|:---:|---:|---:|---:|---:|---:|---:|
| Diffusion Policy | — | No | 78.3 | 92.5 | 68.3 | 50.5 | 72.4 | 10.5 |
| TinyVLA | — | No | — | — | — | — | — | 31.6 |
| Octo | 93M | Yes | 78.9 | 85.7 | 84.6 | 51.1 | 75.1 | — |
| OpenVLA | 7B | Yes | 84.7 | 88.4 | 79.2 | 53.7 | 76.5 | — |
| $\pi_0$ (无 VLA 预训练) | 3.3B | No | 87.0 | 63.0 | 89.0 | 48.0 | 71.8 | 50.5 |
| $\pi_0$ (全量预训练) | 3.3B | Yes | 90.0 | 86.0 | 95.0 | 73.0 | 86.0 | 47.9 |
| SmolVLA-0.24B | 240M | No | 87.0 | 93.0 | 88.0 | 63.0 | 82.75 | 56.95 |
| **SmolVLA-0.45B（主推）** | **450M** | No | **90.0** | **96.0** | **92.0** | **71.0** | **87.3** | **57.3** |
| SmolVLA-2.25B | 2.25B | No | 93.0 | 94.0 | 91.0 | 77.0 | **88.75** | **68.24** |

> 口径说明：SmolVLA 论文仿真评测采用每执行 1 步重新采样观测（`action_steps=1`），此处 $\pi_0$ 为作者复现/同期对比口径（86.0%）；在 OpenVLA-OFT 论文的多视角过滤数据口径下，$\pi_0$ 可达 94.2%、OpenVLA-OFT 达 97.1%。

### 5.2 低成本真机（SO-100 / SO-101）与社区预训练收益（Tables 3–5）

| 模型与训练模式（SO-100 三任务，每任务 50 demos） | VLA 预训练 | Pick-Place (%) | Stacking (%) | Sorting (%) | **平均成功率 (%)** |
|---|:---:|---:|---:|---:|---:|
| ACT（单任务分别训练） | No | 70 | 50 | 25 | 48.3 |
| $\pi_0$ (3.5B, 多任务微调) | Yes | **100** | 40 | 45 | 61.7 |
| SmolVLA-0.45B（单任务从头） | No | 55 | 45 | 20 | 40.0 |
| SmolVLA-0.45B（多任务从头） | No | 80 | 40 | 35 | 51.7 |
| **SmolVLA-0.45B（481 社区数据集预训练 + 多任务微调）** | **Yes** | 75 | **90** | **70** | **78.3 (+26.6%)** |

- **SO-101 跨构型精细积木抓取（Table 4）**：分布内 **90% vs ACT 70%**，分布外（OOD）**50% vs ACT 40%**。
- **社区小数据预训练价值巨大（Table 5）**：仅 22.9k 条开源社区轨迹的预训练，就将 SmolVLA 在 SO-100 多任务真机上的平均成功率从 51.7% 暴涨至 **78.3%**（+26.6%），大幅领先 7× 更大的 $\pi_0$（61.7%）。

### 5.3 同步 vs 异步推理真机实测（Paper Fig. 5）

| 推理模式（SO-100 真机） | Pick-Place / Stacking / Sorting 均值 | 10 轮平均单次完成耗时 (s) ↓ | 60 秒固定时长成功抓取方块数 ↑ |
|---|---:|---:|---:|
| **Sync（同步开环执行）** | 78.3% (75 / 90 / 70) | 13.75 ± 2.42 s（总 137.5 s） | 1.8 ± 0.45 个（总 9 个） |
| **Async（异步队列推理）** | 73.3% (80 / 90 / 50) | **9.70 ± 2.95 s（提速 ~30%）** | **3.8 ± 1.30 个（吞吐 >2.1×）** |

### 5.4 八大核心架构消融规律（Tables 6–13，LIBERO 口径）

| 消融维度 | 关键对比与 LIBERO 平均成功率 (%) | 核心结论 |
|---|---|---|
| **注意力结构（Table 6）** | 纯 SA (74.5) vs 纯 CA (79.0) vs **交错 CA+SA (85.5)** | 交错排布同时兼顾视觉条件注入与动作平滑性，领先 +6.5%~+11% |
| **动作块掩码（Table 7）** | 双向 Bidir (67.5, Long 23) vs **因果 Causal (74.5, Long 40)** | **因果掩码防止未来动作泄漏**，对长程任务提升极显著（+17%） |
| **VLM 跳层（Table 8）** | 8层 (75.0) / **16层 (78.5)** / 24层 (79.5) / 32层 (80.3) / 隔层Skip (75.5) / 小VLM-256M (75.8) | 截取强 VLM 前一半层性价比最高，显著好于直接用小 VLM |
| **Expert 宽度（Table 9）** | 0.25× (73.8) / 0.50× (80.3) / 0.75× (77.5) / 1.00× (82.3) | 宽度 0.5×–1.0× 保持高容量，0.25× 出现明显欠拟合 |
| **损失目标（Table 10）** | L1 回归 (75.25, Long 38) vs **Flow Matching (80.25, Long 53)** | 在 450M 轻量专家上，Flow Matching 显著优于直接 L1 回归（+5.0%） |
| **State 位置（Table 11）** | Suffix CA (73.3) vs **Prefix CA (80.3)** | 将本体状态作为 VLM Prefix Token 效果明显更优（+7.0%） |
| **Chunk 大小（Table 12）** | $n=1$ (50.0) / **$n=10$ (84.0)** / $n=30$ (78.5) / **$n=50$ (80.3)** / $n=100$ (74.5) | $n \in [10, 50]$ 为甜蜜区间，过短缺平滑、过长难拟合 |
| **执行步数（Table 13）** | **1步 (80.3) / 10步 (82.8)** / 30步 (70.8) / 50步 (51.8) | 高频重规划（每 1–10 步刷新观测）大幅优于开环跑满 50 步 |

---

## 6. 同类 VLA 横向对比表

| 维度 | **SmolVLA (450M)** | **$\pi_0$ (3.3B)** | **OpenVLA-OFT+ (7.5B)** | **Isaac GR00T N1.7 (3B)** | **Octo (93M)** | **RDT-1B (1.2B)** |
|---|---|---|---|---|---|---|
| **总参数量 / 动作头** | **450M / 100M** | 3.3B / 311M | 7.5B / 151–269M MLP | ~3B / 16 层 DiT | **93M / 轻量 MLP Diff** | 1.2B DiT |
| **VLM 底座** | SmolVLM2-500M（**截半 16 层**） | PaliGemma 3B | Prismatic 7B | Cosmos-Reason2-2B | 无预训练 VLM（T5+CNN） | 冻结 SigLIP + T5-XXL |
| **视觉 Token/帧** | **64**（无 Tiling + Pixel Shuffle） | 256 | 256 (融合 SigLIP+DINOv2) | 动态原生宽高比 | Patch 序列 | 729 (SigLIP 384px) |
| **动作专家注意力** | **交错 Cross-Attn + 因果 Self-Attn** | MoT 共享 SA + 双向动作块 | 单主干双向并行解码 | 交替 SA/CA DiT | 块级因果 + Readout Token | 交替图像/文本 CA DiT |
| **预训练数据规模** | **22.9k 轨迹 (社区开源)** | 10k+ 小时 (903M 步私有+开源) | 970k 轨迹 (OXE) | 8.4k h + 20k h EgoScale | 800k 轨迹 (OXE) | 46 数据集 1M+ 轨迹 |
| **单卡消费级微调** | **极佳（单卡直接全训专家）** | 需 22.5GB+ (LoRA) | 需 8×A100 (OFT+) / 60GB | 需 40GB+ GPU | **极佳（单卡极快）** | 需 H100 80GB |
| **原生异步推理栈** | **内置（Client/Server + 队列 + RTC）** | WebSocket + 外部 RTC | FastAPI 同步服务 | ZMQ + 内置 RTC | 同步推理 | 同步推理 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **社区预训练规模与跨本体深度有限**：22.9k 条社区轨迹虽验证了“小而美”的可行性，但覆盖主要集中在 SO-100 等低成本桌面臂，在双臂灵巧手、移动操作和极度复杂的开放世界场景中，泛化上限仍逊于万小时级预训练的 $\pi_{0.5}$ 或 GR00T N1.7。
2. **SmolVLM2 的 OCR/文档预训练偏置**：作者在论文 Section 5 坦承，SmolVLM2 原始预训练偏重文档理解与 OCR，空间 3D 几何与物理交互先验并非最优，且默认完全冻结 VLM 限制了视觉编码器向特定机械臂视角的深度适应。
3. **异步参数敏感性**：在真机长程分拣任务（Sorting）中，直接复用 Pick-Place 调优的异步超参导致成功率由同步的 70% 降至 50%，说明队列水位 $g$ 与去重阈值 $\epsilon$ 在高动态/多阶段任务中仍需针对性整定或配合 RTC 轨迹平滑。

### 7.2 实践启示
- **“剪大 VLM 的层”好于“用更小的 VLM”**：保留强 VLM 的前一半隐藏层（16/32）并压缩至 64 Token/帧，是在边缘端压榨 VLA 性价比的通用技巧。
- **小容量动作头优先选 Flow Matching + 交错 CA/因果 SA**：当动作头仅 100M 时，Flow Matching 比 L1 回归高 +5%（与 7.5B OpenVLA-OFT 的结论形成有趣互补——大容量主干能用 L1 逼近，小专家则更依赖生成式流匹配），且动作块内用因果注意力能有效防止未来动作泄漏。
- **拥抱 LeRobot 数据集与异步推理标准**：无论是研究还是低成本真机落地，直接基于 `LeRobotDataset` 与 `lerobot.inference` / `remote_inference` 构建系统，即可零摩擦在 SmolVLA、ACT、Diffusion Policy、$\pi_0$/$\pi_{0.5}$、GR00T 等 30 余种策略间一键切换与公平消融。

### 7.3 完整参考文献
1. Shukor, M., Aubakirova, D., Capuano, F., Kooijmans, P., Palma, S., Zouitine, A., Aractingi, M., Pascal, C., Russi, M., Marafioti, A., Alibert, S., Cord, M., Wolf, T., & Cadene, R. (2025). *SmolVLA: A Vision-Language-Action Model for Affordable and Efficient Robotics*. arXiv:2506.01844.
2. Cadene, R., Alibert, S., Soare, A., Gallouedec, Q., Zouitine, A., Palma, S., Kooijmans, P., Aractingi, M., Shukor, M., Aubakirova, D., Russi, M., Capuano, F., Pascal, C., Choghari, J., Moss, J., & Wolf, T. (2024–2026). *LeRobot: State-of-the-Art Machine Learning for Real-World Robotics in Pytorch*. GitHub: `huggingface/lerobot`.
3. Marafioti, A., Zohar, O., Farré, M., Noyan, M., Bakouch, E., Cuenca, P., Zakka, C., Allal, L. B., Lozhkov, A., Tazi, N., Srivastav, V., Lochner, J., Larcher, H., Morlon, M., Tunstall, L., von Werra, L., & Wolf, T. (2025). *SmolVLM: Redefining small and efficient multimodal models*. arXiv:2504.05299.
4. Black, K., et al. (2024). *$\pi_0$: A Vision-Language-Action Flow Model for General Robot Control*. arXiv:2410.24164.
5. Black, K., Galliker, M. Y., & Levine, S. (2025). *Real-Time Execution of Action Chunking Flow Policies (RTC)*. arXiv:2506.07339.
