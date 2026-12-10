# World Action Models (WAM) 旗舰综述深度精读：Dream Less, Act More

> **核心精读对象**：Qiuhong Shen, Shihua Zhang, Yue Liao, Qi Li, Zhenxiong Tan, Shizun Wang, Shuicheng Yan, Xinchao Wang† (National University of Singapore), ***World Action Models: A Survey — Dream Less, Act More***, `arXiv:2606.20781v1` [cs.RO], 2026-06-18（57 页，109 篇 WAM 完整 4-Tuple 普查，6 张核心架构/演进图，2 张完整分类大表，37 个编号公式，215 篇参考文献）。  
> **原文 PDF**：[`260618_WAM-NUS-Survey_World Action Models A Survey.pdf`](https://arxiv.org/pdf/2606.20781v1) ｜ **论文主页**：`https://world-action-models.github.io/`  
> **证据标注约定**：本文严格区分 **【论文事实】**（带物理 PDF 页码与章节/图表锚点）、**【跨综述对比/背景补充】**（基于同 shelf 其他 2026 综述的客观对照）与 **【本文工程启示】**（面向研发落地的分析建议）。

---

## 目录

1. [论文元信息、选型理由与 2026 三大 WAM 综述横向对比](#1-论文元信息选型理由与-2026-三大-wam-综述横向对比)
2. [一页核心结论（Executive Summary）](#2-一页核心结论executive-summary)
3. [WAM 范式起源与严格边界定义（§2）](#3-wam-范式起源与严格边界定义2)
4. [算法家族树形图与三大设计哲学（§3）](#4-算法家族树形图与三大设计哲学3)
5. [发展时间泳道图与范式转移历程（2023.02–2026.06）](#5-发展时间泳道图与范式转移历程202302202606)
6. [四元件统一形式化解剖与模型结构细节（§4）](#6-四元件统一形式化解剖与模型结构细节4)
7. [核心算法改善与工程优化演进脉络（Bottleneck → Fix → Gain → Tradeoff）](#7-核心算法改善与工程优化演进脉络bottleneck--fix--gain--tradeoff)
8. [WAM 五大核心性质、数据生态与评测体系（§5–§6）](#8-wam-五大核心性质数据生态与评测体系56)
9. [开放挑战、工程选型决策树与 FAQ / 术语表（§7–§8）](#9-开放挑战工程选型决策树与-faq--术语表78)
10. [原文图表全索引与核心参考文献](#10-原文图表全索引与核心参考文献)

### 图解与交互视图索引

| 类型 | 名称 | 静态预览 / 嵌入图 | 离线交互版 HTML | 对应章节 |
| :--- | :--- | :--- | :--- | :--- |
| **自定义图解 01** | WAM 算法家族树形图（3 哲学 × 12 子家族） | [`01-wam-family-tree.svg`](./wam-survey-diagrams/01-wam-family-tree.svg) | [`01-wam-family-tree.html`](./wam-survey-diagrams/01-wam-family-tree.html) | [§4 算法家族树](#4-算法家族树形图与三大设计哲学3) |
| **自定义图解 02** | WAM 发展时间泳道图（2023–2026.06） | [`02-wam-timeline-swimlane.svg`](./wam-survey-diagrams/02-wam-timeline-swimlane.svg) | [`02-wam-timeline-swimlane.html`](./wam-survey-diagrams/02-wam-timeline-swimlane.html) | [§5 时间泳道图](#5-发展时间泳道图与范式转移历程202302202606) |
| **自定义图解 03** | 四元件解剖 + 动作耦合 + 六大优化演进链 | [`03-wam-arch-evolution.svg`](./wam-survey-diagrams/03-wam-arch-evolution.svg) | [`03-wam-arch-evolution.html`](./wam-survey-diagrams/03-wam-arch-evolution.html) | [§6 四元件解剖](#6-四元件统一形式化解剖与模型结构细节4) / [§7 演进脉络](#7-核心算法改善与工程优化演进脉络bottleneck--fix--gain--tradeoff) |
| **原文核心图** | Fig. 1 – Fig. 6（完整高精度裁剪） | `figures/wam/fig01–fig06_*.png` | — | 嵌入正文 §3–§6 对应小节 |

---

## 1. 论文元信息、选型理由与 2026 三大 WAM 综述横向对比

### 1.1 论文元信息（【论文事实】）

- **标题**：*World Action Models: A Survey — Dream Less, Act More*（[PDF 第 1 页](https://arxiv.org/pdf/2606.20781v1#page=1)）
- **作者与机构**：Qiuhong Shen, Shihua Zhang, Yue Liao, Qi Li, Zhenxiong Tan, Shizun Wang, Shuicheng Yan, Xinchao Wang†（新加坡国立大学 National University of Singapore）
- **版本与时间**：`arXiv:2606.20781v1` [cs.RO]，2026 年 6 月 18 日
- **体量与覆盖度**：正文 42 页（全文 57 页），37 个编号公式，6 张原创架构/分类图，2 张完整 4-Tuple 普查表（**109 篇 WAM**，时间跨度 **2023.02 – 2026.06**，含 `τ0-WM`、`WALL-WM`、`π0.7`、`DreamZero`、`Fast-WAM`、`ALAM` 等 2026 年中最新前沿工作），**215 篇参考文献**。

### 1.2 2026 三大 WAM 综述横向对比（【跨综述对比/背景补充】）

2026 年 5 月至 9 月间，具身智能社区密集发布了三篇代表性 WAM 综述，本地 `papers/SURVEY/` 均已完整归档。三者并非互相替代，而是形成了清晰的三维互补：

| 对比维度 | **旗舰主读：`2606.20781v1`（NUS）** | **姊妹长文：`2605.12090v1`（Fudan/SII/NUS）** | **控制视角：`2609.16074v1`（MBZUAI/Caltech/Amazon FAR 等）** |
| :--- | :--- | :--- | :--- |
| **标题** | *World Action Models: A Survey — Dream Less, Act More* | *World Action Models: The Next Frontier in Embodied AI* | *World-Action Models for Robot Learning and Control: A Survey* |
| **发布时间 / 页数** | 2026-06-18 / **57 页** | 2026-05-12 / **69 页** | 2026-09-13 / **19 页**（双栏 IEEE 格式） |
| **参考文献 / 图表** | 215 篇 / 6 图 + 2 张 109 篇全普查 4-Tuple 大表 | 366 篇 / 7 图 + 9 表 | 268 篇 / 7 图 |
| **核心分类范式** | **双视角正交分解**：① 3 大设计哲学（Render-and-Decode / Latent-Only / Video-Gen-Free）× ② 4 元件形式化元组 $(\Phi, F, B, D)$ | **二分耦合架构树**：Cascaded WAM（Explicit / Implicit）vs Joint WAM（Autoregressive / Diffusion Unified-Stream / Multi-Stream） | **POMDP 机器人控制视角**：结合 $\langle \mathcal{S}, \mathcal{A}, \mathcal{T}, \mathcal{R}, \Omega, \mathcal{O} \rangle$ 与潜状态 $\mathcal{Z}$ / 潜动作 $\mathcal{U}$，覆盖操作、导航与自动驾驶 |
| **最大亮点与独特性** | ① 精准提炼 2026 主旋律 **“Dream Less, Act More”**；② 唯一给出严格 **109 篇全覆盖 4-Tuple 普查表** 与 **37 个统一数学方程**；③ 深入拆解控制闭环内的 **五大相互制约核心性质**（§5） | ① 参考文献最全（366 篇），历史溯源深至经典 MBRL；② Cascaded vs Joint 架构树直观清晰；③ 涵盖 9 张数据/评测对照大表 | ① 出版日期最新（2026-09），偏重经典机器人控制理论与 POMDP 形式化衔接；② 篇幅紧凑，适合快速建立控制论视角 |
| **互补关系** | **核心架构解剖与设计权衡决策指南**（回答“该生成多少未来、怎么组合四元件”） | **文献百科与 Cascaded/Joint 谱系检索**（适合作为数据/架构文献字典） | **控制理论与跨域应用补充**（适合补充导航/自动驾驶与 POMDP 衔接） |

### 1.3 为何选择 `2606.20781v1` 作为本篇旗舰深读？

1. **分类体系最能切中 2026 工程本质**：传统“Cascaded vs Joint”二分法容易把“渲染整段视频的联合模型”与“推理完全跳过渲染的联合模型”混为一谈；`2606.20781v1` 独创地将 **「推理路径承诺生成何种未来（三大设计哲学）」** 与 **「四元件形式化元组 $(\Phi, F, B, D)$」** 正交解耦，一针见血地解释了为什么工业界与学术界正在从“像素视频白日梦”转向 **“Dream Less, Act More”**（[§1, PDF 第 3 页](https://arxiv.org/pdf/2606.20781v1#page=3)）。
2. **形式化与覆盖度最均衡**：37 个数学方程将 Diffusion、Flow Matching、Autoregressive、JEPA、Hybrid MoT 与 LLM/VLM 全部统一在 $p_\Theta(s_{t+1:t+H}, a_{t:t+H-1} \mid c)$ 之下，且对全部 **109 篇 WAM** 逐一完成四轴标定（覆盖至 2026 年 6 月的 `τ0-WM`、`WALL-WM`），可量化追踪每一条技术分支的消长。
3. **直面闭环落地痛点**：§5 对 **可交互性、因果性、持久性、物理合理性、泛化性** 五大张力的剖析，以及 §7.7 对 **“Accuracy-at-Budget（预算约束下的成功率报告）”** 的呼吁，极具一线系统工程指导价值。

---

## 2. 一页核心结论（Executive Summary）

> **一句话主旨（【论文事实】）**：WAM 不是“给视频生成器挂一个动作头”，而是将未来预测置于动作决策路径内的**预测-行动契约**；每一次架构选择都在用**表征丰富度**交换控制闭环中的**算力、显存、延迟与动作标注成本**——整个领域正坚定走向 **“Dream Less, Act More（少做像素白日梦，多保留控制真正需要的未来结构）”**（[摘要 & §1, PDF 第 1、3–4 页](https://arxiv.org/pdf/2606.20781v1#page=1)）。

### 为什么“Dream Less, Act More”成为 2026 主旋律？

1. **像素渲染与控制解耦**：FVD、PSNR 等视频画质指标与下游机器人任务成功率关联极弱（如 `MotuBrain` 验证世界模型评分与策略成功率仅弱相关；[§7.7, PDF 第 41 页](https://arxiv.org/pdf/2606.20781v1#page=41)），每步耗费数十步扩散与 VAE 解码来渲染背景纹理，在高频闭环控制中得不偿失。
2. **数据与量化趋势确证**：统计论文 Tables 1–2 的全部 **109 篇** WAM 普查（[PDF 第 30–32 页](https://arxiv.org/pdf/2606.20781v1#page=30)），2023 年 100%（4/4）为像素渲染路线；到 **2026 年上半年（64 篇）**，非像素渲染路线（Latent-Only 25 篇 + Video-Generation-Free 8 篇 = 33 篇）占比达 **51.6%**，**首次超过 Render-and-Decode（31 篇，48.4%）**；且即便是 Render-and-Decode 自身，也在快速向稀疏关键帧（`π0.7`、`SWEET`）、潜帧联合去噪（`DreamZero`、`NoiseGate`）与关键阶段触发（`DreamAvoid`）演进。
3. **训练信号 vs 推理负荷分离**：`Fast-WAM`、`GigaWorld-Policy`、`S-VAM` 等工作证明，**视频预测目标在训练期塑形表征的价值，往往远大于推理期完整渲染视频的价值**（[§7.1, PDF 第 39 页](https://arxiv.org/pdf/2606.20781v1#page=39)）。

### 核心框架速览：三大哲学 × 四元件统一公式

- **统一数学契约（[§4.1 Eq. 8–9, PDF 第 12 页](https://arxiv.org/pdf/2606.20781v1#page=12)）**：
  $$p_\Theta\big(s_{t+1:t+H},\, a_{t:t+H-1} \mid c\big), \qquad c \equiv (o_{\le t},\, a_{<t},\, l)$$
- **四元件元组（[§4.6 Eq. 37, PDF 第 29 页](https://arxiv.org/pdf/2606.20781v1#page=29)）**：
  $$\mathrm{WAM} \cong (\Phi,\, F,\, B,\, D)$$
  - $\Phi$（Predictive Substrate，预测基底）：`Pixel-grounded` / `Feature` / `Geometric` / `Affordance`（及跨类联合 $\wedge$）
  - $F$（Action Coupling，动作耦合）：`Action-conditioned rollout`（5 篇） / `Joint generation`（41 篇） / `Post-prediction head`（63 篇）
  - $B$（Architectural Backbone，主干族）：`Diffusion (+Flow Matching)`（62 篇） / `Hybrid`（35 篇） / `LLM/VLM`（6 篇） / `Autoregressive`（4 篇） / `AR/Diffusion`（1 篇） / `JEPA`（1 篇）
  - $D$（Deployment Regime，部署机制）：`Chunked`（80 篇，73.4%） / `Open-loop`（18 篇） / `Single-step`（8 篇） / `Open/Chunked`（2 篇） / `Interactive`（1 篇）
- **最昂贵角落警告**：`Pixel (decoded) + Joint generation + Diffusion + Single-step closed-loop` 是计算代价最极端的设计角落，生产中几乎无人直接采用，工程上总会在至少一个坐标上做折衷（[§4.6, PDF 第 29 页](https://arxiv.org/pdf/2606.20781v1#page=29)）。

---

## 3. WAM 范式起源与严格边界定义（§2）

【论文事实】随着视频生成、机器人学习与大模型三大社区同时涌入，“World Action Model”这一标签的扩散速度远超其概念澄清速度：两个都自称 WAM 的模型可能共享几乎零实现细节，而两个完全不用 WAM 名称的工作却在干同一件事（[§1, PDF 第 3 页](https://arxiv.org/pdf/2606.20781v1#page=3)）。为此，§2 首先用 7 个方程精确划定了 VLA、广义 World Model、视频生成模型、视频世界模型与 WAM 的边界（[§2.1–§2.3, PDF 第 4–6 页](https://arxiv.org/pdf/2606.20781v1#page=4)）。

![原文 Fig. 1：WAM 严格边界定义](./figures/wam/fig01_wam_definition.png)
*原图来源：Qiuhong Shen et al., arXiv:2606.20781v1, Fig. 1, [PDF 第 5 页](https://arxiv.org/pdf/2606.20781v1#page=5)。直观对比 VLA、World Model 与 WAM，并列出 WAM 保留未来在动作路径中的三种合法形态。*

### 3.1 五大相邻范式的数学界定（Eq. 1 – Eq. 7）

令当前观测为 $o$、可选语言或目标指令为 $l$、动作为 $a$、未来观测（§2 中作为广义简化记号，后续 §4 展开为四类基底）为 $o'$：

1. **直接 Vision-Language-Action（VLA）模型（[Eq. 1, PDF 第 4 页](https://arxiv.org/pdf/2606.20781v1#page=4)）**：
   $$\mathcal{L}_{\text{VLA}}(\theta) = \mathbb{E}_{(o, l, a)}\big[-\log p_\theta(a \mid o, l)\big]$$
   如 `RT-2` [12]、`OpenVLA` [78]、`π0` [11] 等，利用 VLM 语义先验做“观测+指令 → 动作”的直接反应式映射，**不显式预测自身干预后世界如何变化**，因此缺乏对物理接触、遮挡与后果的前瞻推理。
2. **广义世界模型（World Model，[Eq. 2, PDF 第 4 页](https://arxiv.org/pdf/2606.20781v1#page=4)）**：
   $$\mathcal{L}_{\text{WM}}(\theta) = \mathbb{E}_{(o, l, a, o')}\big[-\log p_\theta(o' \mid o, a, l)\big]$$
   回答互补问题：给定干预预测环境演化。覆盖潜动力学 MBRL（`PlaNet`、`DreamerV3`、`Dreamer 4`）、特征预测（`V-JEPA`、`V-JEPA 2`）以及 Token/视频预测（`iVideoGPT`、`RoboDreamer`、`EnerVerse`）。
3. **视频生成模型（VGM，[Eq. 3, PDF 第 5 页](https://arxiv.org/pdf/2606.20781v1#page=5)）与视频世界模型（VWM，[Eq. 4, PDF 第 5 页](https://arxiv.org/pdf/2606.20781v1#page=5)）**：
   $$\mathcal{L}_{\text{VGM}}(\theta) = \mathbb{E}_{(r, o')}[-\log p_\theta(o' \mid r)], \qquad \mathcal{L}_{\text{VWM}}(\theta) = \mathbb{E}_{(o, l, a, o')}[-\log p_\theta(o' \mid o, a, l)]$$
   `Wan`、`CogVideoX`、`Cosmos`、`Sora`、`VideoPoet` 等提供强大视觉动力学先验，但本身仅完成视觉预测，尚未绑定动作决策。
4. **World Action Model（WAM）的三种合法动作路径形态（[Eq. 5–7, PDF 第 5–6 页](https://arxiv.org/pdf/2606.20781v1#page=5)）**：
   - **形态 ① Predict-then-Act（先预测后行动 / 级联式，Eq. 5）**：
     $$p_\Theta(o', a \mid o, l) = p_\theta(o' \mid o, l)\, q_\psi(a \mid o, o', l)$$
     $q_\psi$ 可为逆动力学模型（IDM）、姿态追踪器、轨迹优化器、规划器或独立策略（如 `UniPi`、`AVDC`、`VLP`、`Dream2Flow`、`Audio-WM`）。即便预测器与执行器分开训练，只要未来预测参与产出动作，即属于 WAM。
   - **形态 ② Score-Actions（先提议动作再预测后果评分，Eq. 6）**：
     $$p_\Theta(o', a \mid o, l) = q_\psi(a \mid o, l)\, p_\theta(o' \mid o, a, l)$$
     当预测后果直接决定最终执行哪一候选动作时即构成 WAM（如 `PointWorld`、`3D-ALP`、`DreamAvoid`、`EgoExo-WM`、`Feedback-WM`）。
   - **形态 ③ Joint-Prediction（单模型联合预测未来与动作，Eq. 7）**：
     $$\mathcal{L}_{\text{WAM}}(\theta) = \mathbb{E}_{(o, l, o', a)}\big[-\log p_\theta(o', a \mid o, l)\big]$$
     同一主干或紧耦合专家共同建模 $(o', a)$（如 `GR-1`、`GR-2`、`PAD`、`UWM`、`WorldVLA`、`DreamZero`、`AIM`、`τ0-WM`）；并且如 `Fast-WAM` 所示，推理期无需渲染完整未来，只要动作路径仍使用由未来预测塑形的表征即符合合同。

### 3.2 WAM 准入门槛：什么算 WAM、什么不算 WAM？

| 类别 | 是否属于 WAM？ | 严格判据（[§2.3, PDF 第 6 页](https://arxiv.org/pdf/2606.20781v1#page=6)） | 典型实例 |
| :--- | :---: | :--- | :--- |
| **动作面向未来的模型** | **是** | 预测的未来基底直接**生成动作、评分筛选动作、校验动作，或在统一模型内联合训练动作路径** | `UniPi`, `VPP`, `WorldVLA`, `DreamZero`, `Fast-WAM`, `FLARE`, `PointWorld`, `π0.7` |
| **纯直接 VLA（含普通辅助损失）** | **否** | 仅将未来预测作普通辅助正则且丢弃未来头，或推理控制上下文完全不含预测未来基底 | `RT-2`, `OpenVLA`, `π0`, `π0.5`（对比：`π0.7` 因引入异步多视角子目标图像而迈入 WAM 门槛） |
| **纯视频生成/视频世界模型** | **否** | 仅固定了基底 $\Phi$ 与主干 $B$，未配置动作耦合 $F$ 与闭环部署 $D$ | `Wan`, `CogVideoX`, `Sora`, `Cosmos-Predict2`（作为底座支撑下游 WAM） |
| **仅作离线 RL/数据引擎的仿真器** | **否** | 仅作为离线 RL 环境或纯合成数据生成器，未在动作决策路径内直接耦合 | `Cosmos-Transfer1`, `IRASim`, `InteractiveWorldSimulator`（列为背景非普查项） |

---

## 4. 算法家族树形图与三大设计哲学（§3）

【论文事实】仅看训练管线无法揭示 WAM 最核心的架构分野——关键分水岭在于**「推理前向路径（或动作监督接口）最终承诺生成什么未来？」**（[§3, PDF 第 6–7 页](https://arxiv.org/pdf/2606.20781v1#page=6)）。由此可将全部 **109 篇** WAM 互斥且完备地划分为三大设计哲学。

![WAM 算法家族树形图](./wam-survey-diagrams/01-wam-family-tree.svg)
*自定义结构图解：[`01-wam-family-tree.svg`](./wam-survey-diagrams/01-wam-family-tree.svg) ｜ 交互探索版（支持按设计哲学/动作耦合筛选、关键词检索与 4-Tuple 抽屉检视）：[`01-wam-family-tree.html`](./wam-survey-diagrams/01-wam-family-tree.html)。*

![原文 Fig. 2：三大设计哲学对比](./figures/wam/fig02_three_design_philosophies.png)
*原图来源：Qiuhong Shen et al., arXiv:2606.20781v1, Fig. 2, [PDF 第 7 页](https://arxiv.org/pdf/2606.20781v1#page=7)。展示三类哲学在推理数据流上“动作模块介入位置”的根本差异。*

### 4.1 关键澄清：三大哲学与“级联 vs 联合”完全正交

【论文事实】§3 特别强调：**三大设计哲学**回答的是“动作在推理路径的**哪一深度**被解码（像素输出端 / 视频主干中间潜态 / 视频主干之外）”，而 **Cascaded vs Joint** 回答的是“预测器与动作模块在模型内部的**耦合拓扑**”。因此，一个 Render-and-Decode 模型既可以是级联的（`UniPi`），也可以是联合的（`GR-1`、`PAD`、`DreamZero`）；同样，Latent-Only 也同时包含级联截断（`VPP`、`mimic-video`）与联合免渲染（`UWM`、`CosmosPolicy`、`τ0-WM`）（[§3, PDF 第 6 页](https://arxiv.org/pdf/2606.20781v1#page=6)）。

### 4.2 三大设计哲学深度拆解（基于 §3.1–§3.3 与 Tables 1–2）

| 设计哲学 | 普查数量与占比 | 承诺生成什么？ | 刻意省略什么？ | 四类核心子分支与代表模型 | 核心收益 vs 代价 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **① Render-and-Decode**<br>（像素渲染再解码）<br>[§3.1, PDF p.7–9](https://arxiv.org/pdf/2606.20781v1#page=7) | **58 篇**<br>（53.2%）<br>2023.02 起 | 将视频生成主干运行至像素（RGB、4D RGB-D、多视角图像或可解码视觉 Token），再由动作模块解码控制 | 不省略视觉外观细节（晚期稀疏分支省略了中间非关键帧） | • **1A 像素规划+独立恢复**：`UniPi`, `VLP`, `AVDC`, `Gen2Act`, `DreamGen`, `Vidar`, `LVP`, `EVA`, `Veo-Act`, `VERA`<br>• **1B 4D 几何/流/搜索增强**：`TesserAct`, `4DGen`, `NovaFlow`, `Dream2Flow`, `MVISTA-4D`, `Dex4D`, `3D-ALP`, `DreamAvoid`<br>• **1C 联合 AR/DiT 生成**：`GR-1`, `GR-2`, `PAD`, `WorldVLA`, `F1`, `UD-VLA`, `Motus`, `VideoVLA`, `DreamZero`, `X-WAM`, `NoiseGate`<br>• **1D 稀疏关键帧/视觉 CoT**：`CoT-VLA`, `RoboEnvision`, `BagelVLA`, `π0.7`, `SWEET`, `HarmoWAM` | **收益**：完整保留互联网视频先验，外观/接触/场景动态**人类直观可检视**，规划货币通用、跨本体易复用。<br>**代价**：每步支付完整扩散或自回归解码延迟；高画质与控制成功率弱相关。 |
| **② Latent-Only**<br>（保留视频先验 · 免像素解码）<br>[§3.2, PDF p.10–11](https://arxiv.org/pdf/2606.20781v1#page=10) | **38 篇**<br>（34.9%）<br>2024.06 起 | 继承视频世界模型主干或视频训练先验，但将未来停留在中间去噪特征、视频潜码、光流、掩码或价值图 | **推理控制路径跳过 VAE 像素解码器**，部分甚至跳过尾步去噪或整个推理期未来视频分支 | • **2A 截断特征/单步蒸馏/仅编码器**：`VPP`, `Video Policy`, `Genie Envisioner`, `mimic-video`, `Act2Goal`, `DiT4DiT`, `S-VAM`, `Fast-WAM`, `VAMPO`, `LaMP`<br>• **2B 联合训练+推理免渲染**：`ARDuP`, `VILP`, `UVA`, `UWM`, `CosmosPolicy`, `AdaWorldPolicy`, `GigaWorld-Policy`, `MotuBrain`, `τ0-WM`, `WALL-WM`<br>• **2C 光流/3D 点轨/视触觉潜域**：`Im2Flow2Act`, `3DFlowAction`, `3D-FDP`, `TraceGen`, `3PoinTr`, `RoboFlow4D`, `OmniVTA`, `VTAM`, `JOPAT`<br>• **2D 价值图/掩码/校验器**：`LingBot-VA`, `GigaBrain-0.5M*`, `AIM`, `MWM`, `WAV`, `CLWM`, `FFDC-WAM`, `DAWN`, `EgoExo-WM` | **收益**：以远低于像素渲染的延迟保留视频时空物理先验，多家工作率先突破实时高频闭环。<br>**代价**：放弃像素空间直观可检视性与 FVD 等视觉监控指标，潜表征诊断困难。 |
| **③ Video-Generation-Free**<br>（无像素视频主干）<br>[§3.3, PDF p.11–12](https://arxiv.org/pdf/2606.20781v1#page=11) | **13 篇**<br>（11.9%）<br>2025.05 起 | 在 LLM/VLM Token、冻结教师嵌入（JEPA/DINO/多 VFM）、3D 点流、运动向量、Affordance 或声学潜谱中预测紧凑未来 | **彻底移除像素级视频生成主干**（注意：仍可包含 VLM、JEPA 或流匹配等广义生成组件） | • **3A 冻结教师嵌入对齐**：`FLARE` (JEPA), `DexWM` (900h 灵巧手), `LDA-1B` (Qwen3-VL+DINO), `FRAPPE` (多 VFM)<br>• **3B VLM 未来 Token 与代数潜动作**：`DUST` (Eagle-2 双流扩散), `ALAM` (PaliGemma 代数一致潜转移)<br>• **3C 非视频紧凑几何/Affordance**：`HiF-VLA` (MPEG-4 运动向量), `PointWorld` (3D 点流+MPPI), `PALM` (Affordance+进度), `ICLR-VR` (五点夹爪折线)<br>• **3D 跨模态与闭环观测器**：`Audio-WM` (声学 Mel 潜谱), `DDP` (OOD 潜想象切换), `Feedback-WM` (在线反馈修正) | **收益**：彻底免除视频大模型训练与推理负担，语义不变性强、易于在 VLM 栈内高效部署与消化无动作视频。<br>**代价**：缺乏通用像素物理先验；抽象嵌入与潜动作难以直接诊断物理失败，仍需本体解码标定。 |

---

## 5. 发展时间泳道图与范式转移历程（2023.02–2026.06）

![WAM 发展时间泳道图](./wam-survey-diagrams/02-wam-timeline-swimlane.svg)
*自定义演进图解：[`02-wam-timeline-swimlane.svg`](./wam-survey-diagrams/02-wam-timeline-swimlane.svg) ｜ 交互演进台（支持 Play/Pause/Step/Reset 阶段回放、泳道筛选与里程碑详情抽屉）：[`02-wam-timeline-swimlane.html`](./wam-survey-diagrams/02-wam-timeline-swimlane.html)。*

![原文 Fig. 3：WAM 编年流线图](./figures/wam/fig03_chronological_stream.png)
*原图来源：Qiuhong Shen et al., arXiv:2606.20781v1, Fig. 3, [PDF 第 8 页](https://arxiv.org/pdf/2606.20781v1#page=8)。按时间轴展示三大哲学代表工作的相继涌现与 2025 Q4–2026 年中的爆发密度。*

### 5.1 精确量化浪潮：四大演进阶段（基于 Tables 1–2 统计，【论文事实】）

对论文 Tables 1–2（[PDF 第 30–32 页](https://arxiv.org/pdf/2606.20781v1#page=30)）全部 109 篇论文按 arXiv 首次提交时间做精确统计，呈现清晰的范式重心迁移：

| 时期 | 总数 | Render-and-Decode | Latent-Only | Video-Gen-Free | 非像素路线占比 | 阶段范式特征与标志里程碑 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **2023** | **4** | 4 (100.0%) | 0 (0.0%) | 0 (0.0%) | **0.0%** | **像素规划奠基**：`UniPi`、`AVDC`、`VLP` 验证视频即计划；年底 `GR-1` 开启自回归联合预测。 |
| **2024** | **9** | 6 (66.7%) | 3 (33.3%) | 0 (0.0%) | **33.3%** | **潜空间破冰**：`ARDuP`、`Im2Flow2Act` 与里程碑 `VPP` 打破像素解码绑定；`PAD` 确立单 DiT 联合去噪。 |
| **2025 H1** | **10** | 5 (50.0%) | 4 (40.0%) | 1 (10.0%) | **50.0%** | **三线成形**：`FLARE` (25.05) 锚定无视频路线；`UVA`/`UWM` 确立“共训免渲染”；`WorldVLA` 解决动作块因果泄露。 |
| **2025 H2** | **22** | 12 (54.5%) | 6 (27.3%) | 4 (18.2%) | **45.5%** | **MoT 与多模态扩张**：`F1`、`Motus`、`UD-VLA` 爆发；`Genie Envisioner`、`mimic-video` 深化特征截断；`DUST`/`HiF-VLA`/`DexWM`/`Audio-WM` 拓展无视频版图。 |
| **2026 Q1** | **30** | 11 (36.7%) | **13 (43.3%)** | **6 (20.0%)** | **63.3%** | **非像素强势反超**：`Fast-WAM`、`S-VAM`、`GigaWorld-Policy` 将免渲染推向极致；`PointWorld`、`LDA-1B`、`FRAPPE` 成熟；`DreamZero` 以 14B 达成 7Hz 实机闭环。 |
| **2026 Q2 (04–06)** | **34** | 20 (58.8%) | 12 (35.3%) | 2 (5.9%) | **41.2%** | **全线按需想象化**：渲染派与潜空间派趋同收敛——`π0.7`（4s 异步子目标）、`DreamAvoid`（关键阶段触发）、`NoiseGate`（噪声门控）、`FFDC-WAM`（置信度重规划）、`τ0-WM` / `WALL-WM` / `ALAM`。 |
| **2026 H1 合计** | **64** | 31 (48.4%) | 25 (39.1%) | 8 (12.5%) | **51.6%** | **历史拐点**：非像素渲染路线半年占比首次过半，应用域已拓展至桌面操作、灵巧手、触觉交互、自动驾驶与空中操作（[§3, PDF 第 7 页](https://arxiv.org/pdf/2606.20781v1#page=7)）。 |

---

## 6. 四元件统一形式化解剖与模型结构细节（§4）

![WAM 四元件解剖与六大优化演进图](./wam-survey-diagrams/03-wam-arch-evolution.svg)
*自定义综合图解：[`03-wam-arch-evolution.svg`](./wam-survey-diagrams/03-wam-arch-evolution.svg) ｜ 交互工作台（支持四元件统计条切换、三大耦合数据流动态切换与六大优化演进链自动回放）：[`03-wam-arch-evolution.html`](./wam-survey-diagrams/03-wam-arch-evolution.html)。*

![原文 Fig. 4：WAM 四元件解剖总览](./figures/wam/fig04_wam_four_ingredient_anatomy.png)
*原图来源：Qiuhong Shen et al., arXiv:2606.20781v1, Fig. 4, [PDF 第 13 页](https://arxiv.org/pdf/2606.20781v1#page=13)。任一 WAM 均可由预测基底、主干族、动作耦合与部署机制四项相互耦合的选择唯一刻画。*

### 6.1 统一数学记号（§4.1，Eq. 8–12）

【论文事实】论文将千差万别的 WAM 抽象为同一个数学对象——**未来基底窗口与未来动作块的条件联合分布**（[§4.1 Eq. 8–9, PDF 第 12 页](https://arxiv.org/pdf/2606.20781v1#page=12)）：

$$p_\Theta\big(s_{t+1:t+H},\, a_{t:t+H-1} \mid o_{\le t},\, a_{<t},\, l\big) = p_\Theta\big(s_{t+1:t+H},\, a_{t:t+H-1} \mid c\big), \qquad c \equiv (o_{\le t},\, a_{<t},\, l)$$

其中：
- $o_{\le t} = (o_0, \dots, o_t) \in \mathcal{O}^{t+1}$ 为历史观测（单帧、视频块或多模态传感包）；
- $a_{<t} = (a_0, \dots, a_{t-1}) \in \mathcal{A}^t$ 为过去动作历史；
- $l$ 为语言指令、目标图像或辅助任务模态；
- $s_{t+1:t+H} \in \mathcal{S}^H$ 为预测视野 $H$ 内的未来表征，落在由接口映射 $\phi: \mathcal{O} \to \mathcal{S}$ 定义的**预测基底空间** $\mathcal{S}$ 中（注意：$\phi$ 表示暴露给动作的接口空间，而非生成器内部实现）；
- $a_{t:t+H-1}$ 为对应长度的未来动作块；$\Theta$ 既可以是单一共享主干，也可以是“世界模型 + 动作专家”的组合参数。

### 6.2 Predictive Substrate：Where WAMs Dream（§4.2，Eq. 13–16）

![原文 Fig. 5：四大预测基底与联合细胞](./figures/wam/fig05_predictive_substrates.png)
*原图来源：Qiuhong Shen et al., arXiv:2606.20781v1, Fig. 5, [PDF 第 17 页](https://arxiv.org/pdf/2606.20781v1#page=17)。清晰区分四类预测基底及单次前向预测双空间的“联合细胞（Joint cells）”。*

【论文事实】论文给出一条极容易被混淆的**核心判别准则**（[§4.2, PDF 第 14 页](https://arxiv.org/pdf/2606.20781v1#page=14)）：**决定基底归属的不是主干，也不是动作头最后接的张量名，而是该未来状态是否存在固定的观测解码器（Fixed observation decoder）**。因此，即便模型在推理控制期跳过了 VAE 解码，只要其预测的是可被固定解码器还原为视频的 VAE/VQ 潜网格，依然属于 **Pixel-grounded**（而非 Feature）。

1. **Pixel-grounded 像素接地基底（[§4.2.1 Eq. 13, PDF 第 14–15 页](https://arxiv.org/pdf/2606.20781v1#page=14)，普查含联合/边缘共 67 篇）**：
   $$s_{t+1:t+H} \in \mathbb{R}^{H \times C_o \times H_{\text{px}} \times W_{\text{px}}}$$
   涵盖三类子型：① **解码观测未来**（`UniPi`, `AVDC`, `DreamGen`, `Vidar`, `LVP`, `EVA`, `Veo-Act`, `VERA`）；② **像素可解码潜码**（`GR-1/2`, `PAD`, `UWM`, `WorldVLA`, `VideoVLA`, `F1`, `Motus`, `NoiseGate`, `τ0-WM`, `WALL-WM`）；③ **稀疏/多模态观测未来**（关键帧 `SWEET`；视觉+触觉可解码潜码 `OmniVTA`；双轨 `HarmoWAM`；以及作为罕见声学观测潜态边缘案例归入此类的 `Audio-WM`）。
2. **Feature 特征基底（[§4.2.2 Eq. 14, PDF 第 15–16 页](https://arxiv.org/pdf/2606.20781v1#page=15)，普查 23 篇）**：
   $$s_{t+1:t+H} \in \mathbb{R}^{H \times N_{\text{tok}} \times d_{\text{emb}}}$$
   **无固定观测解码器**，仅由动作路径或嵌入损失解释。包含四类子型：① **Encoder-only**（`Fast-WAM` 推理期屏蔽未来分支）；② **Feature-tap**（`VPP`, `Genie Envisioner`, `VidMan`, `mimic-video`, `VAG`, `WAV`, `LaMP`）；③ **Teacher-target**（对齐冻结视觉/多模态教师，如 `FLARE`, `LDA-1B`, `DAWN`, `CLWM`, `EgoExo-WM`, `DexWM`, `DDP`, `Feedback-WM`, `FRAPPE`）；④ **VLM-token**（`CoT-VLA`, `DUST`, `ALAM`）。优势是极度紧凑且语义不变性强，代价是没有直接的视觉保真指标。
3. **Geometric 物理几何基底（[§4.2.3 Eq. 15, PDF 第 16 页](https://arxiv.org/pdf/2606.20781v1#page=16)，纯几何 16 篇 + 联合 4 篇）**：
   $$s_{t+1:t+H} \in \mathbb{R}^{H \times 2 \times H_{\text{px}} \times W_{\text{px}}} \quad (\text{或 } \mathbb{R}^{H \times N_{\text{kp}} \times 3} \text{ 等物理坐标张量})$$
   当几何本身就是被预测的未来表征时归入此类（若先生成像素帧再追踪，仅当几何成为独立预测表示时归入）：含 2D/3D 光流与点轨（`Im2Flow2Act`, `3DFlowAction`, `NovaFlow`, `Dream2Flow`, `TraceGen`, `3PoinTr`, `RoboFlow4D`, `3D-FDP`, `PointWorld`, `Dex4D`）、4D 点云（`TesserAct`）、MPEG-4 运动向量（`HiF-VLA`）与五点夹爪折线（`ICLR-VR`）。
4. **Affordance 任务图/评分场基底（[§4.2.4 Eq. 16, PDF 第 16 页](https://arxiv.org/pdf/2606.20781v1#page=16)，纯任务图 3 篇 + 联合 2 篇）**：
   $$s_{t+1:t+H} \in \mathbb{R}^{H \times C \times H_{\text{px}} \times W_{\text{px}}}$$
   $C$ 通道编码任务级空间回答：空间价值图（`AIM`）、物体掩码/接触概率/放置候选与进度束（`PALM`）、语义掩码动态（`MWM`）与高斯末端热力图。
5. **Joint Cells 联合细胞（$\wedge$，[Fig. 5, PDF 第 17 页](https://arxiv.org/pdf/2606.20781v1#page=17)）**：单次前向同时预测两类空间，如 `MV-VDP` / `ActionImages`（$\text{Pixel} \wedge \text{Affordance}$）、`DriveDreamer-Policy` / `4DGen` / `GraspDreamer` / `JOPAT`（$\text{Pixel} \wedge \text{Geometric}$）、`HarmoWAM`（$\text{Pixel} \wedge \text{Feature}$）。

### 6.3 Action Coupling：How Action Enters and Leaves（§4.3，Eq. 10–12, 17–20）

![原文 Fig. 6：三大动作耦合家族](./figures/wam/fig06_action_coupling_families.png)
*原图来源：Qiuhong Shen et al., arXiv:2606.20781v1, Fig. 6, [PDF 第 18 页](https://arxiv.org/pdf/2606.20781v1#page=18)。动作耦合决定了动作在何处绑定至未来预测，直接支配延迟、可控性与单步开销。*

【论文事实】动作耦合将“世界模型”转化为“WAM”，对应式 (8) 的三种顶层概率分解（[§4.3.1–§4.3.3, PDF 第 17–21 页](https://arxiv.org/pdf/2606.20781v1#page=17)）：

1. **Action-Conditioned Rollout（动作条件推演，Eq. 10 / Eq. 17，普查 5 篇，4.6%）**：
   $$p_{\theta,\psi}(s_{t+1:t+H}, a_{t:t+H-1} \mid c) = \begin{cases} q_\psi(a_{t:t+H-1}\mid c)\, p_\theta(s_{t+1:t+H}\mid c, a_{t:t+H-1}), & \text{chunk-level} \\ \prod_{k=0}^{H-1} q_\psi(a_{t+k}\mid h_k, c)\, p_\theta(s_{t+k+1}\mid h_k, a_{t+k}, c), & \text{step-wise} \end{cases}$$
   其中 $h_k = (s_{t+1:t+k}, a_{t:t+k-1})$。**当前普查中全部 5 篇成员均工作在 Chunk-level 子模式**：`PointWorld`（MPPI 采样末端点流）、`DreamAvoid`（仅关键阶段触发 DreamDojo 评分候选块）、`EgoExo-WM`（DINOv3 潜域 MPC）、`3D-ALP`（MCTS + 3D 一致渲染预言机）、`Feedback-WM`（轻量潜转移器引导扩散策略纠偏）。优势在于**反事实控制**；局限在于多候选评估开销大，且 Chunk 级无法在窗口中途响应环境变化。
2. **Joint Generation（联合生成，Eq. 11 / Eq. 18–19，普查 41 篇，37.6%）**：
   $$p_\theta(s_{t+1:t+H}, a_{t:t+H-1} \mid c), \qquad \mathcal{L}_{\text{joint}}(\theta) = \mathcal{L}_{\text{gen}}(s) + \lambda \mathcal{L}_{\text{act}}(a)$$
   涵盖三类实现：① **联合扩散/流匹配**（`PAD`, `UWM`, `CosmosPolicy`, `VideoVLA`, `UD-VLA`, `GigaWorld-Policy`, `AIM`, `DUST`）；② **联合自回归**（`GR-1`, `GR-2`, `WorldVLA`, `PhysGen`, `ICLR-VR`）；③ **Mixture-of-Transformers (MoT) 混合专家联合去噪**（`F1`, `Motus`, `MotuBrain`, `RynnVLA-002`, `BagelVLA`, `DreamZero`, `X-WAM`, `NoiseGate`, `τ0-WM`, `WALL-WM`, `ALAM`）。优势是单次采样强一致；核心痛点是 $\mathcal{L}_{\text{gen}}$ 与 $\mathcal{L}_{\text{act}}$ 易相互拉扯，工程上普遍先做视频预训练再按调度引入 $\lambda$。
3. **Post-Prediction Action Head（预测后动作头，Eq. 12 / Eq. 20，普查 63 篇，57.8%，最大主流）**：
   $$p_\theta(s_{t+1:t+H}, a_{t:t+H-1} \mid c) = p_\theta(s_{t+1:t+H} \mid c)\, q_\psi(a_{t:t+H-1} \mid s_{t+1:t+H}, c)$$
   训练 $q_\psi$ 时通常冻结大型预测底座 $\theta$，便于跨本体低成本换头。覆盖视频规划+IDM（`UniPi`, `EVA`）、特征/Token/Affordance 专家（`π0.7`, `CoT-VLA`, `FLARE`, `LDA-1B`, `VPP`, `Genie Envisioner`）、几何中间解码（`TesserAct`, `NovaFlow`, `Dream2Flow`）以及**推理期可选/跳过未来分支**（`VidMan`, `mimic-video`, `S-VAM`, `Fast-WAM`, `LingBot-VA`）。
4. **动作表征与 Chunk Size（[§4.3.4, PDF 第 21 页](https://arxiv.org/pdf/2606.20781v1#page=21)）**：三类主流动作空间——① 连续控制 $\mathcal{A} = \mathbb{R}^{d_a}$（关节速度/末端增量/夹爪）；② 分桶离散码本 Token（如 `WorldVLA`）；③ **学习型潜动作货币** $\mathcal{A} = \mathbb{R}^{d_z}\ (d_z \ll d_a)$（如 `Motus`, `ALAM`, `LDA-1B`）。

### 6.4 Architectural Backbone：五大主干函数族（§4.4，Eq. 21–32）

【论文事实】固定基底与耦合后，§4.4 将实现 $p_\theta(\cdot \mid c)$ 的函数族归为五大类（[PDF 第 21–27 页](https://arxiv.org/pdf/2606.20781v1#page=21)）：

| 主干族 | 普查数量 | 核心参数化与 canonical 训练目标 | 关键特征与工程瓶颈 | 代表 WAM |
| :--- | :---: | :--- | :--- | :--- |
| **1. Iterative-Denoising (Diffusion + Flow Matching)**<br>[§4.4.1 Eq. 21–23](https://arxiv.org/pdf/2606.20781v1#page=21) | **62 篇**<br>（56.9%） | $p_\theta(s_{t+1:t+H}\mid c)=\int p(s^{(N_{\text{diff}})})\prod_{n=1}^{N_{\text{diff}}} p_\theta(s^{(n-1)}\mid s^{(n)}, c)\,ds$<br>$\mathcal{L}_{\text{diff}} = \mathbb{E}\|\epsilon - \epsilon_\theta(s^{(n)}, n, c)\|^2$<br>（注：**Flow Matching** 回归速度场 $\mathcal{L}_{\text{FM}}=\mathbb{E}\|(x_1-x_0)-v_\theta(x_t,t,c)\|^2$，论文归为同一迭代反向链家族的参数化变体） | 整窗并行去噪，最天然契合 Chunk 级耦合与强大视频 DiT 底座（`Wan` / `Cosmos-Predict2` / `CogVideoX` / `Latte`）；瓶颈在多步采样延迟，衍生出 ODE 截断与单步蒸馏。 | `UniPi`, `PAD`, `VPP`, `Genie Envisioner`, `VideoVLA`, `CosmosPolicy`, `Fast-WAM`, `S-VAM`, `GigaWorld-Policy`, `DriveVA` |
| **2. Autoregressive (Next-Frame / Next-Token)**<br>[§4.4.2 Eq. 24–27](https://arxiv.org/pdf/2606.20781v1#page=23) | **4 篇**（+1 篇 AR/Diff 混合 `DreamZero`） | $y_{1:M}=\text{Serialize}(Y),\ p_\theta(y_{1:M}\mid c_{\text{ar}})=\prod_{j=1}^M p_\theta(y_j\mid y_{<j}, c_{\text{ar}})$<br>$\mathcal{L}_{\text{ar}} = -\sum_{j=1}^M \log p_\theta(y_j \mid y_{<j}, c_{\text{ar}})$ | 天然因果、可复用 KV 缓存、避免多步扩散链；瓶颈是**串行逐元素生成开销**，延迟取决于序列化基底与动作块总长度。 | `GR-1`, `GR-2`, `WorldVLA`, `PhysGen`（连续 NOVA 先验 + 逐 token 扩散解码）；混合：`DreamZero` |
| **3. Joint-Embedding-Predictive (JEPA)**<br>[§4.4.3 Eq. 28–29](https://arxiv.org/pdf/2606.20781v1#page=24) | **1 篇**（另有 `DAWN` 归入 Hybrid） | $\mathcal{L}_{\text{jepa}}(\theta) = \mathbb{E}\big\|f_\theta^{\text{pred}}(E_{\text{ctx}}(x_{\text{ctx}})) - \text{sg}[E_{\text{tgt}}(x_{\text{tgt}})]\big\|^2$<br>预测分布退化为确定性 Dirac 分布，**永不求逆 $E_{\text{tgt}}$** | 推理回路极便宜、语义不变；仅预测基底，动作须借规划（`V-JEPA 2-AC`）或后接动作专家进入；无内在视觉质量指标。 | `FLARE`（普查 JEPA 代表）；混合借鉴：`DAWN` |
| **4. Hybrid (Shared Trunk + Generative/Action Heads / MoT)**<br>[§4.4.4 Eq. 30–31](https://arxiv.org/pdf/2606.20781v1#page=25) | **35 篇**<br>（32.1%） | $p_\theta(s, a\mid c) \propto g_\theta(c) \longrightarrow \{h_\theta^s, h_\theta^a\}$<br>共享编解码主干 $g_\theta$ 驱动双头或 MoT 模态专家，兼容全部三种耦合模式 | 2025–2026 增速最快的架构家族：MoT 解耦视频与动作参数缓解目标冲突，支持灵活的异步/独立时间步/验证器包装。 | `UVA`, `UWM`, `F1`, `Motus`, `LingBot-VA`, `BagelVLA`, `π0.7`, `X-WAM`, `NoiseGate`, `FFDC-WAM`, `τ0-WM`, `WALL-WM`, `PointWorld` |
| **5. LLM- & VLM-Backbone WAMs**<br>[§4.4.5 Eq. 32](https://arxiv.org/pdf/2606.20781v1#page=26) | **6 篇** | $s_{t+1:t+H} \sim \text{VLM}_\theta(\text{prompt}(c)),\quad a_{t:t+H-1} \sim q_\psi(\cdot \mid s_{t+1:t+H}, c)$ | 放弃视频生成主干，直接复用 VLM 栈成本（常冻结主干+Chunking）；必须将未来 Token/子目标/运动向量/Affordance 保留在推理路径内才过 WAM 门槛。 | `CoT-VLA`, `HiF-VLA`, `PALM`, `LDA-1B`, `ICLR-VR`, `ALAM`（`π0.7` 因配 BAGEL 世界模型归 Hybrid） |

### 6.5 Deployment Regime 与四元件组合全貌（§4.5–§4.6，Eq. 33–37）

【论文事实】令任务总步长为 $T$，单次生成长度 $H$ 基底的前向耗时为 $N_{\text{fwd}}(H)$，控制频率为 $f_{\text{ctrl}}$（[§4.5, PDF 第 27–29 页](https://arxiv.org/pdf/2606.20781v1#page=27)）：

| 部署机制 | 普查占比 | 视野与调用成本公式 | 实时可行条件 | 核心优劣与代表工作 |
| :--- | :---: | :--- | :--- | :--- |
| **Open-Loop Rollout**<br>（开环推演） | 18 篇 (16.5%)<br>+ 2 篇 Open/Chunk | $H \approx T,\quad C_{\text{open}}(T) = N_{\text{fwd}}(T)$（Eq. 33） | 仅付一次，不随 $f_{\text{ctrl}}$ 增长 | 省算力但**完全无法响应环境扰动**，全部域偏移须由底层追踪器硬扛（`UniPi`, `AVDC`, `DreamGen`, `LVP`, `PointWorld` 离线 MPPI）。 |
| **Chunked Closed-Loop**<br>（分块闭环） | **80 篇 (73.4%)**<br>绝对主流 | $H = K,\quad C_{\text{chunk}}(T,K) = \lceil T/K \rceil N_{\text{fwd}}(K)$（Eq. 34） | $\dfrac{N_{\text{fwd}}(K)}{K} < \dfrac{1}{f_{\text{ctrl}}}$ | 将大模型开销均摊至 $K$ 步，是实机部署事实标准；前沿向**任务感知自适应切块**演化：`FFDC-WAM`（漂移验证早停重规划）、`WALL-WM`（按语义事件边界切块）、`HarmoWAM`（快慢双环）。 |
| **Single-Step Closed-Loop**<br>（单步闭环） | 8 篇 (7.3%) | $H = 1,\quad C_{\text{single}}(T) = T \cdot N_{\text{fwd}}(1)$（Eq. 35） | $N_{\text{fwd}}(1) < \dfrac{1}{f_{\text{ctrl}}}$ | 反应灵敏度最高但每步开销极重，仅在紧凑基底或强异步优化下可行（`GR-1`, `PAD`, `VPP`, `WorldVLA`, `DreamZero`, `Dex4D`, `OmniVTA`, `PhysGen`）。 |
| **Interactive Simulator**<br>（交互式长程缓存） | 1 篇 (0.9%) | $C_{\text{int}}(t) = N_{\text{fwd}}^{\text{cached}}(M(t))$（Eq. 36） | 受限于状态显存 $M(t)$ | 无固定终点、可中途随时转向，复用 KV 缓存或持久潜态；标准注意力下累计代价随 $t$ 二次增长，压力转向记忆持久性（普查唯一代表 `LingBot-VA`；背景：`InteractiveWorldSimulator`, `EnerVerse`, `Dreamer 4`）。 |

【本文工程启示】对 Tables 1–2 交叉统计可以发现一个极具指导性的规律（[§4.6, PDF 第 29 页](https://arxiv.org/pdf/2606.20781v1#page=29)）：**$\Phi$ 与 $B$ 是训练期重资产决策，收敛集中于 Pixel/Feature/Geometric 与 Diffusion/Hybrid；而真正拉开发布后工程代差的战场在 $F$ 与 $D$**——例如因果注意力掩码、逐潜变量噪声门控、异步流水线重叠、置信度触发重规划与慢快双频解耦。

---

## 7. 核心算法改善与工程优化演进脉络（Bottleneck → Fix → Gain → Tradeoff）

结合原文 §3–§7 的横向剖析与 109 篇普查演进链，我们可以提炼出决定 WAM 从“实验室视频演示”走向“真实高频机器人控制”的 **6 条核心工程优化主线**：

### 演进线 1：像素渲染算力瓶颈 → 潜特征截断、单步蒸馏与推理免视频
- **原始瓶颈（Bottleneck）**：早期 Render-and-Decode（`UniPi`、`VLP`）需完整运行数十步视频扩散与 VAE 像素解码，推理耗时长达秒级至十秒级，而下游控制头实际并未消耗绝大部分像素纹理（[§3.1, PDF 第 9 页](https://arxiv.org/pdf/2606.20781v1#page=9)）。
- **核心改进（Fix）**：
  1. **中间特征截断（Feature-tap）**：`VPP` [62] 截断 SVD 中间表征；`mimic-video` [132] 与 `DiT4DiT` [113] 截取 `Cosmos-Predict2/2.5` 中间 ODE 状态；`Genie Envisioner` [102] 仅用单步去噪潜缓存喂给流匹配动作头；
  2. **单步自蒸馏**：`S-VAM` [181] 将多步扩散自蒸馏为单次前向的几何+语义前瞻特征；
  3. **共训免渲染 / 编码器直出**：`UVA` [93] 与 `UWM` [213] 利用独立扩散时间步在推理期折叠视频头；`GigaWorld-Policy` [186] 用动作中心因果掩码允许跳过未来视频 Token；`Fast-WAM` [193] 甚至完全屏蔽测试期未来分支，仅用视频共训塑形后的编码器隐态控动（[§3.2 & §7.1, PDF 第 10、39 页](https://arxiv.org/pdf/2606.20781v1#page=10)）。
- **工程收益（Gain）**：保留视频预训练带来的强动力学泛化，同时使推理延迟下降 1–2 个数量级，率先迈入实机闭环。
- **新权衡（Tradeoff）**：彻底失去像素空间直观可检视性与 FVD/LPIPS 廉价诊断指标，只能靠昂贵的闭环实测验证（[§3.2 & §4.2.2, PDF 第 10、15 页](https://arxiv.org/pdf/2606.20781v1#page=10)）。

### 演进线 2：未来预测与动作脱节 / 未来信息泄露 → 因果掩码、MoT 与异步联合去噪
- **原始瓶颈（Bottleneck）**：① 级联架构存在“视频出错 + 逆动力学再出错”两段误差叠加；② 标准视频扩散采用双向时空注意力，训练期当前动作会**“偷看”未来帧信息**，导致在自身想象中抓取完美、上真机闭环时却抓空（[§5.2, PDF 第 33 页](https://arxiv.org/pdf/2606.20781v1#page=33)）。
- **核心改进（Fix）**：
  1. **防泄露因果掩码**：`WorldVLA` [14] 引入动作块掩码阻断动作 Token 关注未来像素 Token；`GigaWorld-Policy` [186] 严格单向隔离；`CoT-VLA` [201] 用因果注意力生成视觉思维链后再切换短序列全注意力解码动作；
  2. **并行与异步提速**：`UD-VLA` [19] 同步离散联合去噪较自回归提速约 **4×**（[§5.2, PDF 第 33 页](https://arxiv.org/pdf/2606.20781v1#page=33)）；`X-WAM` [51] 让动作分支先于视频分支结束去噪；`NoiseGate` [67] 学习逐潜变量去噪步门控；`τ0-WM` [209] 独立采样视频与动作流时间；
  3. **MoT 混合专家解耦**：`F1` [111]、`Motus` [10]、`LingBot-VA` [88] 为理解、视觉与动作分配专属专家路由。
- **工程收益（Gain）**：杜绝训练-推理因果错位，提高世界-动作一致性并削减尾步无效视觉去噪。
- **新权衡（Tradeoff）**：联合损失 $\mathcal{L}_{\text{gen}} + \lambda \mathcal{L}_{\text{act}}$ 存在多目标梯度竞争，高度依赖“先视频预训练 → 后引入 $\lambda$ 调度”的精细课程（[§4.3.2 & §4.4.4, PDF 第 20、26 页](https://arxiv.org/pdf/2606.20781v1#page=20)）。

### 演进线 3：视频模型物理幻觉 → 沿“物理抽象阶梯”下探与多模态接触约束
- **原始瓶颈（Bottleneck）**：视觉逼真 $\neq$ 物理可执行。纯 RGB 预测常出现机械臂穿模、超出关节限位、单帧缺乏动量感（`FlowDreamer` 推动惯性失效），且完全看不到接触力、摩擦与滑移（[§5.4 & §7.6, PDF 第 34–35、41 页](https://arxiv.org/pdf/2606.20781v1#page=34)）。
- **核心改进（Fix）**：
  1. **沿视觉-几何抽象阶梯逐级剥离外观噪声**：RGB → 4D RGB-D-Normal（`TesserAct`, `MVISTA-4D`, `X-WAM`）→ 2D/3D 物体光流与点轨（`Im2Flow2Act`, `3DFlowAction`, `PointWorld`, `JOPAT`）→ 语义掩码/空间价值图（`MWM`, `AIM`）；
  2. **引入接触力与视触觉模态**：`OmniVTA` [206] 预测触觉接触潜态并配对高频反射控制器；`AdaWorldPolicy` [191] 增加力预测分支利用力矩偏差在线自适应；`DexWM` [44] 预测手指级交互并加手部运动学一致性损失；
  3. **本体运动学共模与奖励对齐**：`CosmosPolicy` [79] 将未来本体感知编码为联合潜帧；`EVA` [162] 用冻结 IDM 平滑度与限位奖励经 GRPO 对齐规划器。
- **工程收益（Gain）**：大幅压低外观纹理干扰，将想象未来收缩到机器人运动学与接触可行流形内。
- **新权衡（Tradeoff）**：强依赖上游追踪/深度估计器质量；当前触觉力代理尚未完成严格物理标定，点云基底也仍缺失摩擦与表面柔顺度参数（[§7.5–§7.6, PDF 第 41 页](https://arxiv.org/pdf/2606.20781v1#page=41)）。

### 演进线 4：高延迟难入高频控制 → Chunk 分摊、异步流水与按需触发想象
- **原始瓶颈（Bottleneck）**：百亿级视频主干单次推理耗时远高于控制周期，且固定频率每步全量想象在简单空程转移阶段造成巨大算力浪费（[§7.1, PDF 第 39 页](https://arxiv.org/pdf/2606.20781v1#page=39)）。
- **核心改进（Fix）**：
  1. **Chunk 分摊与异步重叠**：73.4% 的 WAM 采用 Chunked 闭环；`LingBot-VA`、`MotuBrain`、`DreamZero` 将下一块推演重叠隐藏在上一块执行期内，其中 **`DreamZero` 以 14B 自回归视频扩散模型达成 7Hz 实机闭环**（[§5.2–§5.3, PDF 第 33–34 页](https://arxiv.org/pdf/2606.20781v1#page=33)）；`π0.7` 每 4 秒异步刷新子目标图像配 860M 高频流匹配专家；
  2. **按需触发与状态自适应调度**：`FFDC-WAM` [161] 用轻量因果验证器比对预测与实测潜态，仅在漂移时触发重规划；`DreamAvoid` [33] 仅在关键风险阶段触发视频想象评估候选；`SANTS` [146] 与 `HarmoWAM` [36] 按任务阶段与过程信号自适应切算力。
- **工程收益（Gain）**：开始实现“按动作期望价值动态消费算力”——常规阶段低耗高速、接触/风险阶段重度推演。
- **新权衡（Tradeoff）**：长 Chunk 面对突变易过时；现有触发器多是“执行/重规划”二元开关，尚难连续决定重生成多长的未来视野（[§7.1, PDF 第 39 页](https://arxiv.org/pdf/2606.20781v1#page=39)）。

### 演进线 5：机器人动作标注稀缺 → 潜动作预训练、便携人类视频与神经合成轨迹
- **原始瓶颈（Bottleneck）**：真机遥操作每小时同时消耗硬件与操作员成本，且不同机械臂/灵巧手动作空间异构，难以单独喂饱基础模型（[§6.1 & §7.2, PDF 第 36、40 页](https://arxiv.org/pdf/2606.20781v1#page=36)）。
- **核心改进（Fix）**：
  1. **无动作视频潜动作发现**：`LAPA` [187]、`Motus` [10]、`LDA-1B` [112] 从无标注视频学习紧凑潜动作；`ALAM` [149] 对潜转移施加组合与可逆代数一致正则；`DUST` [171] 证明无动作 BridgeV2 视频仅在嵌入空间预训练也能增益下游策略；
  2. **便携人类采集与分阶段对齐**：`EgoMimic`、`EgoVerse`、`EgoDex`（Vision Pro 灵巧双手）、`EgoScale`（展现清晰灵巧预训练缩放律）与 `Human2Robot` 配对采集；
  3. **WAM 合成神经轨迹**：`DreamGen` [73]、`RIGVid` [133]、`GraspDreamer` [147] 将生成视频转伪动作或重定向轨迹回喂训练。
- **工程收益（Gain）**：打通互联网规模视频数据红利，大幅提升低数据任务与人-机/跨本体迁移能力。
- **新权衡（Tradeoff）**：潜动作缺物理力/接触解释、码本过粗损及精细抓取；落地仍离不开本体专属逆动力学/解码标定，且**不匹配的第一视角视频可能产生负迁移**（如 `VidMan` 与 `VLA-JEPA` 的消融发现，[§7.2, PDF 第 40 页](https://arxiv.org/pdf/2606.20781v1#page=40)）。

### 演进线 6：长程开环漂移与显存二次爆炸 → KV 观测替换、多尺度哈希与有界记忆
- **原始瓶颈（Bottleneck）**：长程部署面临 **Drift（误差滚雪球漂移）、Cost（全历史注意力二次膨胀）、Forgetting（滑窗截断遗忘被遮挡物体）** 三难困局；`IRASim` 重叠上下文仍漂移、`PhysGen` 受限于固定物理包上下文（[§5.3 & §7.3, PDF 第 34、40 页](https://arxiv.org/pdf/2606.20781v1#page=34)）。
- **核心改进（Fix）**：
  1. **真实观测重锚定**：`DreamZero` [188] 与 `LingBot-VA` [88] 每执行完一块即用实测帧替换 KV 缓存中的想象帧，以极低代价重置漂移；
  2. **有界记忆与多尺度压缩**：`DexWM` [44] 维持有界测试记忆支撑 **900 小时**人-机交互；`Act2Goal` [208] 用多尺度时间哈希保持近期稠密、远期稀疏；`CLWM` [27] 用双态测试时训练（Dual-State TTT）记忆取代增长 KV 缓存；`3D-ALP` [142] 引入 3D 空间锚定持久场景记忆。
- **工程收益（Gain）**：在可控内存预算下有效延长闭环连贯操作时长。
- **新权衡（Tradeoff）**：有界测试时更新对参数敏感、仍可能遗忘早期物体细节，距离“小时级动态场景不降质交互”仍有显著缺口（[§7.3, PDF 第 40 页](https://arxiv.org/pdf/2606.20781v1#page=40)）。

---

## 8. WAM 五大核心性质、数据生态与评测体系（§5–§6）

### 8.1 五大核心具身性质：不是独立清单，而是相互拉扯的张力系统（§5）

【论文事实】论文 §5 指出，一个 WAM 进入真实控制回路后必须经受五大性质考验（[§5.1–§5.5, PDF 第 32–36 页](https://arxiv.org/pdf/2606.20781v1#page=32)），且**任何一项的提升往往以另一项的成本或约束为代价**：

| 核心性质 | 核心定义与机制谱系 | 代表案例（论文事实） | 耦合张力（牵一发动全身） |
| :--- | :--- | :--- | :--- |
| **1. Interactability**<br>可交互性<br>[§5.1, PDF p.32–33](https://arxiv.org/pdf/2606.20781v1#page=32) | 动作能否在生成过程中塑造未来，而非仅在生成后被动解码。呈单调旋钮谱系：后置解码 → 手势/区域条件 → 桥接/同步去噪 → 共享主干 → 逐去噪步潜动作注入；另一端为极窄瓶颈通道。 | `UniPi` → `This&That` → `ARDuP` → `CoVAR/VAG` → `UWM/Motus/CosmosPolicy` → `AdaWorld`；窄瓶颈：`AIM` 价值图、`π0.7` 稀疏子目标、`GigaWorld-Policy` | 动作绑定越早、交互越强，则**因果性**必须守卫的无泄露通道就越窄、模块化越弱。 |
| **2. Causality**<br>因果性<br>[§5.2, PDF p.33](https://arxiv.org/pdf/2606.20781v1#page=33) | 兼管“正确性（禁止未来泄露给当前动作）”与“延迟（把算力花在能改变下一动作的部分）”。机制含因果 Token 流、动作块防泄露掩码、早退/异步重叠与 Diffusion Forcing。 | `PhysGen`（多 token 前瞻仅执首 token）、`WorldVLA` 掩码、`UD-VLA`（4× 提速）、`LingBot-VA`/`DreamZero` 异步流水、`LVP` 扩散强迫 | 阻断双向时空注意会牺牲部分视频时间平滑度，迫使设计更精细的因果缓存与噪声调度。 |
| **3. Persistence**<br>持久性<br>[§5.3, PDF p.34](https://arxiv.org/pdf/2606.20781v1#page=34) | 反复行动-观测-重规划下的长程一致性，对抗 **Drift / Cost / Forgetting** 三难困局。核心机制为观测替换重锚定与有界记忆。 | `DreamZero`（14B @ 7Hz KV 观测替换）、`DexWM`（有界记忆 900h）、`Act2Goal`（多尺度时间哈希）、`CLWM`（Dual-State TTT） | 换取持久性的**有界内存预算**，往往同时挤压了长视野下的空间细节与**物理合理性**。 |
| **4. Physical Plausibility**<br>物理合理性<br>[§5.4, PDF p.34–35](https://arxiv.org/pdf/2606.20781v1#page=34) | 未来必须**可被机器人本体真实执行**，而非仅视觉逼真。依托三支柱：① 视觉-几何抽象阶梯；② 触觉/力等接触模态；③ 本体与运动学链一致性。 | `MWM`（掩码去光度噪声）、`OmniVTA`（触觉慢快双环）、`AdaWorldPolicy`（力矩自适应）、`CosmosPolicy`（本体潜帧）、`DexWM`（手部一致损失） | 沿抽象阶梯下探虽提升物理约束与效率，但越紧凑的基底越难用通用视觉指标检视，且缺少力/摩擦标定。 |
| **5. Generalization**<br>泛化性<br>[§5.5, PDF p.35–36](https://arxiv.org/pdf/2606.20781v1#page=35) | 比 VLA 语义泛化更严苛：**预测基底与动作通路必须同时熬过分布偏移**（任务/物体/场景/相机/本体）。分三条迁移路径：① 视频先验迁移；② 基底迁移（光流/掩码/DINO 特征）；③ 动作抽象与数据配方迁移。 | 视频先验：`GR-2`, `VideoVLA`, `DreamZero`（短无动作视频跨本体适配）, `LVP`；基底：`Im2Flow2Act`, `MWM`, `FRAPPE`, `LDA-1B`；动作抽象：`DUST`, `ALAM`；Scaling：`EgoScale` | **核心准则：“在仍能约束控制的最高不变性层级上预测”**；但抽象度越利于泛化，其预测未来就越难独立评估。 |

### 8.2 五大 WAM 训练数据源权衡矩阵（§6.1，[PDF 第 36–37 页](https://arxiv.org/pdf/2606.20781v1#page=36)）

| 数据源类别 | 规模扩展性 | 动作标签保真度 | 物理/本体匹配度 | 代表数据集与平台（论文引用） | 工程定位与核心短板 |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **1. 机器人遥操作** | 低（耗机时+人工） | **极高** | **最高** | `Open X-Embodiment` [21], `RoboMIND` [175], `RoboSet`, `RoboTurk`, `Robo360`, `Human2Robot` [176], `RoboNet` | 最终动作解码与本体标定的黄金监督源；采集吞吐是整个领域的硬瓶颈。 |
| **2. 便携人类演示** | 中高 | 中（含手部 3D 轨） | 中（存在人-机本体差） | `EgoMimic` [77], `EgoVerse` [135], `EgoDex` [60]（Apple Vision Pro 双手） | 脱离真机大幅提速采集；`EgoVerse` 发现场景多样性常胜于原始体量，但需跨本体重定向。 |
| **3. 互联网第一视角/教学视频** | **极高** | **无动作标签** | 低 | `Ego4D` [45], `Ego-Exo4D`, `EPIC-KITCHENS`, `HD-EPIC`, `EgoVid-5M`, `OpenEgo`, `EgoScale` [205], `Egocentric-10k` | 供给宏观视觉与物体动态先验；须显式解决缺动作问题（预训练视频底座或潜动作/IDM 恢复），且部分（如 `EgoScale`、Sora 类）闭源影响复现。 |
| **4. 物理仿真器** | 高（低边际成本） | **极高** | 受限于 Sim-to-Real 差 | `Robosuite`, `ManiSkill 2/3`, `MetaWorld`, `LIBERO`, `IsaacSim`, `SimplerEnv`, `RoboCasa`, `RoboTwin 1/2`, `RoboCerebra`, `RoboVerse`, `RoboData` | 可控课程与廉价大规模评测/训练基座；依赖互联网视觉先验或抽象基底弥合仿-真差距。 |
| **5. WAM 合成神经轨迹** | 高 | 依赖伪动作恢复 | 继承生成器物理误差 | `DreamGen` [73], `RIGVid` [133], `GraspDreamer` [147]（背景：`IRASim`, `Cosmos-Transfer1`） | 介于仿真与真机之间，兼具互联网视觉真实感，但会同步放大生成器的物理幻觉。 |

### 8.3 评测体系的核心撕裂与两阶段演进（§6.2，[PDF 第 38 页](https://arxiv.org/pdf/2606.20781v1#page=38)）

【论文事实】WAM 评测必须同时审判“预测”与“行动”，而现有体系存在清晰但撕裂的成本-效度排序：

1. **视觉保真指标（FVD, FID, LPIPS, PSNR, SSIM, DreamSim）**：最廉价，但**奖励画质而非动作效用**——一个纤毫毕现的 Rollout 只要接触点偏移几毫米就会抓空，反之极度稀疏的潜表征（`Fast-WAM`, `GigaWorld-Policy`）却能驱动高成功率策略。`WorldScore` [31] 与 `WorldSimBench` [136] 尝试将其与闭环动作表现配对。
2. **闭环任务基准（吞吐 vs 物理效度权衡）**：
   - **高吞吐仿真套件**：`LIBERO` 家族（含鲁棒性变体 `LIBERO-Plus`, `LIBERO-PRO`, `LIBERO-X`）、`RoboMME`（记忆基准）、`robomimic`, `MetaWorld`, `ManiSkill 2/3`, `HomeRobot`, `VLABench`, `RoboEval`, `RoboVerse`；
   - **高物理效度真机竞技场**：`RoboArena` [5]、`RoboChallenge` [179]（高成本难高频复现）；
   - **世界模型代理评测**：`DWorldEval` [97]（离散扩散世界模型闭环打分）、Veo 世界仿真评测 [151]，高度依赖模拟器自身保真度。
   - **级联双层检查**：`NovaFlow`、`Dream2Flow`、`TraceGen`、`RoboFlow4D` 须拆开独立诊断“基底预测失败”还是“动作翻译失败”。
3. **严重缺失的维度**：物理合理性（触觉/力误差、运动学一致）与小时级长程连贯性尚无统一标准指标（`RoboScape`, `PhysWorld` 处于早期探索）。
4. **行业演进共识**：正收敛向 **“两阶段协议”**——先用廉价的视觉/表征初筛，再在**显式算力、显存与延迟预算约束下（Accuracy-at-Budget）**做选择性闭环评测；如何标定初筛分数到闭环成功率的转化系数，仍是悬而未决的核心问题（[§6.2 & §7.7, PDF 第 38、41–42 页](https://arxiv.org/pdf/2606.20781v1#page=38)）。

---

## 9. 开放挑战、工程选型决策树与 FAQ / 术语表（§7–§8）

### 9.1 七大紧密耦合的开放挑战（§7.1–§7.7，[PDF 第 39–42 页](https://arxiv.org/pdf/2606.20781v1#page=39)）

1. **§7.1 Dream More or Act More?** —— 打造连续可控的“保真度-延迟曲线”，并在运行时按**动作期望价值**动态决定算力（高不确定性/接触临界多想，空程少想），打破单调二元开关。
2. **§7.2 What Data Should Each Stage Learn From?** —— 建立跨“数据源 × 训练阶段（预训练/对齐/动作落地/门控）× 质量 × 模型规模”的**联合缩放律**，避免盲目混池导致负迁移。
3. **§7.3 Can Memory Keep Up?** —— 让记忆成本随**场景复杂度**而非**回合长度**增长，把有界记忆、3D 空间索引与观测替换融为一体。
4. **§7.4 How Can WAMs Generalize?** —— 拒绝空泛宣称“通用泛化”，在训练前即声明目标分布偏移（域随机化/新物体/跨形态），并匹配对应基底与适配器设计。
5. **§7.5 What Grounds Abstract Action?** —— 兼顾潜动作/光流的数据扩展红利与物理可解释手柄，克服估计器依赖与码本不透明性。
6. **§7.6 When Is a Future Physical?** —— 把动量、摩擦、表面柔顺度与标定接触力内建进基底与损失，而非只评平滑度与关节限位。
7. **§7.7 What Should Evaluation Report?** —— 强制推进 **Accuracy-at-Budget** 联合报告：在同一坐标轴上同时披露**任务成功率、端到端延迟、持续视野长度、峰值显存与分阶段接触失败标签**（避免混合平均掩盖 `HarmoWAM` 揭示的“转移好但精插差”现象）。

### 9.2 工程选型决策树（【本文工程启示】）

面对真实机器人项目，可基于本综述的四元件坐标按以下 5 步快速收敛选型：

```text
[Step 1] 控制频率与端侧算力预算是否严格（例如 ≥ 10–30 Hz，单卡边缘部署）？
  ├─ 是（低延迟优先）──► 排除全帧 Render-and-Decode，进入 Latent-Only 或 Video-Gen-Free：
  │     ├─ 已有预训练视频底座（Wan / Cosmos / SVD）？
  │     │     ├─ 是 ──► 采用「视频共训 + 推理特征截断/单步蒸馏/免视频分支」
  │     │     │         (参考：Fast-WAM / S-VAM / GigaWorld-Policy / mimic-video)
  │     │     └─ 否（偏重 VLM 语义栈）──► 采用「VLM + 冻结教师嵌入 / 极简几何」
  │     │               (参考：FLARE / LDA-1B / HiF-VLA / ALAM)
  └─ 否（离线规划 / 慢快双频 / 强零样本跨场景泛化优先）──►
        ├─ 需要可视化审计或跨本体直接复用视频先验？
        │     └─ 是 ──► Render-and-Decode 稀疏关键帧 / 异步子目标 / 关键阶段触发
        │               (参考：π0.7 4s异步子目标 / DreamZero 7Hz观测替换 / DreamAvoid)
        └─ 强物理接触或 3D 几何密集任务（灵巧手 / 装配 / 遮挡）？
              └─ 是 ──► 在基底 Φ 引入 3D 点流/光流 + 本体潜帧 + 视触/力觉闭环
                        (参考：PointWorld / OmniVTA / AdaWorldPolicy / CosmosPolicy / DexWM)
```

### 9.3 高频 FAQ 与核心术语表

#### 常见问题（FAQ）
- **Q1：既然 `Fast-WAM` 等工作推理时都不生成未来视频了，为什么还算 WAM 而不是普通 VLA？**  
  **A**（[§2.3 & §4.2.2, PDF 第 6、15 页](https://arxiv.org/pdf/2606.20781v1#page=6)）：因为 `Fast-WAM` 在训练期通过视频预测联合塑形了整个编码器动力学隐态，且动作专家消费的就是该未来预测塑形后的特征基底；它区别于普通直接 VLA $p(a|o,l)$，也区别于仅挂一个与动作通路解耦、随后丢弃的辅助损失头。
- **Q2：为什么 `GR-1`、`WorldVLA`、`DreamZero` 表格里基底写的是 `Pixel (latent)`，却被归在 Render-and-Decode 而非 Latent-Only？**  
  **A**（[§3 & §4.2.1, PDF 第 6、8–10、14–15 页](https://arxiv.org/pdf/2606.20781v1#page=8)）：① 基底轴看“是否存在固定视频解码器”，VAE/VQ 潜码都属 `Pixel (latent)`；② 哲学轴看“推理/监督契约是否仍把可解码像素视频保留在生成承诺里”——`WorldVLA` / `Motus` / `DreamZero` 在默认前向联合路径中持续生成完整像素可解码未来帧，而 `UWM` / `GigaWorld-Policy` / `τ0-WM` 在默认推理控制路径中显式跳过像素渲染/折叠视觉分支，故划归 Latent-Only。
- **Q3：Flow Matching 是不是一种独立于 Diffusion 的第六种主干族？**  
  **A**（[§4.4.1, PDF 第 22–23 页](https://arxiv.org/pdf/2606.20781v1#page=22)）：不是。论文明确将 Conditional Flow Matching 归类为迭代反向链主干（Eq. 21）下的**速度场分数参数化变体**（用 Euler 反向积分替代噪声预测链），其与耦合族选择相互独立。

#### 核心术语表（Acronyms & Glossary）

| 缩写 / 术语 | 英文全称 | 中文解释与本综述语境 |
| :--- | :--- | :--- |
| **WAM** | World Action Model | 世界动作模型：将未来预测基底保留在动作生成、评分、校验或联合训练路径内的具身模型。 |
| **VLA** | Vision-Language-Action Model | 视觉-语言-动作模型：直接学习 $p(a\mid o, l)$ 的反应式具身策略。 |
| **VGM / VWM** | Video Generation / Video World Model | 视频生成模型 / 动作条件视频世界模型，本身未闭环输出动作。 |
| **Predictive Substrate ($\Phi$)** | Predictive Substrate | 预测基底：WAM 暴露给动作通路的未来表征空间（Pixel-grounded / Feature / Geometric / Affordance）。 |
| **IDM** | Inverse Dynamics Model | 逆动力学模型：根据相邻观察帧反推动作的模块，常用于级联 Post-prediction Head。 |
| **MoT** | Mixture-of-Transformers | 混合 Transformer 专家架构，将理解、视频生成与动作路由分离以缓解联合训练冲突（如 `F1`, `Motus`, `LingBot-VA`）。 |
| **JEPA** | Joint-Embedding Predictive Architecture | 联合嵌入预测架构：在冻结/EMA 教师嵌入空间做确定性特征预测，不重建像素（如 `V-JEPA 2`, `FLARE`）。 |
| **MPPI / MCTS** | Model Predictive Path Integral / Monte Carlo Tree Search | 模型预测路径积分采样 / 蒙特卡洛树搜索，常用于 Action-Conditioned Rollout 候选规划。 |
| **KV-Cache Replacement** | Key-Value Cache Observation Replacement | KV 缓存真实观测替换：用实测帧覆盖想象帧以阻断长程漂移（如 `DreamZero` 14B@7Hz）。 |
| **TTT Memory** | Test-Time Training Memory | 测试时训练有界记忆：替代随回合长度膨胀的 KV 缓存（如 `CLWM` Dual-State TTT）。 |

---

## 10. 原文图表全索引与核心参考文献

### 10.1 原文图表全索引（`arXiv:2606.20781v1`）

| 原文编号 | 标题与核心内容 | 物理 PDF 页码 | 本地裁剪图路径 |
| :--- | :--- | :---: | :--- |
| **Fig. 1** | *Definition of a World Action Model*（VLA vs WM vs WAM 及三种动作路径边界） | [PDF 第 5 页](https://arxiv.org/pdf/2606.20781v1#page=5) | [`figures/wam/fig01_wam_definition.png`](./figures/wam/fig01_wam_definition.png) |
| **Fig. 2** | *Three Design Philosophies of World Action Models*（Render-and-Decode / Latent-Only / Video-Gen-Free） | [PDF 第 7 页](https://arxiv.org/pdf/2606.20781v1#page=7) | [`figures/wam/fig02_three_design_philosophies.png`](./figures/wam/fig02_three_design_philosophies.png) |
| **Fig. 3** | *Chronological Stream of Representative WAMs*（2023–2026.05 按三类哲学编年流线） | [PDF 第 8 页](https://arxiv.org/pdf/2606.20781v1#page=8) | [`figures/wam/fig03_chronological_stream.png`](./figures/wam/fig03_chronological_stream.png) |
| **Fig. 4** | *The Anatomy of a World Action Model*（四元件 $\Phi, B, F, D$ 闭环解剖图） | [PDF 第 13 页](https://arxiv.org/pdf/2606.20781v1#page=13) | [`figures/wam/fig04_wam_four_ingredient_anatomy.png`](./figures/wam/fig04_wam_four_ingredient_anatomy.png) |
| **Fig. 5** | *Predictive Substrate Categories*（四大预测基底分类与 Joint Cells） | [PDF 第 17 页](https://arxiv.org/pdf/2606.20781v1#page=17) | [`figures/wam/fig05_predictive_substrates.png`](./figures/wam/fig05_predictive_substrates.png) |
| **Fig. 6** | *Three Action-Coupling Families*（Action-Conditioned Rollout / Joint Denoising / Post-Prediction Head） | [PDF 第 18 页](https://arxiv.org/pdf/2606.20781v1#page=18) | [`figures/wam/fig06_action_coupling_families.png`](./figures/wam/fig06_action_coupling_families.png) |
| **Table 1** | *Census of WAMs in Render-and-Decode (58) and Latent-Only (38)*（96 篇完整 4-Tuple 普查表） | [PDF 第 30–31 页](https://arxiv.org/pdf/2606.20781v1#page=30) | 见正文 §4–§6 统计与交互探索器 |
| **Table 2** | *Census of Video-Generation-Free WAMs (13)*（13 篇完整 4-Tuple 普查表） | [PDF 第 31–32 页](https://arxiv.org/pdf/2606.20781v1#page=31) | 见正文 §4–§6 统计与交互探索器 |

### 10.2 核心参考文献精选（按原文编号索引）

- **主读旗舰综述**：Qiuhong Shen et al., *World Action Models: A Survey — Dream Less, Act More*, `arXiv:2606.20781v1`, Jun 2026.
- **姊妹与互补综述**：Siyin Wang et al., *World Action Models: The Next Frontier in Embodied AI*, `arXiv:2605.12090v1`, May 2026；Zuxing Lu et al., *World-Action Models for Robot Learning and Control: A Survey*, `arXiv:2609.16074v1`, Sep 2026.
- **Render-and-Decode 里程碑**：`[29]` UniPi (`2302.00111`)；`[81]` AVDC (`2310.08576`)；`[172]` GR-1 (ICLR 2024)；`[52]` PAD (`2411.18179`)；`[201]` CoT-VLA (CVPR 2025)；`[202]` TesserAct (`2504.20995`)；`[73]` DreamGen (`2505.12705`)；`[14]` WorldVLA (`2506.21539`)；`[111]` F1 (`2509.06951`)；`[10]` Motus (`2512.13030`)；`[140]` VideoVLA (`2512.06963`)；`[188]` DreamZero (`2602.15922`)；`[72]` π0.7 (`2604.15483`)；`[33]` DreamAvoid (`2605.11750`)；`[67]` NoiseGate (`2605.07794`).
- **Latent-Only 里程碑**：`[177]` Im2Flow2Act (CoRL 2024)；`[62]` VPP (`2412.14803`)；`[93]` UVA (`2503.00200`)；`[213]` UWM (`2504.02792`)；`[102]` Genie Envisioner (`2508.05635`)；`[132]` mimic-video (`2512.15692`)；`[79]` CosmosPolicy (`2601.16163`)；`[88]` LingBot-VA (`2601.21998`)；`[181]` S-VAM (`2603.16195`)；`[193]` Fast-WAM (`2603.16666`)；`[186]` GigaWorld-Policy (`2603.17240`)；`[206]` OmniVTA (`2603.19201`)；`[32]` AIM (`2604.11135`)；`[109]` MWM (`2604.19683`)；`[161]` FFDC-WAM (`2605.06222`)；`[209]` τ0-WM (`2606.01027`)；`[92]` WALL-WM (`2606.01955`).
- **Video-Generation-Free 里程碑**：`[204]` FLARE (`2505.15659`)；`[171]` DUST (`2510.27607`)；`[194]` Audio-WM (`2512.08405`)；`[103]` HiF-VLA (`2512.09928`)；`[44]` DexWM (`2512.13644`)；`[68]` PointWorld (`2601.03782`)；`[107]` PALM (`2601.07060`)；`[112]` LDA-1B (`2602.12215`)；`[200]` FRAPPE (`2602.17259`)；`[124]` ICLR-VR (`2603.07530`)；`[149]` ALAM (`2605.10819`)；`[2]` Feedback-WM (`2605.15705`).
