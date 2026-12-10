# Genie 系列（Genie 1 → 2 → 3 → 4）深度解析：交互式生成世界模型的范式奠基与代际演进

---

## 0. 核心信息卡片

| 维度 | Genie 1（学术奠基） | Genie 2（3D 交互跃迁） | Genie 3（实时长记忆里程碑） | Genie 4（全模态导演级仿真） |
|---|---|---|---|---|
| **发布时间与载体** | **2024-02**（**ICML 2024 Best Paper**，arXiv:2402.15391） | **2024-12**（Google DeepMind 官方技术博客） | **2025-08**（Google DeepMind 官方技术博客） | **2026-10**（Google DeepMind 官方博客 & Model Card） |
| **机构与开源状态** | Google DeepMind — **全系列闭源**（Genie 1 公开完整论文与全部架构/训练细节；Genie 2–4 公开技术博客、能力边界与示范评测） | 同左 | 同左 | 同左 |
| **本地归档路径** | 档案：`open_repos/WM/closed_source/Genie/README.md`；论文：`papers/WM-3/240223_Genie_...pdf` | 同左 | 同左 | 同左 |
| **核心规模与规格** | **10.7B（~11B）参数**（10.1B Dynamics + 200M Tokenizer + LAM）；20 万小时无动作 2D 平台游戏视频（清洗后 6.8M 视频 / 30k 小时）；~1 FPS / 16 帧记忆 | 大规模 3D 基础世界模型；单图生成丰富 3D 可玩世界（支持键鼠、最长约 60 秒交互、物理/NPC/光照/水面模拟） | **720p @ 24 FPS 实时流式交互**；**分钟级空间记忆一致**；**Promptable World Events（文本实时干预世界事件）** | **原生同步音频生成** + **Gemini 导演级（Director）长程叙事与交互引导** + 更高保真通用物理仿真 |
| **核心历史定位** | **定义“Generative Interactive Environments”新范式**：首次从**纯无标注互联网视频（无动作、无文本）**无监督学出可控潜动作空间（LAM）与逐帧交互基础世界模型 | 验证视频基础世界模型可充当通用 3D 具身智能体（如 SIMA）的无限开放式评测与训练沙盒 | 首次同时打通“**高清 720p + 24FPS 实时 + 分钟级持久一致 + 实时事件注入**”，直接点燃 2026 年开源实时世界模型浪潮 | 迈向视听一体、语言导演可控、面向娱乐与具身通用仿真的下一代世界引擎 |

---

## 1. 问题动机与范式定位

### 1.1 从“被动视频生成”到“生成式交互环境（GIE）”
2023–2024 年间，文生视频模型（Phenaki、Gen-2、Sora 等）虽能生成流畅视频，但控制粒度停留在**整段视频级别（Video-level）**的静态文本提示；而传统强化学习世界模型（Dreamer、IRIS、GAIA-1、UniSim）虽能做到**逐帧动作控制（Frame-level）**，却严重依赖昂贵的**“视频 + 真实动作标签”配对数据**，根本无法吞吐互联网上数以百万小时计的无标注视频。

Genie 1 精准切中这一范式断层（Paper Table 1）：

| 模型类别 | 训练数据需求 | 控制粒度 |
|---|---|---|
| 传统 World Models | Video + Actions | Frame-level（逐帧） |
| 传统 Video Models | Video + Text | Video-level（整段） |
| **Genie（Generative Interactive Environments）** | **Video-Only（零动作、零文本标签）** | **Frame-level（逐帧可控）** |

Genie 1 提出一个震撼性的科学问题：**仅观看 20 万小时不含任何按键记录的互联网游戏视频，模型能否无监督地“反向发明”出一套一致的离散潜动作接口（Latent Action Space），使人类或 AI 仅凭一张手绘草图、照片或 AI 生成图就能立刻“步入画面并逐帧操控”？**

