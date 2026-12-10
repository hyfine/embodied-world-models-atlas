# Motus 与 GigaWorld-Policy 深度对比解析：中国两大主流开源 WAM 架构演进（三专家统一潜动作 vs 动作中心高效解耦）

---

## 0. 核心信息卡片

| 维度 | **Motus**（2025-12） | **GigaWorld-Policy / 0.6**（2026-03 → 2026-11） |
|---|---|---|
| **论文标题** | *Motus: A Unified Latent Action World Model*（arXiv:2512.13030，2025-12-15） | *GigaWorld-Policy: An Efficient Action-Centered World–Action Model*（arXiv:2603.17240，2026-03-18；代码主分支已演进至 **GWP06**，arXiv:2611.40739，2026-11-30） |
| **开源仓库** | [`thu-ml/Motus`](https://github.com/thu-ml/Motus)（本地：`open_repos/WAM/Motus`） | [`open-gigaai/giga-world-policy`](https://github.com/open-gigaai/giga-world-policy)（本地：`open_repos/WAM/giga-world-policy`） |
| **社区热度（2026-12）** | **1,323 Stars** / 84 Forks（开源 WAM 排名第 8），Apache-2.0 | **1,422 Stars** / 109 Forks（开源 WAM 排名第 6），Apache-2.0 |
| **研发机构** | 清华大学 TSAIL 实验室（朱军团队）& 北京大学 & 地平线（Hongzhe Bi, Hengkai Tan, Shenghao Xie, Hang Su, Jun Zhu 等） | 极佳科技 GigaAI & 清华大学（GigaWorld Team: Angen Ye, Boyuan Wang, Zheng Zhu 等） |
| **模型底座与规模** | **三专家 MoT（~8B）**：Wan2.2-5B（生成专家）+ Qwen3-VL-2B（冻结 VLM + 理解专家）+ Action Expert（$d=1024$，30 层） | **2026-03 论文版**：Wan2.2-5B 共享块因果 DiT；**2026-11 开源 GWP06 版**：升级为 **双专家 MoT**（`CasualWorldActionTransformer_MoT`，Visual + Action $d=1024$）与 **94 维跨灵巧手/双臂统一接口** |
| **范式定位** | **“大一统”三模态联合 WAM**：UniDiffuser 独立双流匹配 + 光流潜动作三阶段预训练，推理期完整联合预测（动作密、视频疏） | **“动作中心”高效解耦 WAM**：训练期以动作条件前向视频预测为稠密正则监督，**推理期跳过未来视频分支**直出动作块（A100 上 **360 ms**，较 Motus 快 **9×**） |
| **核心贡献** | 1. **Tri-model Joint Attention 三专家 MoT** 无损融合 VLM（理解）+ VGM（视频生成）+ 动作专家，统一 VLA/WM/IDM/VGM/Joint 五种模式；<br>2. **光流 DC-AE 潜动作（14D）+ 三阶段训练与六层数据金字塔**，使动作专家也能在无动作视频上大规模预训练；<br>3. RoboTwin 2.0 达 **88.66% / 87.02%**，AC-One 真机均值超越 $\pi_{0.5}$ **+48.4 pp**。 | 1. 揭示“推理期高延迟（Motus 3231 ms）反噬真机闭环纠偏”，提出 **Action-Centered 因果掩码**（动作只看当前帧+状态，未来帧看当前帧+动作）；<br>2. 10,000 小时具身视频预训练（Ego4D/EgoDex/OXE/AgiBot）+ 推理期可选跳过未来帧，A100 上 **360 ms** 实现 **9× 提速且真机反超 Motus +7 pp（83% vs 76%）**；<br>3. GWP06 登顶 **Bench2Dex（64.64 / 51.37%）** 与 **HandsOn（23.4% / Core-50 30.8%）** 灵巧手榜单。 |

---

## 1. 问题动机与范式定位：2025 底 → 2026 春中国 WAM 的两条代表性分岔

2025 年底至 2026 年初，中国具身智能社区在 Wan2.2-5B 开源视频底座上几乎同时走出了两种截然不同、极具对照价值的 WAM 设计哲学：

1. **Motus（2025-12）：“能力最大化、全能大一统（All-in-One Unified Foundation）”**
   - **核心痛点**：纯 VLM-based VLA 缺物理动力学先验；纯视频 WAM（如 UWM、DreamZero）缺 VLM 的 3D 空间定位与高层语义理解；同时跨本体动作空间不统一，导致**动作专家（Action Expert）始终无法像 VLM/VGM 那样在互联网/人类无标注视频上预训练**。
   - **解法**：把 **Qwen3-VL-2B**（理解）、**Wan2.2-5B**（视频生成）和 **Action Expert** 通过 **Tri-model Joint Attention** 拼成三专家 MoT，配合 **UniDiffuser 独立时间步**统一五种分布；更通过 **DPFlow 光流 $\to$ DC-AE $\to$ 14 维潜动作**让动作专家也能吃下六层数据金字塔。
   - **代价**：推理期需运行三专家且与视频联合去噪（即便视频抽帧为动作的 1/6），单次 A100 推理高达 **3,231 ms**。

2. **GigaWorld-Policy（2026-03）：“控制中心化、训推彻底解耦（Action-Centered & Deployment-First）”**
   - **核心痛点**：作者通过真机实测尖锐指出，**推理速度与真机闭环成功率强耦合**——高延迟（如 Motus 的 3.2 s、Cosmos-Policy 的 1.4 s）会严重拉低控制更新频率并削弱纠错能力；且推理期把视频错误传递给动作头反而引入额外漂移。
   - **解法**：反其道而行之，确立 **Action-Centered（动作中心）** 信息流：$T_o, T_s \to T_a \to T_f$（先由当前观测与状态预测动作，再让未来稀疏视频帧条件于该动作做前向动力学正则）。由于动作 $T_a$ 在注意力上**完全不依赖未来视频 $T_f$**，部署时直接传零长度未来帧，实现 **360 ms 极速推理（较 Motus 快 9×）**，同时在真机上反而取得更高成功率（83% vs 76%）！

---

## 2. 整体架构拆解

### 2.1 论文原图对照

#### Motus：三专家 MoT 架构与“动作密、视频疏”预测

![Motus Architecture](../figures/motus/fig1_p2.png)
> *原图来源：Motus Paper Fig. 1, PDF 第 2 页 —— Motus 三专家 MoT 架构：视频生成专家（Wan2.2-5B）、动作专家与理解专家（Qwen3-VL-2B）各自保持独立 FFN/AdaLN，通过 30 层 **Tri-model Joint Attention** 深度交互，并由独立流匹配时间步 $(\tau_v, \tau_a)$ 协调。*

![Motus Action-Dense Video-Sparse](../figures/motus/fig2_p4.png)
> *原图来源：Motus Paper Fig. 2, PDF 第 4 页 —— Motus 的“动作密、视频疏（Action-Dense Video-Sparse）”预测机制：将视频帧率降采样为动作频率的 1/4–1/6，在平衡双模态 token 数量的同时保持高频平滑动作控制。*

#### GigaWorld-Policy：延迟-成功率帕累托前沿与四大范式对比

![GigaWorld-Policy Latency vs SR](../figures/gigaworld_policy/fig1_p1.png)
> *原图来源：GigaWorld-Policy Paper Fig. 1, PDF 第 1 页 —— 单卡 A100 推理延迟与真机成功率对比：GigaWorld-Policy 以 **360 ms** 延迟和 **83%** 真机成功率稳居左上角帕累托最优，较 Motus（3231 ms, 76%）快 9× 且高 7 pp。*

![GigaWorld-Policy Paradigm Comparison](../figures/gigaworld_policy/fig2_p2.png)
> *原图来源：GigaWorld-Policy Paper Fig. 2, PDF 第 2 页 —— 四类范式演进：（a）VLM-VLA 加辅助未来监督；（b）双向联合 WAM（Motus/Cosmos-Policy，推理必算视频）；（c）视频→IDM 两阶段（LingBot-VA，推理延迟叠加）；（d）GigaWorld-Policy 动作中心 WAM（训练期视频前向动力学监督，推理期未来视频可选跳过）。*

### 2.2 两大架构核心拓扑并列对比（Mermaid）

```mermaid
flowchart LR
    subgraph MotusArch["Motus: 三专家 MoT + UniDiffuser (推理联合生成)"]
        direction TB
        M_VLM["冻结 Qwen3-VL-2B<br/>末层隐状态 -> mlp3x_silu<br/>-> UndExpert (d=512, 30L)"]
        M_VID["Wan2.2-5B Video Expert<br/>(d=3072, 24H, τ_v)<br/>+ T5 Cross-Attn"]
        M_ACT["Action Expert (d=1024, 30L, τ_a)<br/>Stage2: 14D 光流 DC-AE 潜动作<br/>Stage3: 14D 真实关节动作"]
        M_ATTN["Tri-model Joint Attention x 30<br/>(Q/K/V 均投射至 24x128 WAN 空间拼接)<br/>全双向耦合 -> 动作密、视频疏联合去噪"]
        M_VLM & M_VID & M_ACT --> M_ATTN
    end

    subgraph GWPArch["GigaWorld-Policy / GWP06: 动作中心因果解耦 (推理跳过未来帧)"]
        direction TB
        G_OBS["当前多视角拼接帧 T_o (t_v=0)<br/>+ 文本 T_l + 状态 T_s (Cross-Attn)"]
        G_ACT["动作块 T_a (32x94 / 48xD, t_a)<br/>仅 attend {T_o, T_a}<br/>严禁看未来视频 T_f!"]
        G_FUT["稀疏未来帧 T_f (步长 Δ=12, K=4)<br/>attend {T_o, T_a, T_f}<br/>[训练期前向动力学监督 / 推理期传入空张量]"]
        G_DIT["论文版: Wan2.2-5B 共享块因果 DiT<br/>GWP06 开源版: CasualWorldActionTransformer_MoT<br/>(Visual Expert + Action Expert d=1024)"]
        G_OBS --> G_DIT
        G_ACT --> G_DIT
        G_FUT -.->|"仅训练启用 / 推理期 T_f=∅"| G_DIT
    end
```

---

## 3. 核心算法与数学公式

### 3.1 Motus：UniDiffuser 独立双流匹配 + 光流潜动作三阶段预训练

1. **五模式统一分布与独立 Rectified Flow 时间步 $(\tau_v, \tau_a)$**：
   Motus 沿袭 UWM/UniDiffuser 思想，但在现代 **Rectified Flow（Flow Matching）** 框架下为视频流与动作流分配各自独立的流匹配调度器（`fm_train_scheduler` 与 `fm_train_scheduler_action`，均采用 `shift=5.0`），通过组合 $(\tau_v, \tau_a)$ 覆盖五种范式：
   - **VLA**：$p(a_{t+1:t+k} \mid o_t, \ell)$（$\tau_v$ 置纯噪）；
   - **WM（世界模型）**：$p(o_{t+1:t+k} \mid o_t, a_{t+1:t+k})$（$\tau_a = 0$ 干净动作）；
   - **IDM（逆动力学）**：$p(a_{t+1:t+k} \mid o_{t:t+k})$（$\tau_v = 0$ 干净未来帧）；
   - **VGM（视频生成）**：$p(o_{t+1:t+k} \mid o_t, \ell)$（$\tau_a$ 置纯噪）；
   - **Joint（默认联合推理）**：$p(o_{t+1:t+k}, a_{t+1:t+k} \mid o_t, \ell)$（双流同步去噪）。

   联合流匹配训练损失为：
   $$\mathcal{L}_{\text{Motus}} = w_v\,\mathbb{E}\bigl\|v_\theta^{\text{vid}}(z_{\tau_v}, \tau_v, a_{\tau_a}, \tau_a \mid u, c) - \dot{z}_{\tau_v}\bigr\|_2^2 + w_a\,\mathbb{E}\bigl\|v_\theta^{\text{act}}(\cdot) - \dot{a}_{\tau_a}\bigr\|_2^2$$
   其中 $u$ 来自冻结的 Qwen3-VL-2B 经 `vlm_adapter` 投射出的理解专家隐特征。

2. **基于光流的 14 维潜动作（Optical-Flow Latent Actions）与三阶段六层金字塔**：
   - 使用 **DPFlow** 计算相邻帧的稠密 RGB 光流图，送入 **DC-AE（Deep Compression Autoencoder）** 编码为 $4 \times 512$ 特征并压缩至 **14 维向量 $z_t$**（精准对齐双臂 14-DoF 机械臂动作维度）；同时利用 Curobo 采样的任务无关数据（Task-Agnostic Data）施加少量真实动作监督，锚定潜空间与可行物理运动流形。
   - **三阶段训练管线**：Stage 1 在人类第一视角 + 仿真 + 多机器人视频上预训练视频生成专家（Wan2.2）；Stage 2 用光流潜动作 $z_t$ 在全量多源视频上**联合预训练全部三专家（冻结 VLM）**，使动作专家提前掌握通用物理运动先验；Stage 3 切回目标本体真实动作微调（加载权重时跳过 `action_expert.input_encoder` 与 `decoder`）。

### 3.2 GigaWorld-Policy：动作中心分解与单向因果隔离掩码

1. **动作中心（Action-Centered）概率分解（Paper Eq. 2–3）**：
   不同于“先视频后动作（IDM）”或“双向纠缠（Joint）”，GigaWorld-Policy 将策略分解为**当前观测到动作**以及**动作驱动的前向稀疏视频演化**：
   $$(a_{t:t+p-1},\, c_t) \sim g_\Theta(\cdot \mid o_t, s_t, l), \qquad (o_{t+\Delta},\, o_{t+2\Delta},\, \dots,\, o_{t+K\Delta}) \sim g_\Theta(\cdot \mid o_t, s_t, l, c_t)$$
   其中多视角图像拼合为单张复合图 $o_t^{\text{comp}} = \text{Compose}(o_t^{\text{left}}, o_t^{\text{front}}, o_t^{\text{right}})$，稀疏预测步长默认 $\Delta = 12$（动作块长度 $p = 48$ 时仅预测 $K = 4$ 帧未来观测，去除帧间冗余）。

2. **单向隔离因果注意力掩码（Paper Fig. 4 & `mot_ops.py:visibility`）**：
   记当前观测隐帧为 $T_o$（前缀长度 `prefix`）、稀疏未来隐帧为 $T_f$、动作块为 $T_a$（本体状态 $T_s$ 在 GWP06 代码中经 `state_encoder` 拼入语言 Cross-Attention 的 `context`）：
   - $T_o$ 仅 attend 到自身 $T_o$（严禁泄露未来 $T_f$ 与 $T_a$）；
   - **$T_a$ 仅 attend 到 $\{T_o, T_a\}$（完全屏蔽未来视频 $T_f$）**；
   - **$T_f$ 可 attend 到 $\{T_o, T_a, T_f\}$**（前向动力学：看着正在去噪的动作块预测未来画面！）。

3. **训练目标与推理期零视频流匹配（Paper Eq. 10–12）**：
   - 预训练阶段在 **~10,000 小时**具身视频（Ego4D 3500h + OXE 3500h + AgiBot 2500h + EgoDex 800h + DROID 350h + RoboMind 300h + SSv2 200h）上优化纯视频流匹配损失 $\mathcal{L}_{\text{video}}$；
   - 后训练联合优化 $\mathcal{L}_{\text{all}} = \lambda_{\text{video}}\mathcal{L}_{\text{video}} + \lambda_{\text{action}}\mathcal{L}_{\text{action}}$；
   - **推理期**直接构造零帧未来输入（$T_f = \emptyset$），仅沿动作流 ODE $\frac{\mathrm{d}a(s)}{\mathrm{d}s} = g_\Theta(a(s), s \mid T_l, T_s, T_o)$ 积分 10 步即输出连续动作块（如需可视化未来视频，也可复用缓存的 KV-Cache 按需再解码 $T_f$）。

---

## 4. 源码深度剖析

### 4.1 本地仓库真实目录对比

```text
open_repos/WAM/Motus/
├── models/
│   ├── motus.py                # [核心] Motus / VideoModule / UndModule / ActionModule (Tri-model Joint Attn)
│   ├── action_expert.py        # ActionExpert (d=1024, 30L, AdaLN, wan_action_qkv)
│   ├── und_expert.py           # UndExpert (d=512, 30L, vlm_adapter=mlp3x_silu)
│   └── wan_model.py            # WanVideoModel 封装 (Wan2.2-5B)
├── data/latent_action/         # 光流潜动作数据集与分位数统计工具
├── train/train.py              # DeepSpeed ZeRO-1/2 训练入口
└── inference/{real_world, robotwin}/Motus/

open_repos/WAM/giga-world-policy/   # (主分支已迭代至 GigaWorld-Policy-0.6 / GWP06!)
├── world_action_model/
│   ├── models/
│   │   ├── transformer_wa_casual_mot.py # [核心] CasualWorldActionTransformer_MoT (Visual + Action 双专家, 94D)
│   │   ├── mot_ops.py                   # [核心] visibility() 隔离掩码 / block_forward() / forward_mot()
│   │   ├── transformer_wa_casual.py     # 因果 DiT 基础组件与 RoPE
│   │   └── flow.py                      # schedule(shift=5.0) & masked_flow_step()
│   ├── transforms/action_contract94.py  # 94 维跨双臂/灵巧手统一动作契约
│   └── trainer/gwp_trainer.py           # 联合视频-动作流匹配训练器
├── scripts/inference.py                 # [核心] GWPPolicy: 传 noisy_latents=reference[:, :, :0] 实现动作直出
└── benchmarks/{bench2dex, handson}/     # Bench2Dex 与 HandsOn 灵巧手基准适配
```

### 4.2 关键代码机制逐行核查

1. **Motus 的三专家联合注意力实现（`Motus/models/motus.py` L204–285）**：
   - `UndModule.extract_und_features()` 先冻结运行 `Qwen3VLForConditionalGeneration`（包含 Qwen3-VL 特有的 `deepstack_visual_embeds`），取出末层隐状态经 `vlm_adapter` 映射至 512 维；
   - 在 `VideoModule.process_joint_attention()` 中，每一层将 `norm_action`（1024 维）经 `torch.einsum("BTD,KNDE->KBTNE", ..., action_block.wan_action_qkv)` 投射到 WAN 的 `24 × 128` 空间，将 `norm_und`（512 维）经 `und_block.wan_und_qkv` 也投射到同一 `24 × 128` 空间，然后连同 `norm_video` 一并送入 `wan_layer.self_attn(..., action_q/k/v, und_q/k/v)` 计算全序列长度 `L_v + L_a + L_u` 的三模态联合注意力！
   - 注意 `Motus.__init__` 中的 `load_pretrain_weights()` 逻辑：Stage 2（潜动作预训练）向 Stage 3（目标真机微调）迁移时，自动过滤跳过 `action_expert.input_encoder` 和 `action_expert.decoder`，保留全部 30 层 Transformer 交互权重。

2. **GigaWorld-Policy（GWP06）动作中心掩码与零视频推理（`giga-world-policy/world_action_model/models/mot_ops.py` & `scripts/inference.py`）**：
   - **论文版 vs 开源 GWP06 演进**：2026-03 论文采用单栈共享 QKV 的 Wan2.2-5B DiT；而当前仓库主分支已演进为 **GWP06（2026-11）**，升级为 `CasualWorldActionTransformer_MoT` 双专家 MoT（`visual_expert` + `action_expert` 1024 维，94 维统一动作契约），同时完美保留了动作中心掩码！
   - 看 `mot_ops.py:visibility()`（L86–95）：
     ```python
     mask[:video, :video] = True
     mask[video:, video:] = True
     mask[:prefix, prefix:video] = False   # 当前观测帧不看未来视频
     mask[video:, :prefix] = True          # 动作仅看当前观测帧 (不看 prefix:video 未来帧!)
     mask[prefix:video, video:] = True     # 未来视频看动作 (前向动力学监督!)
     ```
   - 看 `scripts/inference.py:GWPPolicy.predict()`（L78–92）：推理时将 `noisy_latents=reference[:, :, :0]`（时间维为 0 的空张量！）传入模型，配合 `flow.py:masked_flow_step()` 仅对 94 维中当前本体激活通道（`active_mask`）执行 10 步 shifted Euler 积分（`shift=5.0`），彻底免去未来视频 token 计算！

---

## 5. 实验结果与关键消融对比

### 5.1 同台对决：RoboTwin 2.0 50 任务（Clean vs Randomized，单位：%）

| 方法 | 推理延迟 (A100) | RoboTwin Clean | RoboTwin Rand. | 均值 | 备注 |
|---|---:|---:|---:|---:|---|
| $\pi_{0.5}$ | **225 ms** | 42.98 | 43.84 | 43.4 | Motus/GWP 论文同口径 40k steps 微调 |
| X-VLA | — | 72.80 | 72.84 | 72.8 | VLA 强基线 |
| Motus (w/o Pretrain) | 3,231 ms | 77.56 | 77.00 | 77.3 | 仅从 Wan2.2+Qwen3-VL 微调 |
| Motus (Stage 1 仅视频预训练) | 3,231 ms | 82.86 | 81.86 | 82.4 | 视频预训练带来 +5.1 pp |
| **Motus (完整 Stage 2 潜动作预训练)** | 3,231 ms | **88.66** | **87.02** | **87.8** | 潜动作预训练再增 **+5.4 pp**（总 +10.5 pp） |
| **GigaWorld-Policy (2026-03)** | **360 ms (9× 快)** | 87.0 | 85.0 | **86.0** | 几乎追平 Motus，速度快 **9 倍** |

### 5.2 真机直接 PK（AgileX PiPER 4 任务，A100，GigaWorld-Policy Tables 3–4）

| 方法 | A100 推理延迟 | Clean Desk | Scan QR | Sweep Trash | Stack Bowls | **真机均值** |
|---|---:|---:|---:|---:|---:|---:|
| $\pi_{0.5}$ | **225 ms** | 75% | 55% | 65% | 80% | 69% |
| GigaBrain-0 | 452 ms | 70% | 65% | 60% | 75% | 68% |
| Cosmos-Policy | 1,413 ms | 65% | 50% | 45% | 70% | 58% |
| **Motus** | 3,231 ms | 80% | **75%** | 70% | 80% | **76%** |
| **GigaWorld-Policy** | **360 ms** | **90%** | **75%** | **75%** | **90%** | **83% (+7 pp)** |

### 5.3 各自关键亮点消融与最新进展

- **Motus 真机跨平台长程表现（Motus Paper Table 3）**：在 **AC-One** 双臂（9 项复杂任务，如磨豆冲咖啡、烤面包、按屏幕字母按键）平均部分成功率达 **63.22%**（$\pi_{0.5}$ 仅 14.79%，无预训练 Motus 25.86%）；在 **Agilex-Aloha-2**（5 项任务）达 **59.30%**（饮水机接水 96% vs $\pi_{0.5}$ 62%）。
- **GigaWorld-Policy 关键消融（Tables 5–7 & Figs. 7–8）**：
  - **训练期预测未来帧数（步长 $\Delta$ 消融，Table 5，$p=48$）**：不预测未来帧（$K=0$）真机均值仅 **60%**；$\Delta=12$（仅预测 $K=4$ 帧稀疏未来）飙升至 **83%（+23 pp！）**；过密（$\Delta=4$, 76%）或过疏（$\Delta=48$, 76%）均次优；
  - **两阶段预训练剥离（Table 7）**：从头训练 45% $\to$ 仅 Wan 视频初始化 57% $\to$ 仅 10k h 具身视频预训练 73% $\to$ 两者结合 **83%**，且随具身预训练数据比例（0%→10%→20%→40%→80%→100%）单调攀升（57%→66%→71%→75%→78%→83%）；
  - **10× 样本效率（Fig. 7）**：仅用 **10%（5 条）** 真机示教即可追平 $\pi_{0.5}$ 全量（50 条）的 69% 成功率；
  - **单向因果掩码优于双向自注意（Table 6）**：不仅提速 9×，真机成功率（83% vs 81%）和未来视频质量（PSNR 28.41 vs 27.87）均小幅占优。
  - **GWP06（2026-11/12）灵巧手突破**：仓库最新代 GWP06 引入人类视频灵巧手学习与 94D 契约，在 **Bench2Dex**（64.64 分 / 51.37% SR）和 **HandsOn**（23.4% 总成功率 / 30.8% Core-50）双双登顶。

---

## 6. 同类 WAM 横向对比

| 模型 | 架构范式 | 是否含 VLM 理解专家 | 推理期是否生成未来视频 | 单步推理延迟 | 无动作视频利用机制 | 最适用场景 |
|---|---|---|---|---|---|---|
| **Motus** (Tsinghua, 2025-12) | 3-Expert MoT (Qwen3-VL + Wan2.2 + Action) | **是（2B Qwen3-VL）** | 是（联合去噪，1/4–1/6 抽帧） | ~3,231 ms (A100) | **DPFlow 光流 DC-AE 14D 潜动作**预训练 | 强语义理解/复杂长程指令（按键、多步厨电） |
| **GigaWorld-Policy / 0.6** (GigaAI, 2026-03/11) | 动作中心因果 DiT → GWP06 双专家 MoT | 否（T5 文本 Cross-Attn） | **否（可选跳过，$T_f=\emptyset$）** | **360 ms (A100)** | 10k h 具身/人类视频预训练 + GWP06 人类灵巧手 | 低延迟高频闭环控制 & 高自由度灵巧手操作 |
| **Fast-WAM** (Tsinghua, 2026-03) | Wan2.2-5B + ActionDiT-1B (MoT) | 否（T5 Cross-Attn） | **否（单次首帧 KV-Cache）** | **190 ms (RTX 5090D)** | 训练期视频共训（不强制具身预训练） | 极致低延迟、低门槛单阶段后训练 |
| **LingBot-VA** (Robbyant, 2026-01) | 因果自回归交错扩散 (Wan2.2-5B) | 否（T5 Cross-Attn） | 是（3 步部分去噪至 $s=0.6$） | 异步 FDM 隐藏 2× | 16k h 跨本体视动预训练 | 强非马尔可夫长时记忆（RoboTwin 92.9%） |
| **DreamZero** (NVIDIA, 2026-02) | 14B Wan2.1 块级自回归 DiT | 否（umT5 + CLIP） | 是（Flash 版 1 步高噪态） | 150 ms (GB200) / 0.6–3 s (H100) | `has_real_action=0` 仅算视频损失 | 高度异构非重复数据零样本未见动作泛化 |
| **RynnVLA-002** (DAMO, 2025-11) | Chameleon-7B 离散自回归 + 连续头 | **是（统一 Chameleon）** | 策略模式否 / WM 模式是 | 单次并行 L1 头（高频） | 1:1 混训动作条件世界模型 | 兼具语言理解与低数据真机防过拟合 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 各自局限性
- **Motus 的核心短板**：（1）推理延迟过大（A100 约 3.2 s），限制了动态扰动下的高频闭环修正；（2）光流 DC-AE 潜动作受相机视角剧烈晃动、光照变化与背景运动干扰，对头戴动态人类视频的噪声较敏感；（3）三专家（VLM+VGM+Action）总参数约 8B，训练显存与多阶段数据工程复杂度高。
- **GigaWorld-Policy 的核心短板**：（1）推理跳过未来视频且仅条件于当前帧，缺少跨块自回归长时记忆（如计数/探索）与测试时视觉规划能力；（2）不含 VLM 理解专家，面对需要 OCR 读字（如 Motus 的屏幕按键任务）或开放语义推理的指令不如三专家或双系统架构；（3）0.6 开源版虽已开源完整训练/推理与 94D 契约，但截至 2026-12 预训练权重仍在陆续发布中。

### 7.2 架构选型与工程实践启示
1. **中国 WAM 在 2026 年的显著趋同**：对比 Fast-WAM（2026-03-17）与 GigaWorld-Policy（2026-03-18）可见，两支独立团队在相隔一天内得出了几乎完全一致的核心结论——**“训练期稀疏未来视频预测（$\Delta=12, K=4$）提供决定性的物理表征正则（+23 pp），而推理期跳过未来帧换取 4×–9× 实时提速反而在真机闭环中收益更高！”**
2. **如何组合两者之长？** 未来最理想的工程形态正浮出水面：用 **GigaWorld-Policy / Fast-WAM 的动作中心单向掩码 + 稀疏未来监督** 作为高频 System 1（200–360 ms，可选开启视频预测用于可视化/离线 RL），并在需要强语义读屏与空间推理的任务上通过 **Motus 式轻量理解专家** 或外接 System 2 VLM（如 GR00T 2 的 Agentic WAM API）补齐语义短板。

### 7.3 参考文献
1. Bi, H., Tan, H., Xie, S., Wang, Z., Huang, S., Liu, H., Su, H., & Zhu, J. (2025). *Motus: A Unified Latent Action World Model*. arXiv:2512.13030.
2. GigaWorld Team (GigaAI) (2026). *GigaWorld-Policy: An Efficient Action-Centered World–Action Model*. arXiv:2603.17240.
3. GigaWorld Team (GigaAI & Tsinghua) (2026). *GigaWorld-Policy-0.6: Learning Dexterous Manipulation from Human Videos*. arXiv:2611.40739.
4. Yuan, T., Dong, Z., Liu, Y., & Zhao, H. (2026). *Fast-WAM: Do World Action Models Need Test-time Future Imagination?*. arXiv:2603.16666.
5. Bao, F., et al. (2023). *One Transformer Fits All Distributions in Multi-Modal Diffusion at Scale* (UniDiffuser). ICML 2023.
6. Chen, J., et al. (2024). *Deep Compression Autoencoder for Efficient High-Resolution Diffusion Models* (DC-AE).
