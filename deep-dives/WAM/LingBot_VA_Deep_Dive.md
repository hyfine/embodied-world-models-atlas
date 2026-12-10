# LingBot-VA 深度技术解析：因果自回归视频-动作扩散世界模型与异步闭环控制

---

## 0. 核心信息卡片

| 维度 | 详细信息 |
|---|---|
| **论文标题** | *Causal World Modeling for Robot Control*（arXiv:2601.21998，2026-01-29） |
| **开源仓库** | [`Robbyant/lingbot-va`](https://github.com/Robbyant/lingbot-va)（本地：`open_repos/WAM/lingbot-va`） |
| **社区热度（2026-12）** | **2,006 Stars** / 195 Forks（开源 WAM 综合热度排名第 3），License: Apache-2.0 |
| **研发机构** | Robbyant / 蚂蚁集团（Lin Li, Qihang Zhang, Yiming Luo, Yujun Shen, Yinghao Xu 等） |
| **模型底座与规模** | **Wan2.2-5B**（30 层，48 通道 4×16×16 因果 VAE）：论文版为非对称双流 MoT（$d_v=3072, d_a=768$，总计 **5.3B**）；开源首版仓库（2026-01-29 起）为**共享主干（Shared Backbone）**版本，独立视频/动作输入输出投影与时间步条件编码器 |
| **预训练数据规模** | 约 **16K 小时**跨本体操作数据（AgiBot、RoboMind、InternData-A1、OXE-OpenVLA、UMI、RoboCOIN 及自采数据），统一 **30 维双臂动作接口**，训练 **1.4T tokens** |
| **范式定位** | **因果自回归扩散式 WAM** —— 将视频隐帧与动作块按时间交错（Interleaved）编排进同一因果序列，先部分去噪未来视频再经隐式 IDM 解码动作，并引入 **FDM-Grounded 异步推理管线** |
| **核心贡献** | 1. **交错式因果视频-动作自回归扩散**：打破双向 chunk 扩散的“失忆症”与反因果缺陷，借助持久化 KV-Cache 支撑长程记忆与闭环真实观测反馈注入；<br>2. **带噪声历史增强（Noisy History Augmentation）与部分去噪（Partial Denoising）**：视频仅积分 3 步至 $s=0.6$（而非完整 $s=1.0$），大幅压缩视频生成耗时而不损动作精度；<br>3. **FDM 锚定异步推理管线（FDM-Grounded Async）**：用前向动力学模型（FDM）基于最新真实观测“重算”正在执行动作对应的未来视觉态，克服朴素异步漂移，实现 **2× 任务提速**；<br>4. 在 **RoboTwin 2.0（Easy 92.93% / Hard 91.55%）**、**LIBERO（均值 98.5%，Long 98.5%）** 及 6 项真机长程/精密/柔性任务上全面超越 $\pi_{0.5}$ 与 Motus。 |

---

## 1. 问题动机与范式定位

### 1.1 直击现有 VLA 与双向 WAM 的三大痛点

LingBot-VA 在论文开篇指出了前代具身范式的两个结构性瓶颈：
1. **传统前馈 VLA 的“表征纠缠（Representation Entanglement）”与无记忆性**：单一网络被迫从稀疏的 $(o_t, a_t)$ 监督中同时学习视觉语义、物理演化与底层运动控制，样本效率低；且仅凭瞬时观测做反应式映射，无法处理非马尔可夫长程任务（如“精准擦盘子 6 次”或“开过右箱为空后转向左箱”）。
2. **既有双向块扩散 WAM（如 UVA、UWM）的三大闭环缺陷**：
   - **反应滞后（Reactivity Gap）**：整段开环生成耗时过长，无法吸收执行中突发扰动；
   - **长时失忆（Limited Long-Term Memory）**：块间独立去噪、不持久化历史 KV，长程轨迹易漂移；
   - **因果违背（Causality Violation）**：块内双向注意力让未来 token 反向影响过去，与物理时间箭头及实时反馈流天然冲突。

### 1.2 范式定位：概念解耦（动力学 + IDM）× 架构统一（单因果交错序列）

LingBot-VA 巧妙结合了**级联式 WAM 的清晰概率分解**与**联合式 WAM 的单模型深度共享**：
- **概念上分两阶段**（先视觉动力学预测、再逆动力学解码）：
  $$z_{t+1:t+K} \sim p_\theta(\cdot \mid z_{\le t}, a_{<t}, c), \qquad a_{t:t+K-1} \sim g_\psi(\cdot \mid \hat{z}_{t+1:t+K}, z_{\le t}, a_{<t}, c)$$
  注意两阶段都同时条件于观测历史 $z_{\le t}$ **和动作历史 $a_{<t}$**——这与 DreamZero（仅视频进 KV-Cache）形成鲜明对比，使历史动作轨迹显式编码本体位姿演化。
- **架构与推理期**：单模型内通过交错 token 序列 `[z_t, a_{t,1..τ}, z_{t+1}, ...]` 共享注意力与 KV-Cache；**推理期保留未来视频去噪**，但采用**部分去噪（3 步积分至 $s=0.6$）+ FDM 异步流水线**解决实时性瓶颈。

---

## 2. 整体架构拆解

### 2.1 论文原图与整体框架

![LingBot-VA Overview](../figures/lingbot_va/fig1_p2.png)
> *原图来源：Paper Fig. 1, PDF 第 2 页 —— LingBot-VA 能力全景：涵盖互联网+机器人视频预训练、真机长程/精密/柔性物体操作、RoboTwin/LIBERO 仿真 SOTA，以及长程记忆与 10–50 条示教的高样本效率。*

![LingBot-VA Framework Overview](../figures/lingbot_va/fig2_p4.png)
> *原图来源：Paper Fig. 2, PDF 第 4 页 —— LingBot-VA 因果自回归扩散架构：基于 Wan2.2-5B 初始化视频流，与动作流在统一交错序列中通过混合注意力与持久化 KV-Cache 交互，先预测未来隐帧再反推连续动作块。*

### 2.2 双流 MoT 设计与开源代码实现对照（Mermaid）

```mermaid
flowchart TB
    subgraph ObsEncode["多视角观测与统一动作编码"]
        Cam["多视角 RGB (cam_high, left/right wrist)<br/>RoboTwin 支持 T-shape 拼接"]
        SVAE["WanVAEStreamingWrapper<br/>(Wan2.2 因果 VAE: 4x16x16, z_dim=48)"]
        T5["冻结 T5 文本编码器<br/>(max_len=512, Cross-Attn)"]
        ActNorm["30D 统一动作接口<br/>(每臂 7 EEF + 7 Joint + 1 Gripper)<br/>Quantile [-1, 1] 归一化"]
    end

    subgraph Model["WanTransformer3DModel (30 Layers, 24 Heads, d=3072)"]
        V_Emb["patch_embedding_mlp (1,2,2)<br/>+ condition_embedder (视频时间步)"]
        A_Emb["action_embedder (Linear 30->3072)<br/>+ condition_embedder_action (动作时间步)"]
        RoPE["WanRotaryPosEmbed (3D RoPE)<br/>grid_id: 视频帧号 2k, 动作帧号 2k+1"]
        Blocks["WanTransformerBlock x 30<br/>• 训练: FlexAttnFunc 块因果+滑窗掩码<br/>• 推理: Slot-based KV-Cache (is_pred 标记)"]
        Heads["proj_out (视频速度场 48*4)<br/>action_proj_out (动作速度场 30)"]
    end

    subgraph AsyncLoop["闭环执行与异步推理管线 (VA_Server)"]
        V_Loop["1. 视频流匹配去噪 (3 步至 s=0.6)<br/>末步 update_cache=1 (is_pred=True)"]
        A_Loop["2. 动作流匹配去噪 (10 步至 s=1.0)<br/>读取预测视频 KV, 输出连续动作块"]
        Exec["3. 机械臂异步执行当前动作块<br/>并采集真实观测帧与真实状态"]
        Feedback["4. _compute_kv_cache:<br/>clear_pred_cache() 清除预测槽<br/>真实观测+动作以 update_cache=2 永久写入<br/>(异步模式叠加 FDM 重锚定预测态)"]
    end

    Cam --> SVAE --> V_Emb --> RoPE
    ActNorm --> A_Emb --> RoPE
    T5 --> Blocks
    RoPE --> Blocks --> Heads
    Heads --> V_Loop --> A_Loop --> Exec --> Feedback
    Feedback -->|"覆写持久化 KV-Cache"| Blocks
```

> **论文架构 vs 开源仓库实测差异说明（重要核查发现）**：
> - **论文 §3.3 & §4.2** 描述的是**非对称双流 MoT（Asymmetric Dual-Stream MoT）**：视频流使用 Wan2.2-5B（$d_v=3072$，30 层），动作流保持相同深度但宽度缩小 4×（$d_a=768$，约 350M 参数，总计 5.3B），并采用方差保持的权重插值初始化 $\alpha = \sqrt{d_v / d_a}$；
> - **实际克隆仓库 `open_repos/WAM/lingbot-va`（README News 2026-01-29 明确标注）** 率先开源的是 **Shared Backbone（共享主干）** 版本：`WanTransformer3DModel` 内部视频与动作 token 拥有独立的输入投影（`patch_embedding_mlp` vs `action_embedder`）、独立的输出头（`proj_out` vs `action_proj_out`）和独立的时间步条件编码器（`condition_embedder` vs `condition_embedder_action`），但在 30 层 `WanTransformerBlock` 中**共享 Transformer 权重**（仓库注记："Weights and code for shared backbone released! Please stay tuned for our separated version!"）。在复现或二次开发时需留意这一区别。

---

## 3. 核心算法与数学公式

### 3.1 视频稀疏化与时空交错编码

由于机器人操作视频帧间冗余大而控制频率高，LingBot-VA 将视频按 $\tau = 4$ 降采样（如 RoboTwin 50 Hz $\to$ 12.5 Hz），并与高频动作按时间顺序交错拼接：

$$S = \bigl[\, z_0,\; a_{0,1}, \dots, a_{0,\tau},\; z_1,\; a_{1,1}, \dots, a_{1,\tau},\; \dots \,\bigr]$$

在位置编码上，代码通过 `get_mesh_id()` 为视频块赋予偶数逻辑帧号 `2 * (f // chunk_size)`，为紧随其后的动作块赋予奇数逻辑帧号 `2 * (f // chunk_size) + 1`，从而在单一块因果掩码中天然保证：**第 $k$ 块动作可以看见第 $k$ 块预测视频（实现隐式 IDM），而第 $k$ 块视频只能看见此前块 $0 \dots k-1$ 的观测与动作**。

### 3.2 带噪声历史增强（Noisy History Augmentation）与联合流匹配损失

视频多步去噪是推理瓶颈。若直接截断去噪（只去噪到 $s = 0.5$ 或 $0.6$），未完全去噪的中间态 $\tilde{z}$ 会与训练期“干净历史”产生分布偏移。为此，LingBot-VA 在训练期对条件历史以概率 $p = 0.5$ 注入随机流时间 $s_{\text{aug}} \sim \mathcal{U}[0.5, 1.0]$ 的噪声（对应 `train.py` 中 `noisy_cond_prob=0.5`, `min_timestep_bd=0.5, max_timestep_bd=1.0`）：

$$\tilde{z}_t = \begin{cases} (1 - s_{\text{aug}})\,\epsilon + s_{\text{aug}}\, z_t, & \text{with probability } p = 0.5, \\ z_t, & \text{with probability } 1 - p. \end{cases}$$

基于线性流匹配插值 $x(s) = (1-s)\epsilon + s x_1$、目标速度 $\dot{x}(s) = x_1 - \epsilon$，定义三个互补损失：

1. **视觉动力学损失（Paper Eq. 11）**：
   $$\mathcal{L}_{\text{dyn}} = \mathbb{E}_{t, s, z_{t+1}, \epsilon}\left[\,\bigl\| v_\theta\bigl(z_{t+1}^{(s)}, s, \tilde{z}_{\le t}, a_{<t} \mid c\bigr) - (z_{t+1} - \epsilon) \bigr\|_2^2\,\right]$$
2. **逆动力学动作损失（Paper Eq. 12）**：
   $$\mathcal{L}_{\text{inv}} = \mathbb{E}_{t, s, a_t, \epsilon}\left[\,\bigl\| v_\psi\bigl(a_t^{(s)}, s, \tilde{z}_{\le t+1}, a_{<t} \mid c\bigr) - (a_t - \epsilon) \bigr\|_2^2\,\right]$$
3. **前向动力学锚定损失（后训练异步阶段，Paper Eq. 13）**：
   $$\mathcal{L}_{\text{fdm}} = \mathbb{E}_{t, s, \hat{z}_{t+1}, \epsilon}\left[\,\bigl\| v_\psi\bigl(\tilde{z}_{t+1}, s, z_t, a_t, \tilde{z}_{<t}, \hat{a}_{<t} \mid c\bigr) - \dot{z}_{t+1}^{(s)} \bigr\|_2^2\,\right]$$

预训练总目标为 $\mathcal{L} = \mathcal{L}_{\text{dyn}} + \lambda \mathcal{L}_{\text{inv}}$（$\lambda = 1$），并在训练中随机采样块大小 $K \in [1, 4]$（论文 §3.3 亦提及可扩展至 $[1, 8]$），使推理时可灵活在规划步长与闭环频率间权衡（部署默认 $K=4$）。

### 3.3 异步预测-执行与 FDM 锚定机制（Paper Fig. 4 & Algorithm 2）

在机械臂执行当前动作块 $a_t$ 的同时并发预测下一块 $a_{t+1}$ 时，会出现一个经典陷阱：
- **朴素异步（Naive Async）**：直接把先前预测出的视觉幻觉 $\hat{z}_t$ 留在 KV-Cache 里继续滚出 $\hat{z}_{t+1}$。由于视频模型强偏好时间平滑性，它会顺着过时的幻觉 $\hat{z}_t$ 继续编造而忽略新到达的真实观测 $z_{t-1}$，导致长程（Horizon=3）成功率从 93.2% 暴跌至 **32.9%**！
- **FDM 锚定异步（FDM-Grounded Async）**：收到上一步真实观测 $z_{t-1}$ 后，先将其与已执行动作 $a_{t-1}$ 写入永久 Cache $\mathcal{C}$；再把当前正在执行的动作 $a_t$ 写入临时 Cache $\mathcal{C}_{\text{tmp}}$，执行一次**前向动力学推理（FDM）**以真实观测 $z_{t-1}$ 为起点重算当前动作对应的最新视觉落点 $z_t = \text{FDM}(\mathcal{C}_{\text{tmp}})$，最后基于更新后的 $\mathcal{C}_{\text{tmp}} \cup \{z_t\}$ 预测下一块 $(\tilde{z}_{t+1}, a_{t+1})$。这样既隐藏了推理延迟（提速 **2×**），又将 Horizon=3 成功率拉回 **85.6%**。

---

## 4. 源码深度剖析

### 4.1 本地仓库真实目录结构（`open_repos/WAM/lingbot-va/`）

```text
open_repos/WAM/lingbot-va/
├── wan_va/
│   ├── modules/
│   │   ├── model.py                   # [核心] WanTransformer3DModel / WanTransformerBlock / WanAttention / FlexAttnFunc
│   │   └── utils.py                   # WanVAEStreamingWrapper (流式因果 VAE) 与权重加载器
│   ├── train.py                       # [核心] FSDP2 + Activation Checkpointing 联合流匹配训练器 (Trainer)
│   ├── wan_va_server.py               # [核心] VA_Server 推理/闭环 KV-Cache 更新/视频解码服务
│   ├── utils/
│   │   ├── scheduler.py               # FlowMatchScheduler (带 snr_shift)
│   │   ├── sever_utils.py             # 分布式异步 WebSocket 服务端 (run_async_server_mode / worker_loop)
│   │   └── utils.py                   # get_mesh_id / sample_timestep_id / data_seq_to_patch / save_async
│   ├── dataset/lerobot_latent_dataset.py  # 预编码 LeRobot 隐变量数据集 (MultiLatentLeRobotDataset)
│   └── configs/                       # va_robotwin_cfg.py / va_libero_cfg.py / va_franka_cfg.py 等配置
├── evaluation/
│   ├── robotwin/                      # RoboTwin 2.0 多卡评测客户端与统计脚本
│   └── libero/                        # LIBERO 评测客户端与启动脚本
└── script/
    ├── run_va_posttrain.sh            # 多卡后训练脚本
    └── run_launch_va_server_sync.sh   # 推理服务启动脚本
```

### 4.2 核心代码链路追踪

#### (1) FlexAttention 块因果训练掩码：`FlexAttnFunc._get_mask_mod()`
位于 `wan_va/modules/model.py`（L110–196）：
- `forward_train()` 将一个 batch 内四段序列拼接为单条打包长序列（并 pad 到 128 的倍数以适配 FlexAttention Block Size）：`[noisy_latent, cond_latent, noisy_action, cond_action]`，赋予 `noise_ids = [0, 1, 0, 1]`（0 表示待去噪 token，1 表示干净/带噪历史条件 token），并由 `frame_ids` 交替编码视频块（`2k`）与动作块（`2k+1`）。
- 最终复合掩码是三类允许关系的并集再与序列归属、滑动窗口求交：
  1. `clean2clean_mask & block_causal_mask`：历史条件 token 只能看更早及自身块的历史条件；
  2. `noise2clean_mask & block_causal_mask_exclude_self`：待去噪 token 只能看**严格早于当前逻辑帧号**的历史条件（例如动作块 `2k+1` 能看同块视频 `2k`，而视频块 `2k` 只能看 `<2k` 的历史）；
  3. `noise2noise_mask & block_self_mask`：待去噪 token 仅在当前块内部做全双向自注意力；
  4. 与 `seq_mask`（隔离多条打包 episode）及 `block_window_mask`（限定滑动注意力窗口 `window_size`）取交集。
- **工程避坑点**（README 显式提示）：训练必须将 `transformer/config.json` 中 `attn_mode` 设为 `"flex"`，而推理必须改为 `"torch"` 或 `"flashattn"`，否则会触发 FlexAttention 报错。

#### (2) 双流噪声构造与联合训练步：`Trainer._add_noise()` & `_prepare_input_dict()`
位于 `wan_va/train.py`（L160–240）：
- 视频流调用 `_add_noise(..., action_mode=False, noisy_cond_prob=0.5)`：对条件分支以 50% 概率在 `[0.5, 1.0]` 区间二次加噪，实现论文中的 Noisy History Augmentation；
- 动作流调用 `_add_noise(..., action_mode=True, noisy_cond_prob=0.0, action_mask=batch_dict['actions_mask'])`：动作条件不加噪，并通过 `action_mask` 清零不同本体未使用的动作通道（适配 30 维统一接口）；
- 两条流拥有独立的 `FlowMatchScheduler`（`snr_shift` 与 `action_snr_shift` 分别配置），且 FSDP + 激活检查点（`apply_ac`）直接在 `WanTransformerBlock` 粒度切分。

#### (3) 三态 Slot 化 KV-Cache 与闭环真实观测覆写：`WanAttention` + `VA_Server`
位于 `wan_va/modules/model.py`（L340–455）与 `wan_va/wan_va_server.py`（L370–620）：
- `WanAttention` 为每层预分配固定容量的循环槽位缓存池（`k, v, id, mask, is_pred`），容量为 `(attn_window // 2) * (latent_token_per_chunk + action_token_per_chunk)`；槽位满时 `allocate_slots()` 按最旧 `id` 自动 FIFO 淘汰。
- `forward(..., update_cache)` 定义了极为精巧的**三种 Cache 语义**：
  - **`update_cache = 0`（去噪中间步）**：临时写入当前步 K/V 参与自注意力计算，算完立即调用 `restore_cache(cache_name, slots)` 回滚 mask，不污染历史缓存；
  - **`update_cache = 1`（去噪末步，临时预测态）**：将预测出的部分去噪视频（仅运行 `timesteps[:video_step]` 步，例如 3 步）写入缓存并标记 `is_pred = True`，以便紧随其后的动作去噪循环（10 步，`action_mode=True`）直接 attend 到预测的未来视觉隐帧；
  - **`update_cache = 2`（闭环真实反馈写回）**：当机械臂执行完动作块并传回真实图像与状态时，客户端发送 `obs['compute_kv_cache'] = True` 触发 `VA_Server._compute_kv_cache()`——**先调用 `self.transformer.clear_pred_cache(self.cache_name)` 一键清空所有 `is_pred == True` 的幻觉预测槽位**，再把 `WanVAEStreamingWrapper.encode_chunk()` 编码的真实观测隐帧和真实动作以 `t = 0, update_cache = 2`（`is_pred = False`）永久写入 KV-Cache，并递增 `self.frame_st_id`！
- 服务端通过 `wan_va/utils/sever_utils.py` 中的 `run_async_server_mode()` 启动异步 WebSocket 策略服务（Rank 0 接收客户端请求并通过 `dist.broadcast_object_list` 分发至多卡 Worker 并行推理）。

---

## 5. 实验结果与关键消融

### 5.1 仿真基准：RoboTwin 2.0（50 任务双臂）与 LIBERO（4 套件）

#### RoboTwin 2.0 50 任务综合对比（Paper Table 1，单位：成功率 %）

| 任务跨度 | X-VLA (Easy / Hard) | $\pi_0$ (Easy / Hard) | $\pi_{0.5}$ (Easy / Hard) | Motus (Easy / Hard) | **LingBot-VA (Easy / Hard)** | 相对次优提升 |
|---|---:|---:|---:|---:|---:|---:|
| Horizon = 1 | 81.6 / 82.5 | 66.5 / 61.6 | 85.1 / 80.2 | 91.0 / 90.6 | **94.18 / 93.56** | +3.2 / +3.0 |
| Horizon = 2 | 59.3 / 55.9 | 66.1 / 54.7 | 79.3 / 73.0 | 85.2 / 80.9 | **90.35 / 86.95** | +5.2 / +6.1 |
| Horizon = 3（长程） | 61.2 / 66.0 | 61.6 / 50.2 | 78.6 / 67.4 | 85.0 / 84.2 | **93.22 / 93.28** | **+8.2 / +9.1** |
| **50 任务均值** | 72.9 / 72.8 | 65.9 / 58.4 | 82.7 / 76.8 | 88.7 / 87.0 | **92.93 / 91.55** | **+4.2 / +4.6** |

*关键趋势*：任务步长越长（Horizon 1 $\to$ 3），LingBot-VA 的领先幅度单调扩大（Easy +3.2 $\to$ +8.2 pp，Hard +3.0 $\to$ +9.1 pp），直接印证因果 KV-Cache 长时记忆的价值。

#### LIBERO 四套件对比（Paper Table 2，3 种子 × 500 trials = 1500 trials/suite，单位：%）

| 模型 | Spatial | Object | Goal | Long | **Average** |
|---|---:|---:|---:|---:|---:|
| OpenVLA | 84.7 | 88.4 | 79.2 | 53.7 | 76.5 |
| $\pi_0$ | 96.8 | 98.8 | 95.8 | 85.2 | 94.1 |
| OpenVLA-OFT | 97.6 | 98.4 | **97.9** | 94.5 | 97.1 |
| X-VLA | 98.2 | 98.6 | 97.8 | 97.6 | 98.1 |
| **LingBot-VA (Ours)** | **98.5 ± 0.3** | **99.6 ± 0.3** | 97.2 ± 0.2 | **98.5 ± 0.5** | **98.5** |

### 5.2 真机部署、样本效率与长时记忆专项评测

- **6 项真机任务（每任务仅 50 条示教微调，Paper Fig. 1 & Fig. 5）**：覆盖长程（Make Breakfast、Unpack Delivery）、精密（Insert Tubes、Pick Screws）与柔性物体（Fold Clothes、Fold Pants），LingBot-VA 平均 **Progress Score 79.2% / Success Rate 65.4%**，全面超越 $\pi_{0.5}$（59.2% / 39.2%）。
- **低数据样本效率（Paper Fig. 8）**：在 Make Breakfast 上，仅用 10 / 25 / 50 条示教时，LingBot-VA 进度分达到 **61.1% / 81.7% / 97.0%**，显著领先 $\pi_{0.5}$ 的 45.5% / 60.0% / 73.0%；RoboTwin Easy 仅 5 / 10 条示教时同样领先 +10.3 / +7.5 pp。
- **非马尔可夫时序记忆专项（Paper Fig. 9）**：在 **Wipe Plate**（精确计数擦拭 6 次）和 **Search Box**（右箱为空后不重复开右箱而转向左箱）两项显式记忆任务中，LingBot-VA 分别接近 **100%**（$\pi_{0.5}$ 仅约 47%–50%，接近无记忆随机猜测）。

### 5.3 核心消融实验（Paper Table 3 & Fig. 7，RoboTwin 2.0 Easy）

| 消融维度 | 变体配置 | Easy All | H=1 | H=2 | H=3 | 结论洞察 |
|---|---|---:|---:|---:|---:|---|
| 基线 | **LingBot-VA (Sync)** | **92.9%** | **94.2%** | **90.4%** | **93.2%** | 最高精度基准 |
| 部署管线 | **FDM-Grounded Async** | **90.4%** | 92.5% | 87.7% | **85.6%** | **2× 执行提速**，仅微降 2.5 pp |
| 部署管线 | Naive Async（无 FDM） | 74.3% | 83.3% | 70.3% | **32.9%** | 长程严重漂移，证明 FDM 重锚定不可或缺 |
| 预训练价值 | 仅 Wan2.2-5B 直接微调 | 80.6% | 84.9% | 76.3% | 67.6% | 16K 小时视动预训练带来 **+12.3 pp**（H=3 达 **+25.6 pp**）增益 |
| 动作流初始化 | Copy Init ($\alpha=\sqrt{d_v/d_a}$) vs Random / Share | — | — | — | — | Random Init 梯度剧烈震荡且收敛慢；方差保持拷贝初始化最稳最快（Fig. 7） |

---

## 6. 同类 WAM 横向对比

| 模型 | 核心底座与规模 | 视频-动作组织形式 | 推理期视频生成方式 | 历史记忆与闭环机制 | 异步推理策略 | 代表性能 |
|---|---|---|---|---|---|---|
| **LingBot-VA** (2026-01) | Wan2.2-5B（5.3B MoT / 5B 共享） | **交错序列** $[z_t, a_t, z_{t+1}, \dots]$ + 因果扩散 | 部分去噪（3 步至 $s=0.6$） | 真实观测+动作双写入 Slot KV-Cache | **FDM 锚定异步**（2× 提速） | RoboTwin Easy 92.9% / Hard 91.6%；LIBERO 98.5% |
| **DreamZero** (2026-02) | Wan2.1-I2V-14B | 块内联合 + **仅视频进 KV-Cache** | 完整去噪或 Flash 1 步高噪态 | 真实视频帧 $t=0$ 覆写 KV-Cache | 后台异步 + 2-GPU CFG + DiT Cache | DROID Seen SR 75%，异构零样本泛化强 |
| **Motus** (2025-12) | 3-Expert MoT (VLM+Wan2.2+Action, 8B) | UniDiffuser 独立双噪 + 潜动作预训练 | 完整联合（动作密、视频疏） | 单窗口（非跨块持久化 Cache） | 同步 chunk 推理 | RoboTwin Easy 88.7% / Hard 87.0% |
| **Fast-WAM** (2026-03) | Wan2.2-5B + Qwen2.5-VL | MoT + 训练期单向隔离掩码 | **推理期完全跳过视频** | 无跨块视频缓存 | 单步直接输出动作（190 ms） | RoboTwin / LIBERO 高频低延迟 |
| **Cosmos Policy** (2026-01) | Cosmos-Predict2-2B | 隐帧注入（动作/状态/价值同为隐帧） | 一步联合去噪（可 Best-of-N） | 单步历史条件 | 同步 / 规划重采样 | LIBERO 98.5%、RoboCasa 67.1% |
| **RynnVLA-002** (2025-11) | Chameleon-7B 离散自回归 + 连续头 | 离散图文动作统一流 + 连续并行动作头 | 推理策略模式跳过图像生成 | 自回归多步历史（有窗口截断） | 连续动作头并行解码 | LIBERO 97.4%，兼顾视觉模拟与高速控制 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 核心局限性
1. **开源版本与论文版存在架构差**：截至 2026-12，公开权重为共享主干（Shared Backbone）版，尚未释放论文中的非对称 MoT（350M 轻量动作流）分支权重，导致动作去噪 10 步仍需穿过完整 5B 主干。
2. **开源推理服务暂未内置论文的异步 FDM 编排**：`wan_va_server.py` 当前实现的是同步 chunk 推理 + 显式 `compute_kv_cache` 回调协议，工程落地若要达到论文中 2× 的 FDM-Grounded Async 吞吐，需在客户端/调度层自行按 Algorithm 2 维护 `ObsQueue` 与临时 Cache 分支。
3. **重度依赖 16K 小时多本体视动预训练**：消融表显示若跳过视动预训练直接从 Wan2.2-5B 微调，RoboTwin 掉点达 12.3 pp（Horizon=3 掉 25.6 pp），说明从零复现成本较高。
4. **动作分布依赖 30 维固定通道映射**：对于灵巧手（高自由度多指手）或移动底盘+全身控制，30 维双臂槽位需要重新扩展映射与统计归一化。

### 7.2 工程实践启示
- **用“带噪历史增强 + 部分去噪”破除视频扩散延迟魔咒**：动作头不需要像素级完美的未来视频，只要训练时见过 $s \in [0.5, 1.0]$ 的未完全去噪视频特征，推理时仅用 3 步视频去噪即可提供充足的动力学条件。
- **异步推理必须警惕“视觉平滑性陷阱”**：视频生成模型天然倾向延续旧幻觉，在异步流水线中绝不能直接把过期预测塞进 KV-Cache，必须用轻量 FDM 基于最新真值观测重新锚定当前状态。
- **槽位化 KV-Cache 区分 `is_pred` 极为优雅**：在 `WanAttention` 中将预测槽位与真实观测槽位打标隔离，推理后一键 `clear_pred_cache()` 再写入真实观测，是所有自回归闭环 WAM 值得直接复用的工程范式。

### 7.3 参考文献
1. Li, L., Zhang, Q., Luo, Y., Yang, S., Wang, R., Shen, Y., & Xu, Y. (2026). *Causal World Modeling for Robot Control* (LingBot-VA). arXiv:2601.21998.
2. Team Wan (2025). *Wan: Open and Advanced Large-Scale Video Generative Models* (Wan2.2-TI2V-5B). arXiv:2503.20314.
3. Liang, W., et al. (2024). *Mixture-of-Transformers: A Sparse and Scalable Architecture for Multi-Modal Foundation Models*. arXiv:2411.04996.
4. Chen, T., et al. (2025). *RoboTwin 2.0: A Scalable Data Generator and Benchmark with Strong Domain Randomization for Robust Bimanual Robotic Manipulation*.
5. Liu, B., et al. (2023). *LIBERO: Benchmarking Knowledge Transfer for Lifelong Robot Learning*. NeurIPS 2023.
6. Bi, H., et al. (2025). *Motus: A Unified Latent Action World Model*. arXiv:2512.13030.