### 1.2 从 Genie 1 到 Genie 4 的四代主线演进逻辑
Genie 1 在论文结论中直白地指出了自身三大瓶颈：**（1）仅限 2D 平台游戏与极短 16 帧记忆；（2）推理速度仅 ~1 FPS；（3）缺乏高维 3D 物理与多模态语义引导**。此后的 Genie 2 → 3 → 4 几乎沿着这三条缺口逐代精准爆破：
- **Genie 1（2024-02）**：攻克**无动作视频自监督潜动作学习（LAM）**与 **ST-Transformer** 11B 扩展律；
- **Genie 2（2024-12）**：攻克**单图到 3D 可玩开放世界**（键鼠控制、第一/第三人称、刚体/流体/烟雾/重力/NPC 交互，支持 10–60 秒一致生成），验证 SIMA 通用智能体可在生成世界中完成指令；
- **Genie 3（2025-08）**：攻克**实时性（720p / 24 FPS）与分钟级长期空间记忆**（离开视野数分钟回头仍保持几何与物体恒常），并首创 **Promptable World Events**（交互中途用自然语言即时改变天气、引入新物体或改写环境事件）；其技术路线还直接赋能了 Waymo World Model 等多传感器闭环驾驶仿真；
- **Genie 4（2026-10）**：攻克**多模态感官完整性与高层意图可控性**，引入**原生端到端环境音频/交互音效生成**，并深度融合 **Gemini 导演系统**实现复杂多阶段场景演化与精细物理/叙事编排。

---

## 2. 整体架构拆解

### 2.1 Genie 1 完整三组件架构（论文完整公开）

![Genie 1 单图生成可交互世界](../figures/genie/fig1_p1.png)
*原图来源：Paper Fig. 1, PDF 第 1 页（Genie 1 将文生图、手绘草图、真实照片等分布外单图即时转化为可逐帧执行潜动作 A/B 的交互世界）*

![Genie 1 多样化反事实轨迹生成](../figures/genie/fig2_p2.png)
*原图来源：Paper Fig. 2, PDF 第 2 页（从相同起始 Prompt 出发，通过施加不同潜动作序列生成完全不同但物理一致的交互轨迹）*

Genie 1 的所有三大核心模块均建立在统一的 **ST-Transformer（Spatiotemporal Transformer）** 骨架之上：
- **ST-Transformer 块设计（Paper Section 2 & Fig. 4）**：每个 Block 依次串联 **Spatial Attention**（帧内 $1 \times H \times W$ 互关注，计算量随帧数 $T$ 呈**线性**而非二次增长）→ **Causal Temporal Attention**（同空间位置跨 $T$ 帧施加严格因果掩码）→ **单一 FFN**（刻意省去 Spatial Attention 后的 FFN，将省下的参数预算全部用于加深/加宽模型，论文证实显著提点）。

三大核心模块协同链路如下（总计 **10.7B 参数**，在 256 颗 TPUv5p 上以 batch=512 训练 125k 步，总计 942B tokens）：
1. **ST-ViViT Video Tokenizer（~200M 参数，非对称编解码）**：
   - Encoder（12 层，512 维，8 头，patch size 4）+ 更重的 Decoder（20 层，1024 维，16 头）；
   - VQ-VAE 离散码本大小 `num_codes = 1024`，潜维 `latent_dim = 32`；由于采用因果 ST-Transformer，每个离散 token $z_t$ 自然融合了历史帧 $x_{1:t}$ 的时序动态；
2. **Latent Action Model（LAM，纯像素输入 VQ-VAE）**：
   - **极其关键的设计**：LAM 的编码器接收**原始连续像素帧 $x_{1:T}$**（而非离散化后的 token $z_{1:T}$，避免丢失细微运动），经 20 层 ST-Transformer 编码器推断相邻两帧之间的离散潜动作 $\tilde{a}_t \in \{0, \dots, |A|-1\}$；
   - **极小动作瓶颈 $|A| = 8$**：强制把一切帧间变化压缩进仅 8 个离散码本向量（`num_codes=8, latent_dim=32`），迫使模型只编码玩家可控的主导动作语义（如左移、右移、跳跃、蹲下），同时天然适配人类键盘游玩；
   - LAM 解码器仅根据历史帧 $x_{1:t}$ 与潜动作 $\tilde{a}_t$ 重建下一帧 $\hat{x}_{t+1}$，**训练结束后整个 LAM 编解码器全部丢弃，只保留 8 个向量的动作码本供推理期人类/AI 索引！**
