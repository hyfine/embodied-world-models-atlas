# π₁ 深度技术解析：动作原生多模态预训练、双层级异步具身推理与长程物理自主权跃迁

> **技术报告标题**：*π₁: Action-native pre-training for long-horizon reasoning and dexterous control*（33 页，2026 年 12 月）  
> **官方博客**：*π₁: Expanding the Horizon of Physical Autonomy*（2026-12-16，[`pi.website/blog/pi1`](https://www.pi.website/blog/pi1)）  
> **原始 PDF**：[`pi1.pdf`](https://www.pi.website/download/pi1.pdf)（[alphaXiv 托管](https://www.alphaxiv.org/abs/2612.action-native-robot-reasoning-control) · Workspace 本地：`papers/Pi_Series/261216_Pi1_Action_Native_Pre_Training_for_Long_Horizon_Reasoning_and_Dexterous_Control.pdf`）  
> **机构**：Physical Intelligence (π) ｜ **发布时间**：2026-12-16 ｜ **开源状态**：闭源权重（通过 Pi API Beta 开放合作伙伴访问） ｜ **所属方向**：`VLA`

---

## 0. 一页核心结论与信息卡片

- **一句话主旨**：π₁ 彻底告别了 π₀ ~ π₀.₇“拿现成预训练 VLM 微调加动作头”的旧范式，首次提出**动作原生多模态预训练（Action-Native Multi-Modal Pre-Training）**——从**纯语言 8B Qwen3 LLM** 起步，**从零训练机器人接地视觉编码器（ViT-g/16）**，将视觉、语言、连续动作块、训练期未来视频预测与并行价值/Q 专家（连续优势分位数 q ∈ [0, 1]）在单次预训练中深度融合，并在推理期运行**任务级（1–2s）+ 运动级（~250ms）双层级异步具身推理**，把机器人在全新杂乱环境下的 **50% 物理任务视界（Physical Task Horizon）从 π₀.₇ 的 39 秒一口气拉升 10.6× 至 6 分 53 秒**，吞吐量提升 3.1× 至 **30.6 次成功/小时**。

| 核心维度 | $\pi_1$ 精确规格与一手实测（Paper + Official Blog） |
|---|---|
| **范式代差** | **Action-Native Pre-Training**：动作是与图文视频平起平坐的一等原生模态，而非事后外挂下游任务 |
| **参数与初始化** | **8B 理解骨干**（纯文本 **Qwen3-8B** 初始化，**非**现成 VLM）+ **从零训练 ViT-g/16**（NaViT 动态分辨率打包）+ 独立 **Action & Video Generation Expert** + 独立 **Value Expert**（MoT 架构） |
| **视觉与文本记忆** | 短期视觉记忆：**滑动窗口注意力**（当前多视角帧 + 前 5 帧 @ 1 Hz，恒定计算成本）；长期文本记忆：扩展 MEM，结构化维护 **`<plan>` 任务清单** + **`<memory>` 物体与状态档案（Object Dossier）** |
| **世界模型融合方式** | **训练期联合流匹配（Joint Action + Video Latent Flow Matching）** + **非对称注意力掩码**（视频看动作、动作不看未来视频）→ **推理期零视频生成开销**，彻底摆脱 $\pi_{0.7}$ 外挂 14B BAGEL 世界模型 4×H100 / 1.25s 延迟 |
| **强化学习机制** | 共享 VLM 骨干 KV Cache 的**并行 Value Expert** 同时用分布 TD 学习 $V^{\pi_{\text{ref}}}$ 与 $Q^{\pi_{\text{ref}}}$，输出**连续优势分位数 $q \in [0, 1]$**（$q=0$ 退化为 BC，$q \to 1$ 趋近最优），告别 $\pi^*_{0.6}$ 的独立价值阶段与二值标签 |
| **多级异步实时推理** | ① **Task-level reasoning（每 1–2s）**更新计划/记忆/子任务；② **Motion-level reasoning（每 ~250ms）**描述接触与双手/底盘/躯干微动作；③ **Reasoning-Effort Token** 自适应开关思考深度；④ **DFlash 投机解码**异步并发服务 |
| **核心量化突破** | 300+ 合成提示 / 8 个全新杂乱环境 / **10,000+ 回合 & 600+ 小时真机评测**：50% 物理任务视界 **6 分 53 秒**（$\pi_{0.7}$ 39s → **10.6×**；$\pi_{0.5}$ 8s；GPT-6.2 Astra 32s；Fable 5.2 20s）；吞吐 **30.6 successes/hr**（$\pi_{0.7}$ 9.9 → **3.1×**；Astra 4.6 → **6.7×**） |
| **VLM 通用智能与速度** | 56 项基准综合 **76.0%**（38 公开 **71.2%**、18 内部 **86.1%**，超越 Qwen3.6-27B **+12.0 分**），任务规划公开榜第 2（77.6%，仅差 Gemini 4 Carbon 0.7 分），中位推理延迟仅 **77 ms**（快于 Frontier API **15–53×**） |
| **跨本体零样本迁移** | 8 种未见仿真机器人平均进度 **70%**（$\pi_{0.7}$ 仅 5%，相对掉点仅 25% vs $\pi_{0.7}$ &gt;90%）；2 种未见真机（**Dexmate Vega-1P** 94%、**FANUC CRX-30iA** 96%，均值 **95%** vs $\pi_{0.7}$ 31%） |

---

## 1. 问题动机：为什么从 $\pi_0$ 系列跃迁到 $\pi_1$？

![π1 物理任务视界与吞吐量跨代跃迁](../figures/pi1/fig01_horizon_overview.png)
*原图来源：Physical Intelligence, **$\pi_1$: Action-native pre-training for long-horizon reasoning and dexterous control**, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=1), Fig. 1, PDF 第 1 页。*

> **原图解读（Fig. 1）**：左上与右上分别展示了从 2024 年 12 月的 $\pi_0$ 到 2026 年 12 月 $\pi_1$ 的 **50% 物理任务视界（Physical Task Horizon）**与**每小时成功吞吐量（Successes / hour）**的指数级跃迁；下方直观对比了任务复杂度梯度——从单技能“拿起易拉罐（秒级）”→“叠衣”→“做冰美式”→“完整烹饪烤盘晚餐（10–30 分钟级）”。

![π1 真实长程高难任务总览](../figures/pi1/fig02_complex_tasks.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=2), Fig. 2, PDF 第 2 页。*

> **原图解读（Fig. 2）**：展示了 $\pi_1$ 攻克的四项兼具复杂语义推理与精细灵巧操作的代表性长程任务——**组装电子线束**（按规格剪线、剥皮、焊锡至 XT60F 接口）、**烹饪陌生菜谱烤盘晚餐**（冰箱取菜、切西葫芦、入烤箱）、**多轮闭环调磨意式浓缩咖啡**（读萃取秒表 19s→调粗细→24s→迭代逼近目标 28s）以及**工业硬件套件称重打包**（边读电子秤克重边计数装袋封口）。

### $\pi_0 \sim \pi_{0.7}$ 暴露的两大深层结构天花板

官方论文（Sec. 1–2）与官方博客（`pi.website/blog/pi1`）一针见血地指出，尽管 $\pi_0 \sim \pi_{0.7}$ 已把单个灵巧技能做到了极高水准，但通往“像提示编程 Agent 一样提示机器人完成整件家务或工业工序”仍卡在两个本质矛盾上：

1. **“事后适配现成 VLM”的表征割裂（Post-hoc VLM Adaptation Bottleneck）**：
   过去几乎所有 VLA（包括 $\pi_0 \sim \pi_{0.7}$、OpenVLA、GR00T N1）都是先拿一个为网页图文问答训好的成品 VLM（如 PaliGemma、Gemma 3、Qwen-VL），再事后微调/共训接入机器人动作。问题在于：**视觉编码器与多模态对齐阶段从未见过“物理接触、抓取几何、力与运动后果”**，视觉表征在机器人介入之前就已经定型了！
2. **“高层只出子任务、底层瞎摸索”的推理断层（Subtask-Only Reasoning Gap）**：
   传统分层策略（如 $\pi_{0.5}$ 的子任务 CoT，或把强闭源 VLM 接在独立底层策略上面）只负责决定**“做什么（What）”**（例如 `"put the pencil in the drawer"`），却无法用常识指导**“具体怎么动（How）”**——比如遇到扁平贴桌的量角器应先推到桌边悬空再捏起，遇到立不起来的箱子应抵住棱角翻转而非硬抓，遇到合文件夹时需一只手压住另一侧防滑移。

**$\pi_1$ 的核心假设（官方博客原话提炼）**：
> **“机器人动作本身就是一种独立的一等知识源（a source of knowledge in its own right），应当从多模态预训练的第一天起，就与语言、图像、视频共同塑造模型感知世界、理解物体和规划行为的方式。”**

---

## 2. 整体模型架构：三专家 MoT + 动作原生 8B 骨干

![π1 整体模型架构图](../figures/pi1/fig03_pi1_architecture.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=4), Fig. 3, PDF 第 4 页。*

> **原图解读（Fig. 3）**：这是 $\pi_1$ 最核心的系统架构图。底部输入包含多视角历史图像（经从零训练的 Video ViT）、详细任务 Prompt、回合元数据（Quality / Speed）与连续优势分位数（如 `advantage p90`）；中部是 **8B Action-Native Multimodal VLM 理解骨干**，负责产生 `<think>` 任务推理、`<subtask>` 子任务、运动级 `<think>` 推理以及训练期离散动作 Token；右侧挂载两大独立权重专家，共享 VLM 的 KV Cache（Mixture-of-Transformers）并受 **Knowledge Insulation 停梯度保护**：① **Action & Video Generation Expert**（流匹配同时预测连续动作与训练期未来视频 VAE 潜帧）；② **Value Expert**（并行预测分布价值 $V$ 与动作价值 $Q$）。

### 2.1 形式化统一接口（Paper Eq. 1）

$\pi_1$ 接收长度为 $N$ 的交错多模态输入序列——包含自然语言 $l$、多视角图像/视频 $I$ 以及机器人本体感知状态 $s$，并统一输出中间推理文本 $l'$、连续动作块 $a' \in \mathbb{R}^{T \times d}$（关节或末端空间）与未来视频 $I'$：
$$\big(l',\; a',\; I'\big) = \pi\Big((l,\, s,\, I)_{1:N}\Big)$$

### 2.2 端到端训练与异步多级推理数据流（Mermaid）

```mermaid
flowchart TB
    subgraph INPUTS["交错多模态输入 (长度 N)"]
        VID["当前多视角帧 + 前 5 帧 @ 1Hz<br/>(NaViT 动态分辨率打包)"] --> VIT["自研 ViT-g/16 (从零训练)<br/>图文对比 + 动作ℓ1/对比 + BBox/关键点 + 深度/法线/分割"]
        TXT["任务 Prompt + 元数据 (Quality/Speed)<br/>+ 连续优势分位数 q ∈ [0,1]<br/>+ 上轮 <plan> 与 <memory> + 本体状态 s"] --> LLM
        VIT --> LLM["Action-Native VLM 理解骨干 (8B)<br/>初始化自纯语言 Qwen3-8B (非现成 VLM)<br/>Sliding-Window Visual Memory (恒定成本)"]
    end

    subgraph REASON["多层级异步具身推理 (推理期由 Reasoning-Effort Token + DFlash 投机解码加速)"]
        LLM -->|"每 1–2 s (慢循环)"| TASK_R["Task-Level Reasoning<br/>视觉核验 → 修复计划/记忆冲突 → 检查前置条件 → 输出新 <plan>/<memory>/<subtask>"]
        TASK_R -->|"条件喂入"| MOT_R["Motion-Level Reasoning (每 ~250 ms 中循环)<br/>物体空间/接触关系 → 未来数秒期望状态变化 → 双手/底盘/躯干运动指令"]
        LLM -->|"训练期离散监督"| DACT["Discretized Action Tokens (辅助表征学习)"]
    end

    subgraph EXPERTS["独立权重双专家 (共享 VLM KV Cache + Knowledge Insulation 停梯度)"]
        LLM -.->|"KV Cache (stop_grad)"| GEN["Action & Video Generation Expert<br/>条件流匹配 (OT-CFM) + 共享时间投影 + mRoPE"]
        MOT_R -->|"最新运动推理上下文"| GEN
        GEN -->|"非对称掩码：动作不看未来视频"| ACT_OUT["连续动作块 a' ∈ R^(T×d)<br/>(高频执行, 推理零视频开销)"]
        GEN -->|"训练期专属：视频看动作<br/>+ 偏高噪日程 + Video Self-Flow"| VID_OUT["未来视频 VAE 潜帧 z_{t+1}, z_{t+2}<br/>(仅训练期提供稠密接触/动力学监督)"]
        LLM -.->|"KV Cache (stop_grad)"| VAL["Value Expert (与策略同阶段并行训练)<br/>分布 TD 学习 V^{π_ref} 与 Q^{π_ref}"]
        VAL -->|"在线计算动作优势分位数 q"| TXT
    end
```

---

## 3. 五大核心技术模块逐一深潜（Paper Sec. 3.1 – 3.5）

### 3.1 从零训练的动作接地视觉编码器（Sec. 3.1 Vision Encoder）

这是 $\pi_1$ 与 $\pi_0 \sim \pi_{0.7}$ 最根本的分水岭：**不使用 SigLIP、不使用现成 Qwen3-VL ViT，而是从零训练一个 `ViT-g/16` 视觉编码器**，采用 **NaViT 风格序列打包（NaViT-style packing）**以原生支持任意/可变分辨率输入。

除常规图文对比学习（Contrastive）与图像描述（Captioning）外，Physical Intelligence 专门注入了**三类物理接地监督目标**：
1. **动作监督（Action Supervision）**：直接叠加 **$\ell_1$ 动作预测损失**与**动作对比损失（Action Contrastive Objective）**，强迫视觉特征在底层就区分“哪些视觉变化对机器人运动与抓握有因果意义”；
2. **物体细粒度接地（Object Grounding）**：将物体边界框（Bounding Boxes）与关键点（Keypoints）作为描述预测目标；
3. **稠密 3D 几何预测（Dense Prediction）**：挂载任务专属预测头，联合预测**深度图（Depth）、表面法线（Surface Normals）与语义分割掩码（Segmentation Masks）**。

> **为什么这么做有效？** 第 5.4.2 节的冻结探针实验（Fig. 16）给出了铁证：在未见数据集上，从零训练的 $\pi_1$ ViT 不仅在 5/7 项通用视觉探针上击败 Qwen3-VL（并在 NYU Depth v2 达 **87%** vs Qwen3-VL 71% / SigLIPv2 78%），更在**全部机器人专属探针上碾压对手**——腕部相机夹爪状态分类达 **95%**（SigLIPv2 72% / Qwen3-VL 69%）、IIT-AFF 交互可供性 **71 mIoU**（Qwen3-VL 仅 27）、动作 $\ell_1$ 预测误差低至 **0.109**（最优）。

### 3.2 恒定成本滑动窗口视觉记忆（Sec. 3.2 Visual Memory）

- 相比 $\pi_{0.6}$-MEM 修改 ViT 内部时空注意力，$\pi_1$ 在主干采用简洁高效的**滑动窗口注意力（Sliding-Window Attention）**：
  - 始终保持**任务 Prompt、回合元数据与优势条件全局可见**；
  - 视觉上下文固定保留**当前多视角观测 + 过去 5 帧（1 Hz 采样，即最近 5 秒稠密画面）**；
  - 推理期采用滚动缓存（Rolling Cache）：每来一帧新观测就追加进缓存、同时淘汰最旧一帧，确保无论任务跑 5 分钟还是 30 分钟，**单步视觉计算与显存开销严格保持恒定（$O(1)$）**；
  - 更早的历史状态（数分钟至半小时）则无缝交由第 3.5 节的**结构化文本计划 `<plan>` 与物体档案 `<memory>`** 承担。

### 3.3 联合动作与未来视频流匹配专家（Sec. 3.3 Action & Video Generation Expert）

在 $\pi_{0.7}$ 中，为了引入互联网/人类视频的物理世界常识，团队不得不外挂一个庞大的 **14B BAGEL 世界模型**（需 4×H100、每张子目标图异步耗时 1.25 秒）。$\pi_1$ 把这一整套世界模型能力**直接内化进了同一个 Generation Expert 中，且实现了推理期 0 额外视频延迟**！其五大精妙设计如下：

1. **单序列联合条件流匹配（Joint Action + Video Latent CFM）**：
   - 动作块 $a \in \mathbb{R}^{T \times d}$ 直接在动作空间做流匹配（沿用 $\pi_0 / \pi_{0.5}$）；
   - 未来视频先经一个**冻结的视频 VAE** 编码为潜表示 $v_{\text{future}} = \mathcal{E}_{\text{VAE}}(I')$，与动作块拼在同一序列中单次前向联合预测；
   - 训练期同步遵循 **Knowledge Insulation**：Generation Expert 读取 VLM 骨干的 KV Cache，但**其梯度绝不反传修改 VLM 骨干**。
2. **非对称因果隔离掩码（Asymmetric Attention Mask）**：
   - **带噪未来视频 Token 可以 attend 动作 Embedding**（学会“给定动作后世界会怎么变化”的正向物理动力学）；
   - **动作 Token 严格禁止 attend 未来视频 Token**！
   - **架构红利**：推理期生成动作时完全不需要跑未来视频分支（Zero inference-time video overhead），但训练期视频监督已经把丰富的接触物理、物体动力学与进度先验深刻烙印进了共享专家的权重中（设计理念与 Fast-WAM 高度呼应，但原生内嵌于 8B Action-Native MoT 之内）。
3. **解耦噪声日程（Decoupled Noise Schedules）**：
   - **动作块**：沿用 $\pi_0$ 的偏高噪声 $\beta$-分布日程；
   - **未来视频**：采用**极度偏向高噪声的噪声日程（heavily noise-skewed schedule）**——强迫模型重点学习“从当前观测 + 动作推演未来物理动态”，而不是把算力浪费在去噪打磨“已经几乎清晰的视频帧纹理”上。
4. **参数高效时间步调制 + 多视角 RoPE（mRoPE）**：
   - 用**一个全局共享时间投影 + 每层零初始化偏置（zero-initialized per-layer offsets）**调制每一层 RMSNorm，既支持动作与视频各自不同的噪声水平，又省去了逐层独立投影 MLP 的巨大参数开销；
   - 采用共享时间原点的**多视角旋转位置编码（mRoPE）+ 可学习视角嵌入**，使得部署时**丢掉某路相机或动态改变动作块长度 $T$，其余 Token 的位置编码完全不变**（极大助力跨本体零样本迁移！）。
5. **Video Self-Flow 辅助损失**：在带噪视频表征上加入自流（video self-flow）辅助目标，防止高噪声下的视频隐状态丢失语义结构。

### 3.4 连续分位数优势条件化与并行 Value Expert（Sec. 3.4 Advantage Conditioning）

$\pi_1$ 继承并全面升级了 $\pi^*_{0.6}$ 的 RECAP 优势条件离线 RL 思想，作出**三项根本升级**：

| 对比维度 | $\pi^*_{0.6}$ (RECAP, 2025.11) | $\pi_1$ (2026.12) |
|---|---|---|
| **优势表示形式** | **二值标签** $I_t \in \{\text{True}, \text{False}\}$（粗粒度好/坏切分） | **连续分位数 $q \in [0, 1]$**（如 `advantage p90`）：$q=0$ 严格对应标准 BC 模仿学习，$q \to 1$ 连续平滑提取近最优行为 |
| **学习的函数** | 仅学习状态价值函数 $V^{\pi_{\text{ref}}}$ | **同时学习 $V^{\pi_{\text{ref}}}$ 与动作价值函数 $Q^{\pi_{\text{ref}}}$**（分布 TD 学习损失），由 $Q$ 精确计算动作在当前状态下的连续分位数 $q$ |
| **训练架构与成本** | 独立 670M Gemma 3 VLM，分阶段先训价值再训策略 | **并行 Value Expert 挂载于同一 8B VLM 骨干 KV Cache**（同样受 Knowledge Insulation 停梯度保护），**与策略同步端到端预训练**，直接摊薄骨干算力并天然共享全部多模态数据与视觉记忆上下文 |

### 3.5 双层级异步具身推理与实时加速系统（Sec. 3.5 Multi-Level Embodied Reasoning）

![π1 双层级异步具身推理机制](../figures/pi1/fig04_multilevel_reasoning.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=6), Fig. 4, PDF 第 6 页。*

> **原图解读（Fig. 4）**：以“整理工作台：把青色螺丝刀和迷你钢锯放进灰盘并关抽屉”为例，完整展示了 $\pi_1$ 推理期的三层闭环——顶部接收历史观测与上一轮 `<plan>`/`<memory>`；中上层 **Task-level reasoning（每 1–2 秒）** 带坐标定位（如 `mini hacksaw (502, 364)`、`gray tray (600, 840)`）验证抓起成功、更新 `<plan>`（划掉已完成项）和 `<memory>`，并下达 `<subtask> place the mini hacksaw in the gray tray </subtask>`；中下层 **Motion-level reasoning（每 ~250 ms）** 精细描述左右夹爪几何接触状态（“左爪持锯、锯架向右伸出、右爪悬停其上未接触 → 右手向左下移动夹紧锯架再移向灰盘”）；最底层 **Action Expert** 据此高频输出连续动作块 $a_{t:t+H}$。

#### 三层结构化推理职责拆解

1. **结构化文本记忆（Plan + Object Dossier）**：
   - 在 MEM 的自然语言摘要基础上显式拆出 **`<plan>`（追踪待办与已完成子任务）**与 **`<memory>`（物体档案，记录关键物体及其实时状态，如 `fridge: both doors closed`、`screwdriver: inside the gray tray`）**；
   - 每步以上一轮记忆输出为条件，训练模型自动更新并**主动丢弃不再与当前任务相关的过期信息**，防止长程上下文膨胀。
2. **任务级推理（Task-Level Reasoning，每 1–2 秒）**：
   - ① 用任务视角描述场景：各关键物体位置（含图像坐标点）、状态与左右夹爪所持物；
   - ② **基于视觉证据核验**上一条子任务是否真正完成；
   - ③ **冲突自修复**：若观测与记忆/计划矛盾，立刻修正记忆与计划（例如发现勺子滑落桌面，或发现先关橱柜会挡住未放进去的果酱瓶，自动重排步骤！）；
   - ④ **前置条件检查**（物体是否在可达范围、夹爪是否空闲），确认后提交简短 `<subtask>`。
3. **运动级推理（Motion-Level Reasoning，每 ~250 ms，借鉴 EgoLAP `2610.08726`）**：
   - ① 描述被操作物体的当前状态及其与机器人的空间/接触关系；
   - ② 明确未来数秒内期望产生的状态变化；
   - ③ 给出**左手、右手、移动底盘与躯干**的具体协同微动作描述，并支持吸收第一视角人类视频的运动推理轨迹共训。

#### 破解“大模型推理太慢卡死真机”的三项实时化工程绝招

1. **自适应推理努力令牌（Reasoning-Effort Token）**：机器人操控中对“深度思考”的需求是**突发式（bursty）**的——大多数时间步只是平滑延续当前动作，只有遇到滑脱、卡顿或阶段切换才需要长链思考。$\pi_1$ 自己预测一个 `reasoning-effort token`，在部署时动态切换“快速低思考”与“慢速高思考”；
2. **多频异步并行解耦**：Task-level（1–2 s）、Motion-level（~250 ms）与 Action Expert（高频连续流匹配）各自按原生频率异步运行，最大程度复用共享 KV Cache；
3. **DFlash 投机解码（Speculative Decoding with DFlash Draft Head）**：为推理文本流挂载轻量级 DFlash 草稿头大幅压低自回归解码延迟（VLM 单问中位延迟压至仅 **77 ms**！）。

![π1 真机实录双层级推理案例](../figures/pi1/fig09_real_reasoning_rollouts.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=11), Fig. 9, PDF 第 11 页。*

> **原图解读（Fig. 9）**：上方 3 组真机案例展示了 **Task-level reasoning** 的三大高光能力——① **视野外空间记忆**（记住洗洁精瓶在水槽右侧台面，先移动底盘再抓取）；② **物理滑脱自恢复**（视觉检测到木勺从右爪滑落台面，立刻中断放置去重新捡起）；③ **动态重排阻塞步骤**（拒绝机械执行“关柜门”，因发现草莓果酱还在台面上、先关门会挡住后续入柜）。下方 3 组展示 **Motion-level reasoning** 如何用物理常识指导灵巧技巧——把贴桌量角器**推向桌沿悬空再抓**、左手稳住笔身右手微抬逆时针旋转**同轴盖笔帽**、右手压住文件夹右侧防书脊滑动同时左手掀起左侧合拢！

---

## 4. 评测革新：借 METR 思想建立“物理任务视界（Physical Task Horizon）”基准

![8 个全新杂乱家庭与商用评测环境](../figures/pi1/fig05_eight_unseen_envs.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=7), Fig. 5, PDF 第 7 页。*

> **原图解读（Fig. 5）**：8 个在训练集中完全未曾出现、且全部采用新购物品、真实凌乱摆放的家庭与商用环境——家庭厨房、浴室台面、仓库打包站、家庭办公桌、小学教室、咖啡馆、餐厅餐桌、车库工作台。

过去机器人评测常陷入“挑 3–5 个简单单步抓取刷高分”的困境。Physical Intelligence 受 **METR Time Horizon**（衡量编程 Agent 可自主完成任务时长）启发，设计了迄今最严苛的通用机器人长程评测协议（Sec. 4）：

- **规模**：**300+ 条程序化合成的多样复杂提示** × **8 个全新杂乱环境**，累计执行 **10,000+ 个真实回合、超过 600 小时真机评测**；
- **时长定义（防重复作弊）**：每项任务的时长定义为**资深人类遥操作员在同一机器人上成功完成该任务的几何平均时间**，且**严禁机械重复**（叠 100 件 T 恤只算 1 件），确保时长越长、语义与物理复杂度越高（从 12 秒 1 步关抽屉，一直延伸到 21 分钟 103 步双人晚宴上菜清桌）；
- **核心指标**：
  1. **Physical Task Horizon（物理任务视界）**：把“完成超过 50% 步骤”定义为“有意义的进度（meaningful progress）”，拟合各时长下模型达到该阈值的概率曲线，取 **50% 概率对应的专家遥操作时长**作为该模型的物理任务视界；
  2. **Success Throughput（成功吞吐量，Successes / hour）**：每小时实际挂钟时间完成的完整成功任务数，同时考核**成功率、运动速度与少犯错能力**；
- **事后训练集语义泄漏核查（透明度极高）**：按任务时长四分位核对训练集语义相似 Prompt 比例——最短四分位（8–30s）49%、第二四分位（30–60s）21%、第三四分位（1–2.5 min）仅 **3%（2/75）**、最长四分位（2.5–32 min）**0%（0/75，100% 全新任务）**！

---

## 5. 全景实验结果与深度消融分析（Paper Sec. 5 + Official Blog）

### 5.1 物理任务视界与吞吐量：跨越数量级的加速曲线

![600 小时评测四大核心曲线](../figures/pi1/fig07_horizon_throughput_curves.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=9), Fig. 7, PDF 第 9 页。*

> **原图解读（Fig. 7）**：四象限完整呈现 600+ 小时评测结果——左上（对数时长 vs 任务进度拟合曲线）、右上（50% 物理任务视界对数时间演化，呈清晰指数爬坡）、左下（平均任务进度）、右下（每小时成功吞吐量）。

| 模型 | 发布时间 | 50% 物理任务视界 (Horizon) | 成功吞吐量 (Successes / hr) | 相对 $\pi_1$ 倍差 |
|---|---|---:|---:|---|
| **$\pi_1$（完整版）** | **2026-12** | **6 分 53 秒（413 s）** | **30.6 / hr** | **基准（当前旗舰）** |
| $\pi_1$-dev2（内部迭代 2） | 2026 下半年 | 2 分 10 秒（130 s） | — | 视界仅 $\pi_1$ 的 31% |
| $\pi_1$-dev1（内部迭代 1） | 2026 下半年 | 1 分 11 秒（71 s） | — | 视界仅 $\pi_1$ 的 17% |
| **$\pi_{0.7}$** | 2026-04 | **39 秒** | **9.9 / hr** | $\pi_1$ 视界 **10.6×** · 吞吐 **3.1×** |
| **$\pi_{0.5}$** | 2025-04 | **8 秒** | **3.3 / hr** | $\pi_1$ 视界 **51.6×** · 吞吐 **9.3×** |
| **GPT-6.2 Astra**（经 `inspect-robots` 接 IK 控制） | 2026 | **32 秒** | **4.6 / hr** | $\pi_1$ 视界 **12.9×** · 吞吐 **6.7×** |
| **Fable 5.2**（经 `inspect-robots` 接 IK 控制） | 2026 | **20 秒** | **2.3 / hr** | $\pi_1$ 视界 **20.6×** · 吞吐 **13.3×** |

> **关键洞察（为何顶级通用 LLM 接 IK 控制惨败？）**：官方博客明确指出，GPT-6.2 Astra 与 Fable 5.2 听懂复杂指令的能力极强，但一旦进入杂乱环境中的精细抓取与灵巧接触（例如剥线、叠衣、抓光滑容器）就频频失手，微小误差在长程步骤中呈指数级放大；且即便剔除其慢 5× 的 API 推理延迟，其**纯进度指标依然大幅落后**（Fig. 7 左下）。

### 5.2 六大现实高难长程定制任务（长达 20–30 分钟）

![六项现实长程高难任务量化对比](../figures/pi1/fig11_six_long_horizon_tasks.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=13), Fig. 11, PDF 第 13 页。*

| 现实高难任务（$\pi_1$ 中位耗时） | 评测设置 | GPT-6.2 Astra | $\pi_{0.7}$ | **$\pi_1$** | 核心能力看点 |
|---|---|---:|---:|---:|---|
| **整理杂货袋 Unpacking groceries**（~20 min） | **全新家庭厨房 + 全新指令**（12 件物品归位） | 12% | 44% | **76%** | 开关冰箱/抽屉/橱柜 + 精准用户偏好落地 |
| **烹饪整道烤菜 Preparing a dish**（~22–27 min） | **全新家庭厨房 + 未见菜谱**（洗切调味入烤箱） | 0% | 21% | **77%** | **&gt;3.6× $\pi_{0.7}$**；菜块掉出砧板会捡起丢厨余桶！ |
| **折叠并分类收纳衣物 Putting away laundry**（~16–26 min） | **全新家庭卧室 + 定制抽屉指令** + 区分脏净衣 | 20% | 39% | **61%** | 折叠后分抽屉存放 + 脏衣归篮 + 顺手收 AirPods |
| **工业硬件称重套件 Kitting**（~6–8 min） | 读电子秤克重计数 13 类零件装袋封口质检 | 0% | 55% | **92%** | 读数超重（如多放 1 个水平泡 5.40g）会主动取出多余件！ |
| **电子线束焊接 Making a wire harness**（~14–23 min） | 尺量、剪线、剥皮、上锡、焊 XT60F 正负极 | 4% | 22% | **52%** | 5 种专业电工工具协同的极限精细制造 |
| **多轮调磨意式浓缩 Dialing in espresso**（~9 min） | 读萃取秒表闭环调节磨豆机粗细逼近目标秒数（越低越好） | 12.0 s 误差 | 11.4 s 误差 | **2.1 s 误差** | **误差不到基线的 20%**，兼具读屏推理与咖啡师手感 |

### 5.3 涌现跨本体零样本迁移（8 仿真新机型 + 2 真机新构型）

![跨本体零样本迁移实测](../figures/pi1/fig13_cross_embodiment_zeroshot.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=15), Fig. 13, PDF 第 15 页。*

> **原图解读（Fig. 13）**：在完全未针对跨本体迁移做专门优化的前提下，用相对末端位姿动作测试零样本迁移：
> - **仿真 8 种未见机器人**（单/双臂 FANUC CRX-5iA、单/双臂 Flexiv Rizon 4、Kinova Gen3、Rethink Sawyer、UFactory Lite 6、Dexmate Vega-1P）：$\pi_{0.7}$ 从见过的 ARX（77%）直接暴跌超 90% 至平均 **5%**；而 **$\pi_1$ 达 60%**，**开启推理（$\pi_1$ + thinking）更跃升至 70%**（相对掉点仅 25%！）。
> - **保留反例的诚实数据**：在 UFactory Lite 6 上，$\pi_1$ + thinking（57%）略低于不带推理的 $\pi_1$（63%），说明推理在绝大多数但非 100% 构型上单调提升。
> - **真实世界 2 种迥异新构型**（移动双臂 **Dexmate Vega-1P** 关笔记本/放耳机、重型长臂工业机 **FANUC CRX-30iA** 放茶盒/按色叠胶带）：$\pi_{0.7}$ 仅 42% / 20%（均值 31%），而 **$\pi_1$ + thinking 飙升至 94% / 96%（均值 95%）**！

### 5.4 既是顶配机器人，也是 77 ms 极速空间推理 VLM（56 基准 + 视觉探针）

![56 项 VLM 基准与推理时延对比](../figures/pi1/fig14_vlm_benchmarks_and_latency.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=16), Fig. 14, PDF 第 16 页。*

- **以 8B 小身板硬刚超大闭源前沿模型（Fig. 14, Fig. 15, Table 2）**：
  - **总榜 56 项基准均分 76.0%**（内部 18 项 **86.1%** 排名第 3，公开 38 项 **71.2%** 排名第 5），甩开同门初始化来源 Qwen 系列一大截：领先 **Qwen3.5-9B +17.7 分**，领先参数大 3 倍以上的 **Qwen3.6-27B +12.0 分**！
  - **机器人核心空间/规划单项封神**：公开 **Task Planning 77.6%（全榜第 2**，仅落后 Gemini 4 Carbon 0.7 分，反超 GPT-6.2 Astra 77.0% 与 Fable 5.2 73.9%）；**Spatial Understanding 83.6%（第 3）**、**Pointing & Grounding 82.1%（第 3）**；
  - **横向对比 15 个外部具身 VLM（4B–122B，Table 2）**：在 **RoboSpatial (83.6)、MindCube-Tiny (93.0)、VSI-Bench (75.8)、VABench-Point (75.9)** 4 项夺得**全场第一**，在 9/10 项基准上击败全部 $\le$10B 模型，甚至压制 35B–122B MoE 模型（仅 2/10 项被 15× 大模型略超）；
  - **极致低延迟**：单次问答中位延迟仅 **77 ms**，相比 Fable 5.2（1.2s）、GPT-6.2 Astra（1.9s）和 Gemini 4 Carbon（4.1s）快出 **15× 至 53×**！

![视觉编码器冻结探针实测](../figures/pi1/fig16_vit_probes.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=18), Fig. 16, PDF 第 18 页。*

### 5.5 决定性消融实验（Fig. 17）：五大设计究竟各自贡献了多少？

![π1 五大关键组件消融实测](../figures/pi1/fig17_ablations.png)
*原图来源：Physical Intelligence, [`pi1.pdf`](https://www.pi.website/download/pi1.pdf#page=18), Fig. 17, PDF 第 18 页。*

在严格控制**见过完全相同数量的机器人训练样本**的前提下，逐一剥离 $\pi_1$ 的核心组件（数值精确核验自 Fig. 17 与官方博客交互柱状图）：

| 消融变体 | 短程灵巧任务吞吐 (Success/hr) | 短程任务进度 | 长程任务吞吐 (Success/hr) | 长程任务进度 | 相对完整 $\pi_1$ 的差距与归因 |
|---|---:|---:|---:|---:|---|
| **Off-the-shelf Qwen3-VL Base**（换回成品同尺寸 VLM，保留其余全部视频/RL/推理组件！） | 36.4 | 73.2% | 3.4 | 58.8% | **差距最大！**长程吞吐少 **-6.4/hr（-65%）**、进度少 **-19.9%**；铁证 **Action-Native 从零联合视觉-动作预训练**是最大核心增益！ |
| **No Reasoning**（去掉任务/运动级推理，退化为 $\pi_{0.5}$ 式指令→子任务→动作） | 41.7 | 78.3% | 6.5 | 71.3% | 长程吞吐少 **-3.3/hr**、进度少 **-7.4%**；短程吞吐少 **-8.2/hr**、进度少 **-5.1%** |
| **No Video Co-Training**（保留 VAE 输入但去掉未来视频流匹配损失） | 44.0 | 76.2% | — | — | 短程吞吐少 **-5.9/hr**、进度少 **-7.2%**；证明训练期未来视频预测（即使推理不用）显著强健接触动力学表征 |
| **No Advantage**（推理期置 $q=0$，退化为纯 BC 模仿学习） | 44.8 | 79.2% | — | — | 短程吞吐少 **-5.1/hr**、进度少 **-4.2%**；证明并行 Value Expert 连续优势 RL 有效提升动作熟练度与吞吐 |
| **Full $\pi_1$（完整版）** | **49.9** | **83.4%** | **9.8** | **78.7%** | **全维度最高，四项创新均呈正向可加贡献** |

---

## 6. 代际全景定位：$\pi_0 \sim \pi_{0.7}$ 到 $\pi_1$ 的范式分水岭

| 演进维度 | $\pi_0$ (2024.10) | $\pi_{0.5}$ + KI (2025.04) | $\pi^*_{0.6}$ + MEM (2025.11–26.03) | $\pi_{0.7}$ (2026.04) | **$\pi_1$ (2026.12)** |
|---|---|---|---|---|---|
| **底层范式** | VLM 微调 + Flow Expert | 异构共训 + KI 停梯度 | 离线/在线 RECAP RL + 记忆 | 多模态 Prompt + 外挂世界模型 | **Action-Native 从零联合视觉-动作预训练** |
| **视觉与语言初始化** | PaliGemma 3B（成品 VLM） | PaliGemma 3B（成品 VLM） | Gemma 3 4B（成品 VLM） | Gemma 3 4B（成品 VLM） | **纯语言 Qwen3-8B + 自研从零训 ViT-g/16** |
| **世界模型结合** | 无 | 无 | 无 | 外挂 **14B BAGEL** 生成子目标图（4×H100 / 1.25s） | **共享 Generation Expert 训练期联合预测未来视频潜帧**（推理 **0 视频开销**） |
| **强化学习集成** | 无（纯 BC） | 无（纯 BC） | 独立 670M VLM 价值 + 二值标签 $I_t$ | 离线吸纳 $\pi^*_{0.6}$ RL 轨迹 + 元数据 | **并行 Value Expert 同训 $V/Q$ + 连续分位数 $q \in [0,1]$** |
| **推理抽象层级** | 无推理 | 单级子任务 CoT | 子任务 + MEM 摘要 | 子任务 + 子目标图 | **任务级（1–2s）+ 运动级（~250ms）双级异步 + Effort Token + DFlash** |
| **50% 物理任务视界** | < 8 s | 8 s | ~十余秒级 | **39 s** | **6 分 53 秒（10.6× $\pi_{0.7}$）** |

> 延伸阅读：关于 $\pi_0 \sim \pi_1$ 六代全系列（含 $\pi_1$ 对比专章）的双语交互报告，参见本目录 [**`Pi0_to_Pi1_Series_Deep_Dive.html`**](./Pi0_to_Pi1_Series_Deep_Dive.html)。

---

## 7. 局限边界、未披露细节与行业工程启示

### 7.1 明确的局限与诚实边界（结合论文 Sec. 4 / 5 / 6 审慎评估）

1. **完全闭源与未公开细节**：无公开权重、无训练代码、无精确预训练总 Token 数 / GPU 卡时 / Generation Expert 与 Value Expert 的具体参数量及多目标损失权重系数，当前仅通过 Pi API Beta 向合作伙伴开放。
2. **“6 分 53 秒视界”是统计概率阈值而非确定性保证**：论文明确提示策略表现仍是概率性的——$\pi_1$ 仍会在某些困难的短程任务上失败，也可能完成 20–30 分钟的更长任务；同时在最短四分位评测（8–30s）中存在 49% 的训练集语义相似 Prompt 重叠（不过最长四分位 2.5–32 min 重叠为 0%）。
3. **复杂现实任务仍依赖任务族微调**：Sec. 5.2 中 6 项 10–30 分钟超高难任务（做菜、收拾杂货/衣物、调咖啡、称重打包、焊线束）均对 $\pi_1$ 做了任务族/任务专属微调（虽然家务三项是在全新家庭、全新物品与未见菜谱上评测）；长程高灵巧任务的完全零样本跨本体迁移与“数小时级自主运行（multi-hour autonomy）”仍是开放难题。
4. **开放词汇精细部件定位仍落后超大闭源 API**：Table 2 显示在 `PartAfford`、`PIO`、`RefSpatial` 等强依赖广博世界知识定位细粒度物体部件的基准上，8B $\pi_1$ 仍小幅落后于参数大数个量级的 Gemini 4 Carbon 与 GPT-6.2 Astra。

### 7.2 给具身智能研发团队的四条核心工程启示

- **启示一：视觉编码器不能永远拿现成图文 ViT 凑合**——用“动作 $\ell_1$/对比 + BBox/关键点 + 深度/法线/分割”从零或深度重训视觉编码器，对长程操控的增益（+19.9% 进度、+6.4 次/小时吞吐）远超后期堆叠推理技巧；
- **启示二：“训练期视频预测 + 非对称掩码 + 推理期零视频开销”是当前 WAM/VLA 融合的最优工程折中**——把高昂的 14B 外挂视频世界模型内化为训练期稠密接触监督，同时守住毫秒级闭环响应；
- **启示三：推理必须下沉到“运动级（Motion-Level）”且多频异步解耦**——仅靠子任务分解解决不了贴桌拾取、同轴插拔与双手协同防滑；用 1–2s 慢循环 + 250ms 中循环 + Effort Token + 投机解码才能让 Test-Time Compute 真正落地真机；
- **启示四：把 $V/Q$ Value Expert 直接并入预训练骨干做连续分位数条件化**，让 RL 成为基础模型预训练的原生血液，而非事后打补丁。

---

## 8. 关键方法名与缩略词速查

| 缩略词 / 术语 | 英文全称 | 简要说明 |
|---|---|---|
| **Action-Native Pre-Training** | Action-Native Multi-Modal Pre-Training | 动作原生多模态预训练：从纯语言 LLM 起步，将机器人动作作为一等原生模态与视觉、语言、视频同步联合预训练 |
| **MoT** | Mixture-of-Transformers | 专家混合 Transformer：VLM 骨干、Generation Expert 与 Value Expert 各自拥有独立权重，通过共享骨干 KV Cache 交互 |
| **KI** | Knowledge Insulation | 知识绝缘：Generation/Value 专家读取 VLM KV Cache 时执行 `stop_gradient`，避免专家噪声梯度侵蚀 VLM 多模态语义 |
| **NaViT** | Native Resolution Vision Transformer | 支持将多分辨率图像原生序列打包进同一 Batch 的 ViT 机制（免强制裁切变形） |
| **mRoPE** | Multi-View Rotary Position Embedding | 共享时间原点 + 可学习视角嵌入的多视角旋转位置编码，保证丢相机或变动作块长不扰乱其余位置编码 |
| **VAE** | Variational Autoencoder | 变分自编码器；$\pi_1$ 用冻结视频 VAE 将未来视频压缩为潜帧供 Generation Expert 训练期流匹配预测 |
| **TD Learning** | Temporal-Difference Learning | 时序差分学习；$\pi_1$ 的 Value Expert 用分布 TD 损失同步学习状态价值 $V$ 与动作价值 $Q$ |
| **DFlash** | DFlash Speculative Decoding Draft Head | 用于推理期并行加速任务级/运动级文本推理流的轻量投机解码草稿头 |
| **Physical Task Horizon** | 50% Meaningful-Progress Physical Task Horizon | 借鉴 METR Time Horizon 定义的机器人长程自主指标：模型有 50% 概率完成 >50% 步骤对应的专家遥操作时长 |

---

## 9. 正文引用 12 张原论文插图溯源清单

| 插图文件（`deep-dives/figures/pi1/`） | 原论文位置（`pi1.pdf`） | 展示核心内容 |
|---|---|---|
| `fig01_horizon_overview.png` | Fig. 1, PDF p. 1 | 50% 物理任务视界与吞吐量跨代跃迁总览 |
| `fig02_complex_tasks.png` | Fig. 2, PDF p. 2 | 线束焊接、烤盘晚餐、意式咖啡调磨、称重套件四大高难任务 |
| `fig03_pi1_architecture.png` | Fig. 3, PDF p. 4 | $\pi_1$ 三专家 MoT 核心架构全景（8B VLM + Generation + Value） |
| `fig04_multilevel_reasoning.png` | Fig. 4, PDF p. 6 | 任务级（1–2s）+ 计划/物体记忆 + 运动级（~250ms）双层异步推理 |
| `fig05_eight_unseen_envs.png` | Fig. 5, PDF p. 7 | 8 个全新杂乱家庭与商用评测环境 |
| `fig07_horizon_throughput_curves.png` | Fig. 7, PDF p. 9 | 600+ 小时 / 10,000+ 回合四大核心定量曲线 |
| `fig09_real_reasoning_rollouts.png` | Fig. 9, PDF p. 11 | 真机实录任务级恢复重排与运动级灵巧策略推理案例 |
| `fig11_six_long_horizon_tasks.png` | Fig. 11, PDF p. 13 | 6 项现实长程高难任务量化对比（$\pi_1$ vs $\pi_{0.7}$ vs Astra） |
| `fig13_cross_embodiment_zeroshot.png` | Fig. 13, PDF p. 15 | 8 仿真 + 2 真机未见构型（Vega-1P / FANUC CRX-30iA）零样本迁移 |
| `fig14_vlm_benchmarks_and_latency.png` | Fig. 14, PDF p. 16 | 56 项 VLM 基准、VLA 吞吐与 77 ms 中位延迟对比 |
| `fig16_vit_probes.png` | Fig. 16, PDF p. 18 | $\pi_1$ 自研 ViT vs SigLIPv2 vs Qwen3-VL（7 通用 + 6 机器人探针） |
| `fig17_ablations.png` | Fig. 17, PDF p. 18 | 五大关键架构/训练组件消融实验（长短程吞吐与进度） |