3. **MaskGIT Autoregressive Dynamics Model（10.1B 参数）**：
   - 接收历史视频离散 tokens $z_{1:T-1}$ 与**停止梯度（stop-grad）的潜动作嵌入 $\tilde{a}_{1:T-1}$**；
   - **Additive Action Embedding**：论文发现将动作向量**直接相加**到帧 token 上（而非序列拼接）能显著提升生成可控性；
   - 训练期按随机比例 $r \sim U(0.5, 1.0)$ 掩码 $z_{2:T-1}$ 并以交叉熵预测被掩码位置；推理期给定初始图编码 $z_1$ 与玩家选择的动作索引 $a_t \in [0, 8)$，在每帧内执行多步 **MaskGIT 并行迭代解码**生成 $\hat{z}_{t+1}$，再经 Tokenizer Decoder 还原像素帧。

```mermaid
flowchart TB
    subgraph Train["Genie 1 训练期 (Video-Only: 20万小时无动作视频)"]
        X["原始视频帧 x_{1:T}"]
        X --> Tok["ST-ViViT Video Tokenizer<br/>(VQ-VAE, 1024 码本, 因果编码)"]
        Tok --> Z["离散视频 Tokens z_{1:T}"]
        X --> LAMEnc["Latent Action Model Encoder<br/>(ST-Transformer, 原始像素输入)"]
        LAMEnc --> VQ["8 码本离散瓶颈 |A|=8<br/>(可玩潜动作 ã_{1:T-1})"]
        VQ -->|仅训练期重建监督 x̂_{t+1}| LAMDec["LAM Decoder (推理期丢弃)"]
        Z & VQ -->|stop-grad + Additive Emb| Dyn["10.1B MaskGIT ST-Transformer Dynamics<br/>(随机掩码率 0.5~1.0, 交叉熵预测 ẑ_{2:T})"]
    end

    subgraph Infer["Genie 1 推理期 (丢弃 LAM 编解码器, 仅留 8 向量码本)"]
        Prompt["任意单图 Prompt x_1<br/>(草图/照片/文生图)"] --> TokE["Tokenizer Encoder → z_1"]
        User["玩家/策略选离散键 a_t ∈ [0..7]"] --> CB["查表 VQ 码本 → ã_t"]
        TokE & CB --> DynInf["10.1B Dynamics MaskGIT 迭代采样 ẑ_{t+1}"]
        DynInf --> TokD["Tokenizer Decoder → 下一帧 x̂_{t+1}"]
        DynInf -.->|自回归写回 16 帧窗口| DynInf
    end
```

### 2.2 Genie 2 → Genie 3 → Genie 4 架构演进推导图谱

```mermaid
flowchart LR
    G1["Genie 1 (2024-02)<br/>11B · 2D 平台游戏<br/>ST-Transformer + LAM(|A|=8)<br/>MaskGIT 离散自回归<br/>~1 FPS · 16 帧记忆"]
    G2["Genie 2 (2024-12)<br/>3D 开放世界交互<br/>键鼠连续/离散控制<br/>最长 ~60s 物理/NPC 模拟<br/>面向 SIMA 智能体评测"]
    G3["Genie 3 (2025-08)<br/>720p @ 24 FPS 实时流式<br/>分钟级空间记忆一致<br/>Promptable World Events<br/>赋能 Waymo World Model"]
    G4["Genie 4 (2026-10)<br/>原生同步音频生成<br/>Gemini Director 长程导演引导<br/>全模态物理与交互仿真引擎"]

    G1 -->|离散 2D → 3D 连续扩散/自回归| G2
    G2 -->|因果流式少步采样 + 长程记忆机制| G3
    G3 -->|音画联合建模 + 多模态大语言导演| G4
```

---

## 3. 核心算法与数学公式

### 3.1 Genie 1 三模块目标函数与直通量化
1. **Video Tokenizer（因果 ST-ViViT VQ-VAE）**：对视频序列 $x_{1:T}$ 编码为离散索引 $z_{1:T} \in \{1,\dots,1024\}^{T\times D}$，最小化标准 VQ-VAE 重建与码本承诺损失：
   $$\mathcal{L}_{\text{tok}} = \|x_{1:T} - \hat{x}_{1:T}\|_2^2 + \|\mathrm{sg}[E(x)] - e_z\|_2^2 + \beta \|E(x) - \mathrm{sg}[e_z]\|_2^2$$
2. **Latent Action Model（无监督离散动作瓶颈）**：编码器基于全序列因果上下文 $x_{1:t+1}$ 推断 $x_t \to x_{t+1}$ 之间发生的潜动作 $\tilde{a}_t \in \mathcal{C}_A$（$|\mathcal{C}_A|=8$），解码器仅靠 $(x_{1:t}, \tilde{a}_t)$ 重建下一帧像素：
   $$\tilde{a}_t = \mathrm{VQ}_8\big(E_{\text{LAM}}(x_{1:t+1})\big), \qquad \mathcal{L}_{\text{LAM}} = \sum_{t=1}^{T-1}\big\|x_{t+1} - D_{\text{LAM}}(x_{1:t}, \tilde{a}_t)\big\|_2^2 + \mathcal{L}_{\text{VQ}}(\tilde{a}_t)$$
   由于码本极小（仅 8 类），解码器无法把整张目标帧偷渡进 $\tilde{a}_t$，被迫把容量全部分配给跨帧语义一致的“可控变化因子”（移动、跳跃、机器人抓手位移）。
3. **Dynamics Model（MaskGIT 掩码动力学）**：在冻结/阻断梯度的潜动作 $\mathrm{sg}(\tilde{a}_{1:T-1})$ 与随机掩码历史 $z_{2:T-1} \odot m$ 条件下，最大化所有被掩码未来 token 的对数似然：
   $$\mathcal{L}_{\text{dyn}} = -\sum_{t=2}^{T}\sum_{i \in \mathcal{M}_t} \log p_\theta\big(z_{t, i} \mid z_{1:t-1},\, \tilde{z}_{t, \setminus\mathcal{M}_t},\, \mathrm{sg}(\tilde{a}_{1:t-1})\big)$$

### 3.2 可控性定量指标 $\Delta_t\text{PSNR}$ 与无动作视频模仿学习
- **$\Delta_t\text{PSNR}$（Paper Section 3.1）**：传统 FVD 只能衡量画质无法衡量“动作是否真的起作用”。Genie 提出反事实可控性指标：比较给定真实轨迹推断潜动作生成的帧 $\hat{x}_t$ 与给定随机采样潜动作生成的帧 $\hat{x}'_t$ 对真值帧 $x_t$ 的 PSNR 差值（默认 $t=4$）：
  $$\Delta_t\text{PSNR} = \mathrm{PSNR}(x_t, \hat{x}_t) - \mathrm{PSNR}(x_t, \hat{x}'_t)$$
  $\Delta_t\text{PSNR}$ 越大，表明模型越忠实遵循动作输入而非忽略动作自说自话。
- **基于 LAM 的零动作视频行为克隆（Paper Section 3.3）**：冻结在互联网视频上学得的 LAM，直接给未见环境（如 CoinRun）的纯专家视频打上伪潜动作标签 $\tilde{a}_t$，训练潜动作策略 $\pi(\tilde{a}_t \mid x_t)$，最后仅用极少量（~200 样本）真实动作数据学一个**与观测无关的极小查表映射** $f: \tilde{a} \mapsto a_{\text{real}}$ 即可完成模仿学习。

---

## 4. 闭源工程实现分析与架构推导边界

> **证据边界声明**：Genie 全系列（Genie 1–4）均为 Google DeepMind 闭源模型，`open_repos/WM/closed_source/Genie/README.md` 仅归档官方链接与论文索引，**无任何官方公开代码或权重**。以下严格区分**（A）Genie 1 论文白盒验证的工程规格**与**（B）Genie 2–4 基于官方技术博客与同期开源/DeepMind 论文（如 Dreamer 4）的合理架构推导边界**。

### 4.1 Genie 1 白盒工程规格（来自论文 Appendix C & Tables 5–12）
| 模块 | 层数 | 隐藏维 `d_model` | 注意力头数 / `k/q_size` | 码本 / Patch / 潜维 | 优化器与分布式训练规格 |
|---|---:|---:|---:|---|---|
| **LAM（Encoder / Decoder）** | 20 / 20 | 1024 / 1024 | 16 / — | 8 codes, patch 16, dim 32 | 纯像素输入 `[0,1]`，解码器末层 Sigmoid |
| **Video Tokenizer（Enc / Dec）** | 12 / 20 | 512 / 1024 | 8 / 16 (64) | 1024 codes, patch 4, dim 32 | AdamW `lr=3e-4`, 300k steps, batch 384 (64 TPUv3) |
| **Dynamics Model（最终版）** | —（10.1B） | 远高于 2.7B 的 3072 | — | 16 帧窗口 | AdamW `lr=3e-5→3e-6`, batch=512, 125k steps, **256 TPUv5p**, ZeRO-3 + TP |
| **数据清洗管线** | 11M ResNet18 分类器 | 人工 10h 标 10k 片段 | — | 55M 原始 → **6.8M 精选（30k 小时）** | 仅留 ~12% 精选数据使 FVD 从 61.4 降至 **54.8** |

### 4.2 Genie 2 → 3 → 4 闭源黑盒与工程推导边界
- **从离散 MaskGIT（1 FPS）转向连续因果流式扩散/Flow（24 FPS）**：Genie 1 的 VQ-VAE + 多轮 MaskGIT 解码难以在不掉画质前提下突破 24 FPS 720p；结合同期 DeepMind **Dreamer 4**（2025-09，同厂同域，采用 Causal Tokenizer + Block-Causal 2D Transformer + Shortcut Forcing 4 步采样单卡 21 FPS）及开源界 **Self-Forcing / DMD** 共识，Genie 3 的 720p/24FPS 极可能采用**因果连续潜空间 + 极少步因果自回归扩散/流蒸馏 + 块因果 KV-Cache**；
- **分钟级空间记忆边界**：DeepMind 博客明确指出 Genie 3 的分钟级空间一致性是**从大规模视频交互训练中自发涌现并维持约 1 分钟视觉记忆**（并非先建显式 3DGS/Mesh 网格再渲染，这与 LingBot-World 的隐式记忆路线高度呼应，而非 WonderWorld/Marble 的显式 3D 路线），但具体上下文长度、滑动/稀疏注意或内部记忆压缩细节未公开；
- **Promptable World Events 与 Genie 4 原生音频 + Gemini Director**：Genie 3 将动态变化的文本条件按时间步注入流式动力学中实现中途世界改写；Genie 4 将音频潜流纳入联合时空生成并接入 Gemini 多模态推理器作为高层事件导演（类似 Cosmos 3 的 Reasoner + Generator 双塔闭环），但参数规模、音频 Tokenizer 架构与底层推理集群规格仍属完全黑盒。

---

## 5. 实验结果与关键消融（Genie 1 论文实证）

### 5.1 Scaling Law 与数据策展（Paper Fig. 9 & Table 4）
- **模型规模扩展（41M → 96M → 192M → 404M → 811M → 1.6B → 2.7B，统一 750B tokens）**：训练损失随计算量（$2.05\times 10^{20} \to 6.91\times 10^{21}$ FLOPs）呈现平滑幂律下降；增大 Batch Size（128 → 256 → 448，对应 1.9M → 6.6M tokens/step）在 2.3B 模型上同样带来单调收益；
- **数据质量压倒数量（Table 4）**：用仅 10 小时人工标注训练的 11M ResNet18 过滤器剔除含主播摄像头、菜单界面等噪声视频，将 55M 原始视频压缩至 6.8M（约 12%），同 580M 参数模型 FVD 反而从 **61.4 优化至 54.8**。

### 5.2 核心架构消融（Paper Table 2 & Section 3.4）
1. **LAM 输入空间消融（原始像素 vs 离散 Token）**：
   - 在 Platformers（2.3B–2.5B）上：Pixel-input 的可控性 $\Delta_4\text{PSNR} = \mathbf{1.91}$ 显著优于 Token-input 的 **1.33**（FVD 40.1 vs 38.8）；
   - 在 Robotics（1B）上：Pixel-input 在 FVD 与 $\Delta_4\text{PSNR}$ 上双双胜出（Token-input FVD 257.8, $\Delta_4\text{PSNR}=1.65$），证实离散化会抹除细微动作线索，LAM 必须直接看原始像素；
2. **Tokenizer 架构消融**：提出的 **ST-ViViT** 在 FVD 与 $\Delta_4\text{PSNR}$ 上同时超越纯空间 ViT 和全时空注意力 C-ViViT（C-ViViT 显存开销巨大且更易过拟合）；
3. **跨领域机器人零动作学习与 CoinRun 模仿学习（Section 3.2–3.3 & Fig. 11–15）**：
   - 在 **RT-1 + 仿真 + 209k 真机无动作视频**上训练的 2.5B Robotics Genie 达到 **FVD = 82.7**，不仅自动发现与“上/下/左”语义一致的跨场景潜动作，还学会模拟薯片袋等**可变形物体物理**；
   - 在未见过的 **CoinRun** 环境中，用冻结互联网 LAM 给专家视频打伪标签训练的潜策略，仅需 **200 个真实动作样本**做潜-实动作映射即追平拥有全部真值动作的 Oracle BC；
   - 涌现出 **3D 视差（Parallax）理解**：从 Imagen2 生成的单张静态图出发，执行移动动作时前景、中景与远景自动按不同角速度位移。

---

## 6. 同类 WM 横向对比表

| 路线类别 | 代表模型 | 动作监督方式 | 记忆与实时规格 | 开放性与核心定位 | 相对 Genie 的优劣 |
|---|---|---|---|---|---|
| **闭源交互式生成环境主线** | **Genie 1 → 2 → 3 → 4** | 无监督 LAM（v1）→ 键鼠/事件/导演（v2–4） | 1 FPS/16 帧 → **720p 24FPS 分钟级 + 原生音频** | 闭源；定义交互式基础世界模型天花板 | 交互通用性与代际引领最强，但闭源且不公开底层细节 |
| **开源实时流式交互视频 WM** | **LingBot-World / Matrix-Game 3.0** | 有监督相机位姿 / 键鼠（UE5+游戏+真世界） | **16–40 FPS @ 480p–720p**；分钟级隐式/显式 FOV 记忆 | **Apache-2.0 / MIT 开源** | 最接近 Genie 3 的开源替代方案，且 Matrix-Game 3.0 吞吐达 40FPS；开放域泛化与事件导演弱于 Genie 3/4 |
| **离线视频 WM + 想象 RL** | **Dreamer 4**（同厂 DeepMind） | 海量无标视频 + 少量键鼠对齐 | **单 H100 21 FPS @ 360p**；9.6s 记忆 | 闭源（论文完全公开）；面向复杂物体操控与离线 RL | 物体交互与游戏机制保真度远超泛化视频模型，直接支持 RL 策略训练（Genie 3 仅支持相机+单一交互键） |
| **Physical AI 工业全栈平台** | **NVIDIA Cosmos (1→2.5→3)** | 文本 + 多视角 + LiDAR + 6 类机器人动作 | 4-step 蒸馏 + FP8；Edge 4B → Super 64B | 开放权重；面向自动驾驶与机器人合成数据/策略 | 工业部署与多传感器生态无敌，且 Cosmos 3 同样走向视听全模态 MoT |
| **3D 持久化空间 WM** | **World Labs Marble/Atlas / HunyuanWorld** | 相机位姿控制 | 可导出显式 3DGS / Mesh | 闭源/部分开源；面向 3D 资产与严格几何一致 | 静态 3D 几何完美无漂移，但动态物理与实时交互事件远弱于 Genie 3/4 |
| **非生成式 JEPA / 隐空间 MBRL** | **V-JEPA 2 / LeWM / DreamerV3 / TD-MPC2** | 无动作预训练 + 机器人动作 / 奖励 | 毫秒–秒级闭环控制 | 开源；直接服务真机/仿真策略与规划 | 不生成人类可玩高清视频，但真机闭环控制效率与可验证性远高于生成式环境 |

---

## 7. 局限性、实践启示与完整参考文献

### 7.1 局限性
1. **闭源壁垒与可复现黑盒**：除 Genie 1 论文完整公开外，Genie 2/3/4 的模型权重、训练数据配比、长时记忆机制与实时采样算法均未开源，学术界与机器人开发者无法直接做二次微调或私有化闭环部署；
2. **精细物理与复杂动作空间边界**：正如 DeepMind 同门论文 Dreamer 4（Section 4.2）所指出，Genie 3 的控制接口仍偏重“相机移动 + 通用交互键”，尚不足以替代 Minecraft 完整键鼠 UI 或高自由度灵巧机械手所需的精细接触物理；此外长时互动中文字渲染、细粒度逻辑一致性与真实物理精确度仍有幻觉风险；
3. **LAM 的动作语义模糊与可解释性上限**：无监督离散潜动作虽能跨场景一致迁移，但在多主体并发运动的复杂现实视频中，单个 8 码本离散向量难以精确解耦“相机运动 vs 主体运动 vs 环境随机扰动”。

### 7.2 实践启示
- **Latent Action Model（LAM）已成具身预训练的跨界标准构件**：Genie 1 验证的“互联网纯视频无监督提取离散潜动作 → 极少真机动作接地映射”范式，直接催生了 2025–2026 年 **LAPA、UniVLA、Motus、DreamZero** 等一大批结合互联网人类视频的潜动作 VLA/WAM 模型；
- **LAM 必须吃原始像素且保持紧致瓶颈**：Genie 1 的 Table 2 消融（Pixel-input $\Delta_4\text{PSNR}$ 1.91 vs Token-input 1.33）是复现任何无监督潜动作模型必须牢记的铁律——绝不可在有损压缩后的 VQ Token 上提取潜动作；
- **从“单帧 1FPS 玩具”到“720p/24FPS + 分钟级记忆 + 原生音频 + LLM 导演”的四年演进**，实质勾勒出了通用世界模拟器的终极形态：底层由**因果流式视听视频动力学**承担感知与直觉物理，中层由**长时空间记忆**保障世界恒常性，顶层由**多模态大模型（Gemini/Reasoner）**承担语义事件导演与任务规划。

### 7.3 完整参考文献
1. Bruce, J., Dennis, M., Edwards, A., Parker-Holder, J., Shi, Y., ..., & Rocktäschel, T. (2024). *Genie: Generative Interactive Environments*. **ICML 2024 Best Paper**. arXiv:2402.15391.
2. Parker-Holder, J., Ball, P., Bruce, J., et al. (2024). *Genie 2: A Large-Scale Foundation World Model*. Google DeepMind Blog (`https://deepmind.google/blog/genie-2-a-large-scale-foundation-world-model/`).
3. Ball, P. J., Bauer, J., Belletti, F., ..., Parker-Holder, J., ..., & Rocktäschel, T. (2025). *Genie 3: A New Frontier for World Models*. Google DeepMind Blog (`https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/`).
4. Google DeepMind. (2026). *Genie 4: A New Generation of World Simulation*. Google DeepMind Blog & Model Card (`https://deepmind.google/blog/genie-4-a-new-generation-of-world-simulation/`).
5. Chang, H., Zhang, H., Jiang, L., Liu, C., & Freeman, W. T. (2022). *MaskGIT: Masked Generative Image Transformer*. CVPR 2022.
6. Villegas, R., Babaeizadeh, M., Kindermans, P.-J., et al. (2023). *Phenaki: Variable Length Video Generation from Open Domain Textual Descriptions*. ICLR 2023.
7. Hafner, D., Yan, W., & Lillicrap, T. (2025). *Training Agents Inside of Scalable World Models* (Dreamer 4). arXiv:2509.24527.
