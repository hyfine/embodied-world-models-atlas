# 具身智能世界模型旗舰综述精读：从 Plausible 到 Controllable 再到 Actionable（Yao et al., 2026）

> **阅读边界声明**：本文严格区分三类信息来源——① **论文事实**（均附精确节号、图表号及本地 PDF 物理页码超链接）；② **跨综述对比与行业背景补充**（显式标明 `[跨综述/背景补充]`，用于补全生态坐标而非归因于原论文作者）；③ **本文工程启示**（显式标明 `[工程启示]`，供研发架构选型参考）。文中所有公式、分类计数与表格均核对自原文，不虚构任何未在论文中出现的实验数字。

---

## 1. 论文元信息、选型理由与 2024–2026 World Model 综述横向对比

### 1.1 论文元信息（论文事实）

| 字段 | 内容 |
|---|---|
| **论文标题** | *World Models for Embodied Intelligence: From Plausible to Controllable to Actionable* |
| **arXiv 编号与版本** | `arXiv:2609.16697v1` (`[cs.RO]`, 提交日期 2026-09-15，首页日期 2026-09-16) |
| **作者团队** | Nanjie Yao, **Hao Wang\***, Chong Cheng, Zhikang Chen, Wenzhe Li, Jiafei Lyu, Li Shen, Peilin Zhao, Zongqing Lu, Gao Huang, Steven Hoi, Dacheng Tao, **Deheng Ye\*** |
| **所属机构（11 所）** | HKUST(GZ)、牛津大学（Oxford）、普林斯顿大学（Princeton）、腾讯（Tencent）、中山大学、上海交通大学、北京大学、清华大学、阿里巴巴集团、新加坡管理大学（SMU）、南洋理工大学（NTU） |
| **篇幅与规模** | 全文 **51 页**（正文 35 页 + 参考文献 16 页），收录 **275 篇文献**，其中主分类树（Fig. 2）涵盖 **179 篇核心代表作**，包含 **5 张机制与分类图**、**4 张系统对照表**、**4 条核心数学判据（Eq. 1–4）** |
| **本地 PDF 源文件** | [`260915_PCA-Survey_World Models for Embodied Intelligence From Plausible to Controllable to Actionable.pdf`](https://arxiv.org/pdf/2609.16697v1#page=1) |

### 1.2 2024–2026 World Model 综述横向对比与旗舰选型理由 `[跨综述/背景补充 + 原文 Table 1]`

为确立 2026 年具身世界模型领域的最佳旗舰精读入口，我们将本地书架上四篇最具代表性的 World Model 综述进行了横向核验（并对照本文 [Table 1, PDF 第 4 页](https://arxiv.org/pdf/2609.16697v1#page=4) 对 13 篇相邻综述的定位）：

| 维度 | **PCA Survey (2026.09, 本篇旗舰)**<br>`arXiv:2609.16697v1` (Yao et al.) | **WM Comprehensive (2026.05)**<br>`arXiv:2606.00133v1` (Zidan et al.) | **Embodied AI WM Survey (2025.10)**<br>`arXiv:2510.16732v3` (Li et al.) | **Understanding or Predicting? (2024.11)**<br>`arXiv:2411.14499v4` (Ding et al., ACM CSUR 2025) |
|---|---|---|---|---|
| **篇幅 / 文献覆盖** | 51 页 / 275 篇文献（179 篇核心谱系，更新至 2026.08–09） | **147 页** / 百科全书式覆盖通用架构、推理与应用 | 23 页 / 紧凑综述，聚焦具身功能、时间与空间表征 | 49 页 / 早期经典，侧重物理世界理解 vs 未来视频预测 |
| **主组织轴** | **决策中心能力阶梯**：Plausible → Controllable → Actionable + **3×4 锚定-改进矩阵** | 架构、方法论、推理范式与多领域应用（广度导向） | 三轴分类（Functionality / Temporality / Spatiality） | 世界理解（隐式表征）vs 未来预测（生成模拟）双视角 |
| **对“表征≠能力”的界定** | **极强**：明确给出 Eq. (1)–(3) 可证伪判据，直指“画得像不等于可控制或改善决策” | 中等：按模型范式平铺，较少区分外观指标与因果决策收益 | 较强：区分决策耦合与通用型世界模型，但缺闭环验证/自修视角 | 较弱：发表于视频生成热潮初期，尚未系统覆盖 WAM 与运行时恢复 |
| **2026 前沿覆盖** | **最全**：完整纳入 LeWorldModel、V-JEPA 2.1、DreamZero、GigaBrain-0.5M*、Fast-WAM、OmniVTA、FAWAM、CheckVLA、CycleVLA、RLVR-World、WorldSimProbe 等 | 截至 2026.05，偏通用多模态与广义推理，具身运行时纠偏与 WAM 细粒度覆盖不及 PCA | 截至 2025.10，未覆盖 2026 年爆发的实时 WAM、视触觉力矩验证与四闭环自演化 | 截至 2024.11/2025 初，缺少 2025–2026 的 4D 物理世界模型与 VLA-WM 融合浪潮 |
| **评测协议可操作性** | **极强**：Table 4 给出按三阶能力对齐的对照实验协议（如 Masked/Shuffled 动作对照、等预算 Regret） | 偏基准罗列 | 给出分类指标但缺反事实控制设计 | 偏视觉质量与早期仿真基准 |

**旗舰选型结论**：选择 `arXiv:2609.16697v1`（PCA Survey）作为 2026 年 World Models 旗舰综述，原因在于三点：① **时间与前沿最鲜活**（2026 年 9 月，直达 2026 年夏季的实时 WAM、力矩/触觉世界模型、运行时验证回溯与世界模型强化学习）；② **方法论最具穿透力**（跳出按 Transformer/Diffusion 或应用领域切块的传统套路，直接用 **Plausible → Controllable → Actionable** 回答“世界模型到底如何改善具身行为”）；③ **工程与科研双落地**（提供可直接复用的 3×4 锚定-改进矩阵与 Table 4 可证伪评测协议）。

### 1.3 完整目录与图解索引

- **第 2 节**：[一页核心结论（Executive Summary）](#2-一页核心结论executive-summary)
- **第 3 节**：[核心概念与统一数学形式化（§2–§3）](#3-核心概念与统一数学形式化23)
- **第 4 节**：[算法家族树形图与 Grounded World Model 完整分类体系（§3 & Fig. 1–2）](#4-算法家族树形图与-grounded-world-model-完整分类体系3--fig-12)
- **第 5 节**：[发展时间泳道图与四条范式演进史（2018–2026.09）](#5-发展时间泳道图与四条范式演进史2018202609)
- **第 6 节**：[三阶模型结构深度拆解（§4–§6 & Fig. 3–5）](#6-三阶模型结构深度拆解46--fig-35)
- **第 7 节**：[核心算法改善/优化演进脉络与 3×4 锚定-改进矩阵（§7 & Tables 2–3）](#7-核心算法改善优化演进脉络与-34-锚定-改进矩阵7--tables-23)
- **第 8 节**：[跨本体应用版图与可证伪评测协议（§8–§9 & Table 4）](#8-跨本体应用版图与可证伪评测协议89--table-4)
- **第 9 节**：[开放挑战、WM/VLA/WAM 汇流边界、工程落地选型指南与 FAQ/术语表](#9-开放挑战wmvlawam-汇流边界工程落地选型指南与-faq术语表)
- **第 10 节**：[原文图表全索引（Fig. 1–5 + Table 1–4）与核心参考文献](#10-原文图表全索引fig-15--table-14与核心参考文献)

**视觉图解总索引**：

| 类别 | 文件与预览 | 用途与交互能力 |
|---|---|---|
| **原创静态 SVG + 交互 HTML 01** | [`01-wm-family-tree.svg`](./wm-survey-diagrams/01-wm-family-tree.svg) / [**交互版 HTML**](./wm-survey-diagrams/01-wm-family-tree.html) | 3 级能力阶梯 × 12 子阶段 × 24 主题分组 × 179 核心工作全景家族树；交互版支持搜索、阶梯/锚定过滤与详情抽屉 |
| **原创静态 SVG + 交互 HTML 02** | [`02-wm-timeline-swimlane.svg`](./wm-survey-diagrams/02-wm-timeline-swimlane.svg) / [**交互版 HTML**](./wm-survey-diagrams/02-wm-timeline-swimlane.html) | 2018–2026.09 四范式时间泳道图；交互版支持 Play/Pause/Step/Reset 演进回放、泳道筛选与瓶颈-机制-影响深读 |
| **原创静态 SVG + 交互 HTML 03** | [`03-wm-arch-evolution.svg`](./wm-survey-diagrams/03-wm-arch-evolution.svg) / [**交互版 HTML**](./wm-survey-diagrams/03-wm-arch-evolution.html) | P→C→A 闭环架构 + 3×4 锚定-改进矩阵 + 6 条优化演进链；交互版支持步进播放、视图切换、锚定高亮与风险审查 |
| **原文精裁原图（5 张）** | [`fig01_pca_overview.png`](./figures/wm/fig01_pca_overview.png) · [`fig02_grounded_wm_taxonomy.png`](./figures/wm/fig02_grounded_wm_taxonomy.png) · [`fig03_plausible_world_model.png`](./figures/wm/fig03_plausible_world_model.png) · [`fig04_controllable_world_model.png`](./figures/wm/fig04_controllable_world_model.png) · [`fig05_actionable_world_models.png`](./figures/wm/fig05_actionable_world_models.png) | 严格裁剪自原论文 PDF 第 3、9、13、17、20 页，随对应章节原位精读 |

---

## 2. 一页核心结论（Executive Summary）

### 一句话主旨（论文事实，[Abstract & §1, PDF 第 1、3 页](https://arxiv.org/pdf/2609.16697v1#page=1)）

> **在具身智能中，世界模型的价值不在于把画面画得多逼真，而在于其预测是否保住了任务相关状态（Plausible）、是否准确反映动作干预的因果后果（Controllable），并最终在匹配的算力与数据预算下带来可测量的闭环行为收益（Actionable）。**

### 为什么“看起来像（Plausible）”不等于“可用来决策（Actionable）”？

论文开篇用了一个极其精准的具身直觉：人在伸手抓杯子前，会粗略预判杯子的重量与抓取阻力并在接触前塑形手势——这种预期几乎从不是高清视频（rarely pictorial），却直接指导动作（[Abstract, PDF 第 1 页](https://arxiv.org/pdf/2609.16697v1#page=1)）。反观当前大量视频生成式世界模型，存在三道核心断层：

1. **视觉逼真 ≠ 状态一致**：高 FVD/PSNR/LPIPS 分数无法阻止物体在遮挡后消失、墙体缓慢漂移或机械臂穿模（[§4, PDF 第 12–13 页](https://arxiv.org/pdf/2609.16697v1#page=12)）。
2. **输入动作条件 ≠ 因果可控**：由于演示数据存在强混杂（熟练演示者在特定场景总是做同一类动作），模型完全可以忽略输入动作条件、仅靠视频先验生成平滑合理的未来（[§5, PDF 第 16 页](https://arxiv.org/pdf/2609.16697v1#page=16)；[§10.2, PDF 第 33 页](https://arxiv.org/pdf/2609.16697v1#page=33)）。
3. **可控推演 ≠ 闭环收益**：哪怕模型响应动作正确，如果推理延迟超过控制周期、不确定性未校准导致策略钻空子（Model Exploitation），或在关键边界上颠倒了两个候选动作的排序，它对下游决策依然是无效甚至有害的（[§6, PDF 第 20 页](https://arxiv.org/pdf/2609.16697v1#page=20)；[§10.3, PDF 第 34 页](https://arxiv.org/pdf/2609.16697v1#page=34)）。

### 核心框架全景（三阶阶梯 + 三重锚定 + 四大闭环）

- **三阶累计能力阶梯（Capability Ladder，[§3.1, PDF 第 10–11 页](https://arxiv.org/pdf/2609.16697v1#page=10)）**：
  - **Plausible（合理/一致）**：保住正确的世界状态变量（时间、几何、物理、记忆一致性）。
  - **Controllable（可控/因果）**：预测不同干预（`do(a)` vs `do(a')`）如何准确改变受影响状态，同时保持无关区域稳定。
  - **Actionable（可行动/有效用）**：将预测接入规划、动作解码、仿真训练/评测或运行时验证恢复，在等预算下产生可测收益。
- **三重跨层锚定（Cross-Cutting Grounding，[§3.1, PDF 第 10 页](https://arxiv.org/pdf/2609.16697v1#page=10)）**：
  - **Geometry（几何）**：存在什么、在哪里（身份、位姿、深度、遮挡、多视角、3D/4D 占据）。
  - **Physics（物理）**：交互是否可行（运动、碰撞、接触、摩擦、力矩、顺应性、材质响应）。
  - **Action（动作）**：干预如何对应后果（动作身份、时机、幅度、组合、坐标系与本体动力学）。
- **四大闭环改进（Four Improvement Loops，[§3.2 & §7, PDF 第 12、25–28 页](https://arxiv.org/pdf/2609.16697v1#page=25)）**：**Data Loop**（合成与失败定向采样）、**Reward/Critic Loop**（进度与风险打分）、**Policy Loop**（想象训练与规划择优）、**Model-Self Loop**（基于观测误差与验证失败的预测器自修复）。

全文围绕 **6 个核心研究问题（RQ1–RQ6，[§3, PDF 第 10 页](https://arxiv.org/pdf/2609.16697v1#page=10)）** 展开：区分三阶能力的标准（RQ1）、三重锚定如何改变测试变量（RQ2）、预测目标/时域/记忆/不确定性/耦合与部署的影响（RQ3）、四大闭环何时产生持续增益（RQ4）、跨四类本体的迁移边界（RQ5），以及阻碍 P→C 与 C→A 跃迁的缺失环节（RQ6）。

---

## 3. 核心概念与统一数学形式化（§2–§3）

### 3.1 具身世界模型的统一概率与信念形式化（[§2.2, PDF 第 7 页](https://arxiv.org/pdf/2609.16697v1#page=7)）

在部分可观测的具身交互过程（POMDP 语境）中，智能体在时刻 $t$ 接收观测 $o_t$，执行动作 $a_t$，并可能获得任务反馈信号 $r_t$。记截至时刻 $t$ 的交互上下文（Interaction Context）为：

$$h_t = (o_{1:t},\ a_{1:t-1},\ r_{1:t-1},\ g)$$

其中 $g$ 为可选的语言指令、目标状态或任务规范。一个**动作条件世界模型（Action-Conditioned World Model）** 定义为对未来 $H$ 步建模状态 $z$ 与任务信号的条件预测分布：

$$p_\theta\left(z_{t+1:t+H},\ r_{t:t+H-1}\ \middle|\ h_t,\ a_{t:t+H-1}\right)$$

为在长时序下维持紧凑表示，交互历史可进一步经由编码器压缩为**信念状态（Belief State）**：

$$s_t = f_\phi(h_t)$$

随后直接从 $s_t$ 与候选动作序列前推未来状态与任务信号。原论文在此做出三项关键概念澄清：
1. **表征无关性（Representation-Agnostic）**：$z$ 可以是像素、视觉 Token、潜特征（如 V-JEPA / Dreamer）、对象槽（C-SWM / SlotFormer）、3D/4D 几何（占据/点云/3DGS）、物理力矩变量、符号谓词，或价值等价量（MuZero）。**将 $z$ 解码回观测空间 $o$ 是完全可选的**（[§2.2, PDF 第 7 页](https://arxiv.org/pdf/2609.16697v1#page=7)）。
2. **表征 ≠ 能力（[§2.3, PDF 第 8 页](https://arxiv.org/pdf/2609.16697v1#page=8)）**：世界模型可沿三个正交表征轴描述——**预测空间**（观测空间 / 潜空间 / 结构化空间）、**语义内容**（外观 / 几何 / 物理 / 任务价值）、**时序与动作接口**（单步/动作块/子目标/长轨；确定性/分布或集成不确定性；无动作/显式动作/潜动作/联合 WAM）。但这些架构选型**不自动决定能力层级**——一个像素视频模型可以胜任规划验证，而一个 3D 模型也可能因为不准或未被策略使用而停留在较低层级。
3. **功能边界划分（[§2.2, PDF 第 7–8 页](https://arxiv.org/pdf/2609.16697v1#page=7)）**：
   - **纯视频生成模型**仅在表征具身环境时序演化时属于观测空间世界模型候选，视觉逼真不证明可控或有效用；
   - **纯反应式 VLA（Vision-Language-Action）** 是策略模型而非世界模型，只有当显式或隐式的未来状态/转移/结果预测实质性参与了动作生成、策略学习、候选筛选或运行时验证时，才进入世界模型谱系；
   - **奖励/价值/评论家模型**仅在评估“预测转移、想象轨迹或模型不确定性”时纳入范围，仅对当前观测打分的模块不算世界模型。

### 3.2 三阶能力与四闭环的严格数学判据（[§3.1 & §7, PDF 第 10–11、25 页](https://arxiv.org/pdf/2609.16697v1#page=11)）

令 $g \in \{\text{geo}, \text{phys}, \text{act}\}$ 索引三重锚定维度，$d_g(\cdot, \cdot)$ 表示对应锚定状态上的物理或结构误差度量，$C_g(\cdot) \in \{0, 1\}$ 表示锚定约束满足指示器（如无穿模、支撑守恒、跨视角一致）。

#### （1）第一阶：Plausible 判据（Eq. 1，PDF 第 11 页）

$$\mathbb{E}\left[d_g\left(\hat{z}_{t+h},\ z_{t+h}\right)\right],\qquad \Pr\left[C_g\left(\hat{z}_{t+1:t+H}\right) = 1\right],\qquad h = 1, \dots, H \tag{1}$$

- **核心含义**：最小测试设置是在离线/开环留出集上，度量至少一项任务相关状态属性随推演时域 $h$ 的演化。论文特别强调：**必须报告误差随 $h$、场景分布偏移或不确定性变化的曲线，而非单一均值**，才能让长程漂移（Drift）无处遁形。

#### （2）第二阶：Controllable 判据（Eq. 2，PDF 第 11 页）

对于同一交互历史 $h_t$ 下施加的两条真实效果不同的指令干预序列 $a$ 与 $a'$，模型预测分布必须产生与真实环境一致的锚定差异：

$$p_\theta\left(z'_g \mid h_t,\ \mathrm{do}(a)\right) \neq p_\theta\left(z'_g \mid h_t,\ \mathrm{do}(a')\right) \tag{2}$$

- **核心含义**：此处引入 Pearl 因果干预算子 $\mathrm{do}(a)$ 而非普通条件概率 $| a$。因为观测日志中的动作存在混杂（Confounding）——模型可能只是从场景线索推断常见结果。因此**预测对比必须对照留出真实环境的分支转移**，并且未受干预影响的区域应保持一致（Unchanged-Region Consistency）。单纯改一下文本提示词或生成两个看起来不一样的采样视频不满足 Eq. (2)。

#### （3）第三阶：Actionable 判据（Eq. 3，PDF 第 11 页）

令 $D$ 为任意下游决策或学习组件（规划器、策略、评论家、评测器、运行时验证器或数据选择器），$U(\cdot)$ 为下游效用（任务回报、成功率、策略排序相关性、安全性、恢复率、真实样本效率或持续改进率）。世界模型 $p_\theta$ 是 Actionable 的，当且仅当在**匹配的控制器与计算预算**下同时满足：

$$D(h_t,\ p_\theta) \neq D(h_t,\ \emptyset) \quad \text{且} \quad \mathbb{E}\left[U\left(D(h_t,\ p_\theta)\right)\right] > \mathbb{E}\left[U\left(D(h_t,\ \emptyset)\right)\right] \tag{3}$$

- **核心含义**：包含两个必要条件——① **实质改变行为**（$D(h_t, p_\theta) \neq D(h_t, \emptyset)$）；② **严格提升可测效用**（高于无世界模型的匹配基线）。仅展示定性的想象推演视频不满足 Actionable。
- **阶梯累计性与未测声明原则**：虽然三阶在能力要求上是累计递进的（$P \subset C \subset A$），但论文指出一个方法完全可能在展示高层效用时留下底层能力未测（例如下游成功率提升了，却未测几何一致或反事实动作响应）；此时**必须显式报告未测维度，而不能从下游成功反推底层已经过关**（[§3.1 灰色框, PDF 第 11 页](https://arxiv.org/pdf/2609.16697v1#page=11)）。

#### （4）多轮闭环改进动力学（Eq. 4，[§7, PDF 第 25 页](https://arxiv.org/pdf/2609.16697v1#page=25)）

记第 $k$ 轮迭代的世界模型为 $M_{\theta_k}$、策略为 $\pi_{\phi_k}$、奖励/价值/评论家为 $C_{\psi_k}$、交互经验池为 $\mathcal{D}_k$，则耦合的闭环持续改进可写作：

$$\mathcal{D}_{k+1} = \mathcal{D}_k \cup \mathcal{C}\left(M_{\theta_k},\ C_{\psi_k},\ \pi_{\phi_k}\right), \qquad (\theta, \psi, \phi)_{k+1} = \mathcal{U}\left(\mathcal{D}_{k+1};\ \theta_k, \psi_k, \phi_k\right) \tag{4}$$

其中 $\mathcal{C}$ 负责采集、合成或过滤经验，$\mathcal{U}$ 更新三者中的任意子集。下标 $k$ 将“单次 Actionable 增益”与“跨轮次持续演进（同时防范自强化误差放大）”清晰区分开来。

---

## 4. 算法家族树形图与 Grounded World Model 完整分类体系（§3 & Fig. 1–2）

### 4.1 论文全景框架（原论文 Fig. 1）

![From Plausible to Controllable to Actionable 总览框架](./figures/wm/fig01_pca_overview.png)
*原图来源：Yao et al., arXiv:2609.16697v1, Fig. 1, [PDF 第 3 页](https://arxiv.org/pdf/2609.16697v1#page=3)。以机械臂推块操控为例，直观串联了 Observe → Plausible → Controllable（同起点左推/右推分支对比）→ Actionable（Path A 碰撞 / Path B 不稳 / Path C 成功择优）→ 四大闭环改进，以及底层跨层的 Geometry / Physics / Action 三重锚定。*

### 4.2 算法家族树形图（静态 SVG + 交互版）

![Grounded World Models 算法家族树](./wm-survey-diagrams/01-wm-family-tree.svg)

> **交互探索**：打开 [**01-wm-family-tree.html（离线交互式算法家族树）**](./wm-survey-diagrams/01-wm-family-tree.html)，支持按关键词/模型名/引用号检索全部 179 篇核心工作，按能力阶梯（P/C/A）与锚定维度（G/P/A）联动过滤，并点击任意节点查看数学判据与跃迁瓶颈。

### 4.3 原论文统一分类谱系（原论文 Fig. 2）

![Grounded World Models 统一分类树](./figures/wm/fig02_grounded_wm_taxonomy.png)
*原图来源：Yao et al., arXiv:2609.16697v1, Fig. 2, [PDF 第 9 页](https://arxiv.org/pdf/2609.16697v1#page=9)。每篇文献在图中按其主要叙事角色仅出现一次（收录定位不代表所有底层能力均已完成测试）。*

### 4.4 三阶 × 12 子阶段 × 24 主题分组全景矩阵（论文事实，核对自 Fig. 2 & §4–§7）

原论文主谱系（Fig. 2）由 **3 级能力阶梯** 展开为 **12 个技术子阶段（§4.1–§6.4）**、**24 个主题叶分组**（总计 **179 篇**主谱系工作；若再并入 §7 四大改进闭环与 §2 早期 MBRL 奠基文献，全文总计 275 篇文献）：

| 能力阶梯 | 子阶段 | 主题分组（篇数） | 核心代表作（括号内为原文引用号） | 主导锚定 |
|---|---|---|---|---|
| **Plausible**<br>状态一致性<br>（§4 · 42 篇） | **§4.1** 紧凑潜变量与对象状态 | Object slots (3) | C-SWM [110], SlotFormer [217], Hindsight for Foresight [161] | G / P |
| | | Joint embeddings (4) | I-JEPA [5], V-JEPA [13], V-JEPA 2.1 [160], LeWorldModel [150] | G / P |
| | **§4.2** 度量场景状态 | Occupancy & BEV (7) | OccWorld [262], MUVO [16], DriveWorld [159], BEVWorld [256], DynamicCity [15], OccSora [197], Occupancy WM for Robots [257] | **G** |
| | | Points & rendering (8) | ViDAR [227], RenderWorld [222], GaussianWorld [275], Geometry Forcing [210], Geometry-aware 4D Video [141], Aether [274], TesserAct [260], PointWorld [88] | **G** |
| | **§4.3** 物理动力学 | Benchmarks (4) | IntPhys [174], PHYRE [10], CLEVRER [237], Physion [14] | **P** |
| | | Structured predictors (10) | PhyDNet [61], OP3 [193], DrivePhysica [228], FOLIAGE [138], ParticleFormer [86], RoboScape [178], PhysWorld [151], WoW [37], ABot-PhysWorld [29], Cosmos WFM [2] | **P** / G |
| | **§4.4** 持久记忆 | Persistent Memory (6) | Persistent Embodied WM [270], Long-term Spatial Memory [216], InfinityDrive [64], Long-Context State-Space Video WM [168], LongDWM [202], WorldDreamer [204] | G / P |
| **Controllable**<br>干预保真度<br>（§5 · 50 篇） | **§5.1** 显式动作条件 | Manipulation & nav (5) | SAVP [114], FitVid [8], PACT [17], IRASim [272], Navigation World Models [11] | **A** |
| | | Driving (5) | GAIA-1 [80], DriveDreamer [203], Vista [55], Copilot4D [253], ACT-Bench [4] | **A** / G |
| | **§5.2** 开放与潜在控制 | Latent actions (4) | Genie [18], LAPA [233], AdaWorld [56], LDA-1B [146] | **A** |
| | | Open worlds & language (8) | UniSim [224], MineWorld [62], Yume [152], Pandora [218], RoboDreamer [269], ManipDreamer [127], Object-Centric WM [96], Goal-VLA [26] | **A** |
| | **§5.3** 结构锚定控制 | Geometry & trajectory (7) | MagicDrive [54], DOME [59], Mask2IV [117], RoboMaster [53], 3DFlowAction [265], GAF [21], 3D-VLA [259] | **G** / A |
| | | Contact & force (5) | DreMa [12], DexSim2Real² [101], PIN-WM [123], Physically Embodied Gaussian Splatting [1], OmniVTA [263] | **P** / A |
| | **§5.4** 交互推演与联合 WAM | Interactive rollout (7) | Ctrl-World [67], iVideoGPT [213], Vid2World [84], DreamDojo [57], Mem-World [264], EnerVerse [85], EnerVerse-AC [102] | **A** / G |
| | | Shared backbones (9) | GR-1 [211], GR-2 [23], VPP [82], PAD [65], UVA [122], UWM [271], WorldVLA [20], DyWA [145], EVA [200] | **A** / P |
| **Actionable**<br>决策效用<br>（§6 · 87 篇） | **§6.1** 规划与价值优选 | Search & MPC (9) | VLP [44], Large Video Planner [24], Safe MPC [112], Drive-WM [206], WorldPlanner [108], STORM [133], GHIL-Glue [75], Inference-Time Enhancement [169], Reimagination [28] | **A** / G |
| | | Value & structured plans (8) | VIPER [46], DINO-WM [267], Pixels to Predicates [7], Exopredicator [131], StructVLA [105], World Action Planner [255], World-Value-Action [121], EvolvingAgent [49] | **A** / P |
| | **§6.2** 想象解码动作 | Action from imagination (7) | ContextWM [212], Dreamitate [129], NovaFlow [119], TC-IDM [156], Video Generators are Robot Policies [130], Grounding Video Models [143], VidMan [209] | **A** / G |
| | | Predictive policies (15) | FLARE [261], JEPA-VLA [157], FRAPPE [258], UP-VLA [252], X-MOBILITY [136], DiT4DiT [149], DreamZero [234], WSA1 [100], DriveWorld-VLA [97], LaWAM [27], ForeWAM [83], AHEAD [187], AHA-WAM [19], Fast-WAM [243], $\tau_0$-WM [268] | **A** / P |
| | **§6.3** 学习型仿真器 | Policy training (15) | SafeDreamer [87], Think2Drive [120], VLM-SAFE [172], DriveArena [226], Robotic WM [115], LUMOS [162], SENSEI [176], EmbodieDreamer [195], ReDRAW [113], World-Env [219], WMPO [273], VLA-RFT [118], DiWA [22], Prophesying [251], VLAW [66] | **A** / P |
| | | Policy evaluation (11) | SIMPLER [125], WorldEval [126], WorldGym [173], RoboWorld [95], Genie Envisioner [132], Veo world simulator [188], WorldSimBench [170], EWMBench [244], WorldArena [179], RoboWM-Bench [98], MiraBench [225] | **A** / G / P |
| | **§6.4** 运行时验证与恢复 | Diagnosis (4) | RoboFAC [236], ViFailback [245], PhysicalAgent [144], ST-WAM [198] | **P** / A |
| | | Runtime verification (7) | CheckVLA [140], Foresight [249], FoMo-FD [91], Bimanual Failure Detection [208], WM Failure Classification [77], ActFovea [242], FAWAM [76] | **P** / A |
| | | Correction & recovery (11) | When to Trust Imagination [199], TempoWAM [232], VLA-Corrector [167], AdaReP [36], Feedback WM [3], FutureRTC [99], WAMs in Real Time [191], PLanAR [63], See, Plan, Rewind [40], CycleVLA [148], B2FF [183] | **A** / G / P |
| **外延闭环**<br>（§7 · 另计） | **§7.1–§7.4** 四大改进环 | 闭环自进化代表作 | **Data**：DreamGen [93], GigaWorld-0 [190], V-JEPA 2 [6], Dream2Fix [116], WorldSimProbe [39]；**Reward**：GE-Sim 2.0 [171], RISE [223], Self-Correcting VLA [135], WCM [48]；**Policy**：Cosmos Policy [109], WoVR [104], World4RL [103], GigaBrain-0.5M* [189], WorldSample [221], World-in-World [250]；**Model-Self**：RLVR-World [214], World Action Verifier [139], World-VLA-Loop [137] | 全栈闭环 |

---

## 5. 发展时间泳道图与四条范式演进史（2018–2026.09）

![具身世界模型四范式时间泳道图](./wm-survey-diagrams/02-wm-timeline-swimlane.svg)

> **交互探索**：打开 [**02-wm-timeline-swimlane.html（离线交互时间泳道图）**](./wm-survey-diagrams/02-wm-timeline-swimlane.html)，支持 **Play / Pause / Step / Reset** 时间轴演进播放（快捷键 `Space`、`←/→`、`R`）、4 条范式泳道独立筛选，以及每个里程碑的“瓶颈→机制→影响”卡片详情。

结合原论文 [§2.1 (PDF 第 6–7 页)](https://arxiv.org/pdf/2609.16697v1#page=6)、§4–§7 文献脉络与行业坐标 `[跨综述/背景补充]`，2018 至 2026 年 9 月的具身世界模型可清晰归为四条既并行又在 2025–2026 强烈汇流的范式泳道：

### 泳道 1：Latent MBRL 与价值等价动力学（低延迟控制与想象 RL）
- **2018–2020 奠基（论文 §2.1）**：**World Models [68]** 提出“感知（VAE）–记忆（RNN）–控制器”架构；**PETS [38]** 引入概率集成与轨迹采样；**PlaNet [70]** 与 **Dreamer [69]** 将规划和策略优化移入紧凑潜空间（RSSM）；**Predictron [185]**、**VPN [163]** 与 **MuZero [177]** 则更进一步，彻底抛弃观测重建，只学习支撑树搜索的价值等价动力学。同期 **MBPO [94]**、**MOPO [240]**、**COMBO [241]** 用截断推演与保守惩罚遏制模型利用。
- **2021–2024 通用化与物理落地（论文 §2.1, §8.4）**：**DreamerV2 [71]** / **DreamerV3 [72]** 通过离散潜变量与鲁棒缩放以一套超参通解 150+ 任务；**DayDreamer [215]** 把潜想象带到真实四足与机械臂；**TD-MPC [74]** / **TD-MPC2 [73]** 统一潜动力学与局部轨迹优化；**SafeDreamer [87]** 与 **Think2Drive [120]** 将安全约束与驾控闭环接入潜世界。
- **2025–2026 与 VLA 后训合流（论文 §6.3, §7.3）**：**LUMOS [162]** 实现潜空间语言技能零样本迁真机；**ReDRAW [113]** 用潜残差校准仿真-真机动力学差；**WoVR [104]**、**WMPO [273]**、**WorldSample [221]** 与 **WCM [48]** 将潜空间想象 RL 与门控采样全面接入 VLA 策略后训练。

### 泳道 2：生成式视频仿真器与开放世界预测（泛化、评测与数据引擎）
- **2017–2023 像素前瞻到视频控制（论文 §2.1, §5.1）**：**Deep Visual Foresight [51]** / **Visual Foresight [45]** 首创像素动作条件 MPC；**SAVP [114]** 以随机隐变量+对抗训练消除模糊；**FitVid [8]** 暴露像素预测在真实世界的过拟合困境；**UniPi [43]** 与 **GAIA-1 [80]** 打通“文本/多模态→视频生成→逆动力学控制”的通用范式。
- **2024 开放交互与视频基础模型爆发（论文 §5.2 + `[背景补充]`）**：**UniSim [224]** 编排多源异构数据打造统一交互仿真器；**Genie [18]** 从无标注互联网视频自动发现潜在动作；**Vista [55]**、**DriveDreamer [203]** 提升驾控多级可控性；行业侧 **Sora\*** `[背景补充]` 引爆扩散视频作为“物理世界模拟器”的讨论，同时也让社区猛醒“视觉逼真 ≠ 物理/因果可控”。
- **2025–2026 物理 AI 底座、数据工厂与闭环评测（论文 §4.3, §6.3, §7.1 + `[背景补充]`）**：NVIDIA **Cosmos [2]** 提供开源物理 AI 基础模型与后训配方；行业侧 **Genie 2/3\*** `[背景补充]` 将 3D 实时交互世界推向长程一致；学术界则用 **DreamGen [93]** / **GigaWorld-0 [190]** 把视频模型变为机器人数据引擎，并以 **Ctrl-World [67]**、**DreamDojo [57]**、**WorldEval [126]**、**WorldGym [173]**、**GE-Sim 2.0 [171]**、**WorldArena [179]** 和 **WorldSimProbe [39]** 确立可证伪的策略评测与忠实度诊断体系。

### 泳道 3：3D/4D 度量场景、物理动力学与持久记忆（几何保真与接触可执行）
- **2018–2023 直觉物理与结构化实体（论文 §4.1, §4.3 + `[背景补充]`）**：**IntPhys [174]**、**PHYRE [10]**、**CLEVRER [237]**、**Physion [14]** 将物理合理性剥离出画面质量；**PhyDNet [61]** 解耦 PDE 物理分支；**C-SWM [110]**、**OP3 [193]**、**SlotFormer [217]** 探索无监督对象动力学；计算机图形学侧 **3DGS\*** `[背景补充]` 奠定实时可微 3D 渲染底座。
- **2024–2025 4D 度量世界、可微物理与空间记忆（论文 §4.2–4.4, §5.3 + `[背景补充]`）**：**OccWorld [262]**、**ViDAR [227]**、**GaussianWorld [275]**、**Aether [274]**、**TesserAct [260]** 把预测目标推入米制 3D/4D 坐标系；**Physically Embodied 3DGS [1]** 与 **PIN-WM [123]** 将 3DGS 与粒子/可微物理结合实现在线纠偏与质量摩擦辨识；物理引擎生态 **Genesis\*** / **Newton\*** `[背景补充]` 加速高吞吐可微仿真数据生产；**Persistent Embodied WM [270]**、**Long-term Spatial Memory [216]** 与 **SSM Video WM [168]** 正面攻克长时遮挡重访记忆。
- **2026 视触觉与力矩闭环（论文 §4.2–4.3, §5.3, §6.4）**：**Geometry Forcing [210]** 与 **PointWorld [88]** 强化 3D 点流/特征几何一致性；**OmniVTA [263]** 与 **FAWAM [76]** 将主动触觉与末端六维力矩纳入世界预测，把纯视觉盲区的接触失败转化为可检残差。

### 泳道 4：JEPA、联合 WAM 与运行时验证恢复（四大泳道的 2025–2026 汇流点）
- **2023–2024 嵌入预测与联合去噪萌芽（论文 §4.1, §5.4）**：**I-JEPA [5]** / **V-JEPA [13]** 确立“特征空间预测、拒绝像素浪费”范式；**GR-1 [211]** / **GR-2 [23]** 与 **PAD [65]** 在单一主干内联合预测未来图像与机器人动作。
- **2025 无解码规划与统一世界-动作模型（论文 §5.4, §6.1–6.2, §7.1, §7.4）**：**V-JEPA 2 (-AC) [6]** 与 **DINO-WM [267]** 在潜特征空间实现零样本目标规划；**UVA [122]**、**UWM [271]**、**WorldVLA [20]**、**FLARE [261]** 实现推理期无需解码视频即可出动作；**RLVR-World [214]** 用结果可验证强化学习直接反向优化世界模型本身。
- **2026.01–09 实时化、验证纠偏与自演化爆发（论文 §4.1, §6.2, §6.4, §7.3–7.4）**：**V-JEPA 2.1 [160]** 迈向稠密特征；**LeWorldModel [150]** 用潜分布正则去除 EMA 实现端到端防坍缩；**DreamZero [234]**、**GigaBrain-0.5M\* [189]** 规模化零样本 WAM 与 WM-RL；**LaWAM [27]**、**ForeWAM [83]**、**AHA-WAM [19]**、**Fast-WAM [243]** 攻克推理延迟；**CheckVLA [140]**、**VLA-Corrector [167]**、**FutureRTC [99]**、**CycleVLA [148]**、**B2FF [183]** 与 **World Action Verifier [139]** 正式把世界模型推进“执行期实时纠偏与故障回溯”的完全体阶段。

---

## 6. 三阶模型结构深度拆解（§4–§6 & Fig. 3–5）

### 6.1 第一阶：Plausible World Models（状态一致性，[§4, PDF 第 12–16 页](https://arxiv.org/pdf/2609.16697v1#page=12)）

![Plausible World Model 四阶段演进](./figures/wm/fig03_plausible_world_model.png)
*原图来源：Yao et al., arXiv:2609.16697v1, Fig. 3, [PDF 第 13 页](https://arxiv.org/pdf/2609.16697v1#page=13)。按“预测状态增加了什么可测属性”逻辑递增组织（非严格按年份排序）。*

1. **§4.1 Compact Latent & Object-Centric State（紧凑潜变量与对象状态，PDF 第 13–14 页）**
   - **核心突破**：将预测目标从高维像素移至实体槽位或联合嵌入空间，规避逐像素重建的算力浪费与纹理噪声。
   - **两条路线**：① **对象中心路线**：C-SWM [110] 将状态组织为带图网络关系的实体集合并以对比损失训练；SlotFormer [217] 在对象槽上做自回归 Transformer 推演；Hindsight for Foresight [161] 从物理交互中无监督学习结构动力学。② **联合嵌入（JEPA）路线**：I-JEPA [5] → V-JEPA [13] → V-JEPA 2.1 [160]（稠密视频特征）→ **LeWorldModel [150]**（仅用下一嵌入预测损失 + 潜分布正则项，替代早期 EMA 教师网络与辅助监督，从原始像素端到端稳定防坍缩）。
   - **遗留局限**：槽位编号或抽象向量不是物理空间坐标，无法直接区分“墙漂移了 10 厘米”还是“物体丢失”。

2. **§4.2 Metric Scene State（度量场景状态：占据、点云与渲染，PDF 第 14–15 页）**
   - **核心突破**：将未来写入统一的物理度量坐标系，让误差能以米、体素占据率或 3D 点位移直接度量，并把多视角一致变为显式训练约束。
   - **关键设计**：① **占据与 BEV**：OccWorld [262] 将 3D 语义占据从辅助感知输出升格为世界状态本身；MUVO [16] 融合相机与 LiDAR；DriveWorld [159] 做 4D 记忆状态空间预训练；DynamicCity [15] 与 OccSora [197] 用紧凑平面和 4D Token 扩散拓展长程占据生成。② **点云、3DGS 与几何强制**：ViDAR [227] 预测未来点云；GaussianWorld [275] 将 4D 占据预测分解为静态自车运动对齐 + 动态物体局部运动 + 新观测补全；**Geometry Forcing [210]** 将视频扩散中间特征对齐几何基础模型；**Aether [274]** 联合优化 4D 动态重建、视频预测与目标规划；**TesserAct [260]** 联合预测 RGB+深度+法向；**PointWorld [88]** 将状态与动作统一表述为 3D 点流。
   - **遗留局限**：状态存储与计算随空间范围与推演步长急剧增长；且邻近视角一致不代表镜头离开后再返回仍能保住场景。

3. **§4.3 Physics-Grounded Dynamics（物理锚定动力学与交互保真，PDF 第 15 页）**
   - **核心突破**：几何度量一致仍可能出现物体穿桌而过，因此必须对支撑、碰撞、接触、摩擦与材质响应施加约束，并将交互保真度与画面清晰度解耦评测（IntPhys [174]、PHYRE [10]、CLEVRER [237]、Physion [14]）。
   - **演进路径**：早期把物理偏置写入预测方程（PhyDNet [61] 解耦 PDE 物理循环单元与未知残差分支；OP3 [193] 对实体施加对称局部共享动力学）；后期转向把物理约束写入生成与大规模具身预训练——DrivePhysica [228] 约束绝对/相对运动与遮挡；ParticleFormer [86] 建模多物体多材质点云动力学；RoboScape [178] 联合时间深度等物理任务；PhysWorld [151] 从生成视频重建物理世界模型弥合可执行差距；**WoW [37]** 与 **ABot-PhysWorld [29]** 指出仅靠被动观看视频不足以获得物理理解，必须在大规模机器人交互数据上做物理对齐；**Cosmos [2]** 提供物理 AI 通用基础模型与定制后训配方。
   - **遗留局限**：短片段内成立的物理合理性在长推演下迅速衰减。

4. **§4.4 Persistent Memory & Long-Horizon Stability（持久记忆与长时序稳定，PDF 第 15–16 页）**
   - **核心突破**：区别“能生成更长视频”与“长视频末尾同一物体仍在原处”。
   - **两大机理**：① **外置记忆存储与检索**：Persistent Embodied WM [270] 维护已生成内容显式记忆；Long-term Spatial Memory [216] 借助持久空间记忆库并在重访数据集上专项评测；InfinityDrive [64] 结合记忆注入、保留与自适应记忆曲线损失实现分钟级驾控视频。② **有界开销长上下文架构**：Long-Context State-Space Video WM [168] 用块级状态空间扫描（SSM）突破长注意力二次复杂度；LongDWM [202] 用跨粒度蒸馏弥合短训长推差距。

---

### 6.2 第二阶：Controllable World Models（干预保真度，[§5, PDF 第 16–20 页](https://arxiv.org/pdf/2609.16697v1#page=16)）

![Controllable World Model 四阶段演进](./figures/wm/fig04_controllable_world_model.png)
*原图来源：Yao et al., arXiv:2609.16697v1, Fig. 4, [PDF 第 17 页](https://arxiv.org/pdf/2609.16697v1#page=17)。按“由什么变量指定干预”递进：显式动作 → 开放/潜在/语言干预 → 几何/物理可测控制 → 策略驱动交互推演与联合 WAM。*

1. **§5.1 Action-Conditioned Prediction（显式动作条件预测，PDF 第 16–17 页）**
   - **核心机理**：以单一机器人或自车的固定低维控制指令作为显式条件变量。操作/导航侧从 SAVP [114]、FitVid [8]、PACT [17]（状态-动作自回归 Token）发展到 **IRASim [272]**（在每个 Transformer 块中做帧级轨迹条件注入）与 **Navigation World Models [11]**；自动驾驶侧由 GAIA-1 [80]、DriveDreamer [203]（两阶段：先学交通约束再做未来预测）、**Vista [55]**（高层指令→目标点→轨迹→转向/速度分级控制）、Copilot4D [253]（VQ-VAE + 离散扩散）演化至 **ACT-Bench [4]**（首次将动作遵循度从画面真实感中独立评测）。
   - **遗留局限**：控制空间锁死在单一本体的已标注电机日志上，难以规模化跨机复用。

2. **§5.2 Open, Latent, and Language-Specified Interventions（开放、潜在与语言干预，PDF 第 17–18 页）**
   - **核心机理**：摆脱对稠密电机标签的依赖，形成两条互补路径：
     - **潜在动作路径**：**Genie [18]**、**LAPA [233]**、**AdaWorld [56]**、**LDA-1B [146]** 从无动作标注的互联网或异构具身视频中自动量化帧间潜在动作，再以极少量目标机标注数据对齐真实控制。
     - **开放环境与语言/目标路径**：UniSim [224] 编排多轴异构数据集；MineWorld [62] 交错并行解码图像与动作 Token 实现实时交互；Yume [152] 量化相机运动支持键盘漫游；Pandora [218] 拼接 LLM 与视频模型接受自由文本动作；RoboDreamer [269] / ManipDreamer [127] 将操作指令解析为可组合基元或动作树；Goal-VLA [26] 由图像生成 VLM 产出目标状态进而反推物体位姿。
   - **遗留局限**：潜在动作或自然语言属于模型内部/模糊单位，无法直接与物理传感器的实测变化做同单位定量比对。

3. **§5.3 Structure-Grounded Control（结构锚定控制：几何、轨迹与接触，PDF 第 18–19 页）**
   - **核心机理**：把干预信号表达为外部传感器或标注可直接测量的物理量（相机位姿、占据格、3D 物体流、关节构型、接触力），无需人工主观打分。
   - **两大分支**：① **几何与轨迹控制**：MagicDrive [54]（跨视角注意力 + 路网/3D 框/相机位姿）、DOME [59]（原生 3D 占据轨迹重采样）、Mask2IV [117] / RoboMaster [53]（先预测交互轨迹再条件生成）、**3DFlowAction [265]**（以本体无关的物体未来 3D 流作为跨人-机共享指令）、GAF [21]（带可学习运动属性的 4D 高斯动作场）、3D-VLA [259]。② **接触与力学控制**：DreMa [12]（3DGS+物理仿真器数字孪生）、DexSim2Real² [101]（主动交互构建未知铰接体显式模型）、**PIN-WM [123]**（可微物理 + 3DGS 观测损失辨识刚体动力学）、**Physically Embodied 3DGS [1]**（粒子物理绑定高斯，用视觉误差实时修正粒子位置）、**OmniVTA [263]**（把触觉作为主动接触建模通道而非被动观测）。
   - **遗留局限**：获取精确物理单位需要高昂的 3D 标注、重建或力/触觉传感成本。

4. **§5.4 Interactive Rollout and Joint World–Action Models（交互推演与联合 WAM，PDF 第 19 页）**
   - **核心机理**：干预来源从“离线日志”升级为“模型内部持续反应的闭环策略”，并进一步将未来预测与动作生成耦合进同一模型。
   - **交互推演路线**：**Ctrl-World [67]** 融合多视角联合预测、帧级动作控制与长程记忆支持通用策略闭环推演；iVideoGPT [213] 压缩 Token 交错编排观测-动作-奖励；Vid2World [84] 将预训练视频扩散因果化；DreamDojo [57] 从海量人类视频学习连续潜动作再后训至目标本体；Mem-World [264] 针对腕部相机高速运动与末端遮挡引入历史帧检索规则；EnerVerse [85] / EnerVerse-AC [102] 构建多视角分块自回归 4D 未来生成与策略评测器。
   - **共享主干耦合路线**：GR-1 [211] / GR-2 [23] 视频预训练后端到端联合输出图像与动作；VPP [82] 在视频扩散未来表征上学习隐式逆动力学；PAD [65] 将未来图像与动作放入单一去噪过程；**UVA [122]** 通过联合潜空间解耦视频与动作解码器，使推理无需渲染视频；**UWM [271]** 给视觉和动作分配独立扩散时间步，单 Transformer 兼任策略/前向/逆向/视频生成器；WorldVLA [20] 自回归交错动作与图像 Token 并遮蔽历史动作防块内误差传播；DyWA [145] 结合历史轨迹适应动态变化；**EVA [200]** 用逆动力学奖励后训视频世界模型对齐可执行动作。

---

### 6.3 第三阶：Actionable World Models（决策效用，[§6, PDF 第 20–25 页](https://arxiv.org/pdf/2609.16697v1#page=20)）

![Actionable World Model 四大决策落点](./figures/wm/fig05_actionable_world_models.png)
*原图来源：Yao et al., arXiv:2609.16697v1, Fig. 5, [PDF 第 20 页](https://arxiv.org/pdf/2609.16697v1#page=20)。四个象限代表预测嵌入决策流程的四种不同位置（顺时针为阅读顺序而非强制串行管线），每种放置方式对延迟与评判独立性提出截然不同的约束。*

1. **§6.1 Plan and Select（规划、搜索与价值优选，PDF 第 21 页）**
   - **定位**：世界模型位于策略**外部**，对外部提议器（Proposer）给出的多个候选行为推演后果并打分排序。
   - **代表系统**：VLP [44] / Large Video Planner [24] 用 VLM 充当策略/价值函数、文生视频充当动力学执行树搜索；Safe MPC [112] 基于置信区间保安全；Drive-WM [206] 多视角对比驾控机动；WorldPlanner [108]（MCTS+MPC）与 STORM [133] 结合扩散采样与前瞻搜索；Reimagination [28] 在测试时对观测做去干扰编辑；为降低像素搜索成本，**DINO-WM [267]** 在冻结 DINOv2 Patch 特征上直接测试时优化，VIPER [46] 用专家视频似然充当奖励，Pixels to Predicates [7] / Exopredicator [131] / StructVLA [105] 粗化至符号谓词或运动学结构，**World-Value-Action [121]** 直接在潜未来轨迹上学习价值以跳过解码。
   - **成本瓶颈**：每个候选均消耗一次推演，提议数与调用预算严格受限于控制周期。

2. **§6.2 Imagine and Decode Actions（想象中解码动作与预测驱动策略，PDF 第 21–22 页）**
   - **定位**：将预测移入策略**内部**，由预测目标或想象未来直接驱动动作输出。
   - **三代演进**：
     1. *无监督动力学预训练*：ContextWM [212] 从野外视频剥离外观干扰提升下游 MBRL 样本效率。
     2. *显式未来→逆动力学解码*：Dreamitate [129]、NovaFlow [119]（可操作 3D 流）、TC-IDM [156]、Video Generators are Robot Policies [130]、Grounding Video Models [143] 直接从合成视频恢复零样本动作。
     3. *隐式特征预测与极速 WAM（2025–2026 核心热点）*：**FLARE [261]** 仅在标准 VLA 中增补少量 Token 对齐未来潜嵌入；JEPA-VLA [157] / FRAPPE [258] / UP-VLA [252] 将预测内化为表征约束；**DreamZero [234]** / DiT4DiT [149] / WSA1 [100]（3D 中心）/ DriveWorld-VLA [97] 联合建模世界与动作；面对渲染耗时瓶颈，**LaWAM [27]**（紧凑潜子目标）、**ForeWAM [83]**（不解码视频的预测上下文）、**AHEAD [187]**（基于光流速度/加速度预测移动物体未来 Patch）、**AHA-WAM [19]**（解耦世界预测与动作执行节奏）、**Fast-WAM [243]**（追问测试时是否真的需要显式想象，还是收益主要来自训练期的视频建模）以及 **$\tau_0$-WM [268]** 全面重构了延迟-精度边界。

3. **§6.3 Train and Evaluate（学习型仿真器用于策略训练与评测，PDF 第 22–23 页）**
   - **定位**：世界模型本身化身交互环境，承接策略训练与离线评测。
   - **策略训练**：SafeDreamer [87]、Think2Drive [120]、VLM-SAFE [172]、DriveArena [226]（交通流+生成式世界闭环平台）、Robotic WM [115]、LUMOS [162]、SENSEI [176]、EmbodieDreamer [195]、ReDRAW [113]，以及面向 VLA/扩散策略的 **World-Env [219]**、**WMPO [273]**、**VLA-RFT [118]**、DiWA [22]、Prophesying [251] 与交替共进化的 **VLAW [66]**。
   - **策略评测**：以 **SIMPLER [125]** 的“与真机排序一致”为黄金准则，**WorldEval [126]**、**WorldGym [173]**（真机初始帧 + 蒙特卡洛推演 + VLM 打分）、**RoboWorld [95]**（锚定上下文 + 进度感知加速）、Genie Envisioner [132] 与 **Gemini Robotics Veo 仿真器 [188]** 替代手工物理引擎；而 WorldSimBench [170]、EWMBench [244]、**WorldArena [179]**、RoboWM-Bench [98]、**MiraBench [225]**（物理遵循 + 动作忠实 + 失败校准）专门审计仿真器本身的可靠性。
   - **核心悖论**：**用于训练策略的世界模型不能独自认证该策略**，因为策略恰恰优化并利用了该仿真器的相同系统误差。

4. **§6.4 Verify, Correct, and Recover（运行时验证、纠正与恢复，PDF 第 23–25 页）**
   - **定位**：预测在执行期间实时并行运转，把“想象与真实观测之间的残差”本身变成实时控制信号，按能力强度分为四级：
     - **① 失败诊断（Diagnosis）**：RoboFAC [236]（故障分类与 QA 数据集）、ViFailback [245]（视觉符号纠偏指导）、PhysicalAgent [144]、ST-WAM [198]（区分策略故障与视觉偏移下的预测器幻觉）。
     - **② 运行时验证（Runtime Verification）**：**CheckVLA [140]** 用独立冻结的动作条件世界模型核验已提交动作块；Foresight [249] 仅凭终局成败标签监控长程潜表征；FoMo-FD [91] 用流匹配监控手术机器人；[208] 与 [77] 采用**共形统计阈值（Conformal Thresholds）** 区分成功、已知失败与 OOD；**ActFovea [242]** 聚焦动作相关的接触注视区降噪；**FAWAM [76]** 预测未来末端六维力矩（Wrench），让像素看不见的接触错误化为力残差。
     - **③ 在线纠正与延迟补偿（Correction）**：**When to Trust Imagination [199]** 与 **TempoWAM [232]** 自适应决定动作块何时继续信任、何时截断重规划；VLA-Corrector [167] 截断过期动作并生成修正后缀；AdaReP [36] 动态调整缓存计划复用容差；Feedback World Model [3] 用真实观测先修正世界模型状态再指导策略；**FutureRTC [99]** 与 **WAMs in Real Time [191]** 预测动作块真正落地时刻的环境状态，以异步重叠抵消推理延迟。
     - **④ 状态回溯与恢复（Recovery）**：当当前计划的任何后缀都无法到达目标时，PLanAR [63] 用带前置/后置条件的符号动作模式重推理；**See, Plan, Rewind [40]** 倒带至可恢复空间里程碑；**CycleVLA [148]** 在子任务边界预判失败并主动回溯；**B2FF [183]** 预先从干净初始态计算“熟悉未来里程碑库”，故障时把系统导回策略熟悉的分布内状态。
   - **核心难题**：误报（False Alarms）本身代价高昂，如何在控制周期内兼顾低误报与高检出仍待突破。

---

## 7. 核心算法改善/优化演进脉络与 3×4 锚定-改进矩阵（§7 & Tables 2–3）

![P-C-A 闭环架构、3x4 矩阵与六条优化演进链](./wm-survey-diagrams/03-wm-arch-evolution.svg)

> **交互探索**：打开 [**03-wm-arch-evolution.html（离线交互架构与矩阵工作台）**](./wm-survey-diagrams/03-wm-arch-evolution.html)，支持 **Play / Pause / Step / Reset** 逐步走查 P→C→A 五步闭环、切换全景/矩阵/演进链视图、按 Geometry/Physics/Action 高亮 3×4 矩阵，并点击任意单元审查自强化失效风险与结算指标。

### 7.1 3×4 Grounding–Improvement 矩阵深度解读（论文 Table 2 & Table 3，[PDF 第 12、25–28 页](https://arxiv.org/pdf/2609.16697v1#page=12)）

论文将“预测锚定什么内容（3 行）”与“预测通过哪条闭环进入系统（4 列）”交叉形成 **3×4 矩阵（Table 2）**，并在 **Table 3（PDF 第 26 页）** 中尖锐指出每条闭环的**流转信号、自强化失效风险（Self-Reinforcing Failure）与最终结算指标（Settlement Metric）**：

| 改进闭环 | 环内流转信号（Table 3） | Geometry / Physics / Action 核心接口（Table 2 精要） | 自强化失效风险（最易踩坑！） | 决定性结算指标（Settlement Metric） | 代表系统（§7） |
|---|---|---|---|---|---|
| **① Data Loop** (§7.1) | 合成或新采集的高信息/难解释转换 | **G**：补齐多视角/遮挡/拓扑变化；**P**：补齐接触/滑移/形变/罕见失败；**A**：补齐指令/时机/幅度/本体成对干预 | **分布坍缩**：数据覆盖越来越向当前世界模型“已擅长渲染”的区域收窄 | 单位真实交互带来的 held-out 能力增益（对比均匀采集） | V-JEPA 2 [6], DreamGen [93], GigaWorld-0 [190], Dream2Fix [116], WorldSimProbe [39] |
| **② Reward & Critic Loop** (§7.2) | 对想象或观测结果的标量评分（进度/风险/可行性） | **G**：评碰撞/可见性/可达性；**P**：评稳定性/能耗/力限；**A**：评指令遵循/任务进度/价值风险 | **奖励黑客**：策略学会讨好预测打分器，甚至在两个关键候选间出现排序反转 | 在**策略生成动作**上，预测评分与真实结果的排序一致性 | GE-Sim 2.0 [171], RISE [223], Self-Correcting VLA [135], WCM [48] |
| **③ Policy Loop** (§7.3) | 用于策略训练或规划的想象推演轨迹 | **G**：学无碰撞可行路径；**P**：避开不安全/无物理支撑动作；**A**：基于受支持反事实择优或 RL | **模型利用（Model Exploitation）**：模型内分数暴涨，真机执行却退化 | 等样本与等算力预算下的目标环境真实回报（须附支持度门控接受率） | Cosmos Policy [109], WoVR [104], World4RL [103], GigaBrain-0.5M* [189], WorldSample [221], World-in-World [250] |
| **④ Model-Self Loop** (§7.4) | 实测预测误差或验证失败信号回流预测器 | **G**：失配后修正地图/实体/记忆；**P**：修局部动力学/接触并防回归；**A**：修动作语义/延迟/转移偏差 | **灾难性遗忘与偏差固化**：遗忘罕见动力学，吸收并放大当前策略的访问偏见 | 已诊断故障的修复增益 **+** 固定独立审计集上无性能回归 | RLVR-World [214], World Action Verifier [139], World-VLA-Loop [137] |

> **关键洞察（论文 §7.4, PDF 第 27–28 页）**：耦合更新（如 World-VLA-Loop [137] 与 VLAW [66] 同步更新世界模型和策略）虽能加速收敛，却会引发**归因混杂**——表面上的模型误差下降可能只是因为策略学会了躲开难预测状态，而策略分数提升也可能来自模型新引入的偏置。论文强调：“能纠正误差的闭环，同样能反复放大误差。”

### 7.2 六条核心算法优化演进链路（Bottleneck → Fix → Gain → New Tradeoff）

| 演进链路 | 核心瓶颈（Bottleneck） | 关键改进路径（Fix） | 可测收益（Gain） | 新引入的权衡与未解矛盾（Tradeoff） |
|---|---|---|---|---|
| **① 长时序误差累积与实体漂移** (§4.4, §10.1) | 短窗口自回归滚雪球失真，遮挡重现后物体身份与位置错乱 | 外置 3D 空间记忆检索（Persistent WM [270], [216]）+ 块级 SSM 长扫描（[168]）+ 跨粒度蒸馏（LongDWM [202]） | 支持分钟级与多视角重访的场景持久一致性 | 记忆检索额外开销；如何“局部纠偏而不篡改一致历史”且在遮挡期输出递增不确定性仍未解决 |
| **② 3D 几何与接触物理失真** (§4.2–4.3, §5.3) | 2D 像素逼真但穿模、悬空，视觉对抓握力/摩擦失配完全盲区 | 4D 占据/点流（OccWorld [262], PointWorld [88]）→ 3DGS+可微物理（PIN-WM [123], PEGS [1]）→ 主动触觉/末端力矩（OmniVTA [263], FAWAM [76]） | 几何误差米制可测；接触失败化为显性力矩/触觉残差 | 相机标定、3D 重建与触觉硬件门槛高；多轴拼接后冲突消解（§10.4）仍难 |
| **③ 动作条件忽略与反事实失效** (§5.1–5.2, §10.2) | 专家演示强混杂导致视频先验忽略动作条件仍产出平滑画面 | 帧级动作注入（IRASim [272]）→ 逆动力学奖励对齐（EVA [200]）→ 因果分支诊断套件（ACT-Bench [4], WorldSimProbe [39], MiraBench [225]） | 动作忠实度与画面真实感解耦可量化 | 依赖昂贵的同起点分支扰动与失败干预数据，成功演示集无法根治混杂 |
| **④ 跨本体与多视角迁移瓶颈** (§5.2, §8.5) | 关节/末端电机向量绑定单一构型，人类视频无电机标注 | 无标注潜在动作学习（Genie [18], LAPA [233], AdaWorld [56], LDA-1B [146]）+ 物体级 3D 流接口（3DFlowAction [265], [238]） | 释放互联网视频与多机异构数据的规模化预训练红利 | 潜动作属内部隐空间单位难直接物理校核；真实迁移仍须量化适应样本成本 |
| **⑤ 开环幻想 → 运行时验证与实时恢复** (§6.2, §6.4, §10.3) | 像素视频生成延迟过高错失控制钟；动作块遇扰动级联失败 | 无像素解码隐式 WAM（FLARE [261], ForeWAM [83], Fast-WAM [243]）+ 异步延迟补偿（AHA-WAM [19], FutureRTC [99]）+ 运行时验证回溯（CheckVLA [140], CycleVLA [148], B2FF [183]） | 兼顾实时控制频率与长程执行自愈能力 | 必须在误报中断成本与漏报风险间折中；慢预测-中动作块-快控制间的取消契约尚未统一 |
| **⑥ 视觉拟真陷阱 → 能力对齐评测** (§6.3, §9.2–9.3) | FVD/PSNR/SSIM/LPIPS 无法区分幻觉与因果可执行性 | 真机相关性校准（SIMPLER [125]）→ 神经闭环评测器（WorldEval [126], WorldGym [173], RoboWorld [95]）→ 统一闭环决策基准（WorldArena [179], World-in-World [250]） | 能力宣称可证伪、跨架构公平比拼闭环效用 | 训练用模型不能当独立裁判；评测器自身长程漂移与算力成本制约规模化回归 |

---

## 8. 跨本体应用版图与可证伪评测协议（§8–§9 & Table 4）

### 8.1 四大本体域主导变量对比与跨本体迁移三协议（[§8, PDF 第 28–31 页](https://arxiv.org/pdf/2609.16697v1#page=28)）

论文在 §8 将全部方法按本体重读，尖锐指出：**同一套 P→C→A 阶梯跨本体共享，但决定成败的核心物理变量与控制时钟截然不同**，因此同一项指标数值在不同本体上权重完全不同：

| 本体域 | 主导瓶颈变量 | Plausible 关键测试 | Controllable 关键测试 | Actionable 关键指标 | 代表系统（§8.1–§8.4） |
|---|---|---|---|---|---|
| **机械臂操作** (§8.1) | **接触、摩擦、力矩与长程子任务恢复**（像素盲区） | 物体恒常、刚/柔体接触、不穿模 | 同起点不同抓握/推拉动作与力轨对比 | **子任务进度 + 最终成功率 + 恢复率**（区分规划失败/执行失败/恢复失败） | ParticleFormer [86], PIN-WM [123], OmniVTA [263], FAWAM [76], CycleVLA [148], See-Plan-Rewind [40] |
| **自动驾驶** (§8.2) | **多智能体多峰未来、交规与极端长尾安全** | 道路几何、3D 占据与多车交互物理 | 转向/速度/轨迹/多级指令遵循（不惩罚安全多解） | **闭环路线完成率、碰撞率、舒适度、违章、接管率、延迟**（必须单列长尾事件，忌用开环位移误差代替闭环） | MILE [79], OccWorld [262], GAIA-1 [80], Drive-WM [206], DriveWorld-VLA [97], DriveVLA-W0 [128], SteerVLA [58], DriveArena [226] |
| **导航与探索** (§8.3) | **部分可观测性、跨视角遮挡持久记忆与回环消歧** | 视野离开后地图/拓扑/隐式信念不漂移 | 候选动作/指令驱动的超越视野自我中心推演 | **目标进度、可达探索覆盖**（须将“地图渲染精度”与“导航效用”分离） | Pathdreamer [111], VISTA [90], VISTAv2 [89], Navigation WM [11], SparseVideoNav [248], EgoWM [9], X-MOBILITY [136] |
| **足式/全身运动控制** (§8.4) | **高频实时控制时钟、地形接触与本体动力学稳定** | 短时动力学、足地接触与姿态平衡 | 力矩、速度指令或潜技能响应（多采用紧凑潜状态而非解码视频） | **任务回报、摔倒率、约束违背率、地形/形态适应速度**（须分列传感/预测/规划/底层控制频率） | PlaNet [70], Dreamer [69], DayDreamer [215], DreamerV3 [72], TD-MPC2 [73] |

**跨本体什么能迁移？（§8.5, PDF 第 30 页）**：
- **广泛可迁移**：物体恒常性、自由空间几何；
- **需适配迁移**：接触动力学（受材质、工具、执行器差异制约）；
- **目标共享但实现不共享**：自然语言指令在不同构型机器人上的动作落地。
- **三类标准迁移测试协议**：① 固定任务换本体；② 固定本体换物体/场景/动力学；③ 同时更换并度量适应代价——**所有报告必须写清冻结了哪些模块、微调了哪些模块、消耗了多少条真实环境转移样本**。

### 8.2 数据需求（[§9.1, PDF 第 31 页](https://arxiv.org/pdf/2609.16697v1#page=31)）

论文剖析了四类数据集的互补定位与致命缺口：
1. **大规模真实轨迹库**：RoboNet [41]、Open X-Embodiment [165]、BridgeData V2 [194]、DROID [107]——论文提醒：**仅提供归一化动作向量不足以支持跨本体共享干预**，必须同时保留控制频率、坐标系定义、相机标定与原始动作语义。
2. **可复现反事实仿真库**：RLBench [92]、CALVIN [153]、LIBERO [134]——支持从同一状态重放不同动作以生成分支对照。
3. **多模态接触库**：RH20T [47]——补充视觉、力觉与音频接触信号。
4. **当前最大缺口——失败与恢复数据**：仅含成功演示的数据集使运行时验证与恢复严重弱监督；高质量闭环数据集必须记录**失败起始点、成因、可恢复状态、纠正动作与最终结果**，尤以“成对正常/扰动执行轨迹”最具价值。

### 8.3 可证伪的能力对齐评测协议（原论文 Table 4 & §9.2–§9.3，[PDF 第 31–33 页](https://arxiv.org/pdf/2609.16697v1#page=31)）

原论文 **Table 4（PDF 第 32 页）** 提出了整个领域最值得推广的**能力对齐评测协议（Capability-Aligned Evaluation Protocol）**，彻底终结“只跑 FVD/PSNR 就自称具身世界模型”的乱象：

| 宣称的能力层级 | 具体测试范式（Concrete Test） | 典型数据集 / 基准 | 核心指标（Main Metrics） | 决定性对照控制（Key Control，缺一不可！） |
|---|---|---|---|---|
| **Plausible**<br>状态一致性 | 在未见回合上推演未来观测或状态，检验外观、几何、物体与物理关系是否持续一致 | Physion [14], IntPhys [174], PHYRE [10], RoboNet [41], BridgeData V2 [194] | SSIM [207] / LPIPS [254] / FVD [192]（仅测外观）；**深度/占据误差、物体与接触精度、误差随推演时域 $h$ 的漂移曲线** | **恒定持久化基线（Persistence）与短上下文基线**；记忆模块消融；未见场景/动力学泛化切分 |
| **Controllable**<br>干预保真度 | **从完全相同的初始状态出发**，仅改变单一动作、力、时机、轨迹或目标，对比预测结果与真实执行 | RLBench [92], CALVIN [153], LIBERO [134], ACT-Bench [4], MiraBench [225] | **动作遵循度、状态变化处理效应误差、轨迹 ADE/FDE、反事实排序准确率、无关区域不变性** | **动作遮蔽（Masked）、乱序（Shuffled）、错误动作（Wrong）与无动作（No-Action）对照**；共享初始状态分支 |
| **Actionable**<br>决策效用 | 将世界模型接入规划、策略学习、评测、验证或恢复链路，测量最终闭环行为表现 | RLBench [92], CALVIN [153], LIBERO [134], DriveArena [226], WorldGym [173], WorldArena [179] | **任务成功率/回报、规划 Regret、碰撞/安全代价、延迟与模型调用次数、故障检测延迟/误报率与条件恢复成功率** | **去掉世界模型的同架构策略基线**；反应式监控/通用重规划触发器；Oracle 模型；**严格等数据与等算力预算** |

**五条基准设计铁律（§9.3, PDF 第 32–33 页）**：
1. **状态可执行性**：预测结果尽可能在真实或物理仿真系统中执行验证；
2. **共享起点分支**：基准必须天然暴露同一状态下的多动作分支；
3. **外观与效用分栏报告**：视觉指标与功能决策指标严禁混为一个总分；
4. **参数化可复现扰动**：失败与恢复评测必须可重复；
5. **显式记录墙钟时间与模型调用数 + 不确定性校准协议**：错过控制截止时间（Deadline）的正确未来依然不可行动；对生成式模型，必须区分“反映真实多峰可能性的采样多样性”与“动力学薄弱导致的无序发散”。任何额外相机、特权仿真状态或额外调用预算都必须透明写入主表。

---

## 9. 开放挑战、WM/VLA/WAM 汇流边界、工程落地选型指南与 FAQ/术语表

### 9.1 六大开放问题与“决定性检验协议”（论文事实，[§10, PDF 第 33–35 页](https://arxiv.org/pdf/2609.16697v1#page=33)）

1. **持久状态与漂移（§10.1）**：需要“可局部纠偏而不覆写一致历史”的持久状态与遮挡期递增不确定性；**检验协议**：*Hide-and-Reveal*（遮挡某物体 → 改动场景其他部分 → 重新显露，检验身份/位姿与质量摩擦等隐藏物理属性保留度）。
2. **因果动作效应（§10.2）**：突破专家数据混杂，实现意图与本体落地的联合跨机迁移；**检验协议**：固定初始态单变量分支扰动 + 跨本体对比测试。
3. **固定预算下的决策效用（§10.3）**：需要“决策感知压缩”——既能以低延迟保留奖励/可行性/安全信息，又能保留足够锚定状态以防范模型利用；**检验协议**：固定算力预算下的 **Regret 曲线**（横跨像素、潜状态、对象槽与 3D 场景接口对比）。
4. **联合锚定一致性（§10.4）**：不能把几何、物理、动作特征简单拼接，而要让专门化模块在状态、不确定性与时间上达成因果共识；**检验协议**：**跨轴冲突用例**（几何可达但物理失稳的抓取；物理可行但违背指令的动作；坐标系切换后失效的控制）。
5. **策略偏移下的不确定性校准与多轮闭环稳定（§10.5）**：策略会主动造访模型高估价值的分布外盲区（Policy Shift），使静态留出集校准失效；**检验协议**：运行多轮数据-模型-策略迭代，并用生成器不可见的**独立固定审计集**逐轮监控增益、回归与多样性。
6. **跨本体统一评测、实时契约与可复现门槛（§10.6）**：建立跨本体共享基础层 + 领域专用层；制定“慢语义预测 – 中动作块 – 快力控反馈”之间的**时间戳/提交前缀/取消规则契约**，注入随机传感与推理延迟报告截止错过率；开源时除权重外必须公开动作接口、数据过滤器、调用预算、推理延迟、随机种子与失败案例。

### 9.2 WM、视频生成器、VLA 与 WAM 的汇流边界（论文 §2.2, Table 1 + `[跨综述对比]`）

| 模型范式 | 核心输入 → 输出 | 是否显式建模环境转移 $p_\theta(z' \mid h, a)$ | 在 PCA 阶梯中的定位 | 典型代表 |
|---|---|---|---|---|
| **通用视频生成模型** | 文本/首帧 → 未来像素视频 | 隐含无动作视频先验（外观为主） | 至多处于 **Plausible 候选**（需验证几何/物理/记忆） | CogVideoX [229], Sora\* |
| **纯反应式 VLA** | $(o_t, g) \to a_{t:t+k}$ | **否**（直接感知-动作映射，论文 §1 指出缺前瞻与纠偏） | 属于策略模型，**位于本综述 WM 边界之外** | 经典端到端反应式 VLA |
| **经典/神经世界模型 (WM)** | $(h_t, a_{t:t+H-1}) \to z_{t+1:t+H}$ | **是**（显式前向模拟器，独立于策略） | 覆盖 P → C → A（可接规划器、RL、评测或验证器） | DreamerV3 [72], OccWorld [262], V-JEPA 2 [6], Ctrl-World [67], Cosmos [2] |
| **世界-动作模型 (WAM)** | $(h_t, g) \to (z_{t+1:t+H},\ a_{t:t+k})$ | **是**（通过级联、共享潜表征或联合去噪紧密耦合预测与行动） | **C (§5.4) 与 A (§6.2/6.4) 的核心汇流形态**；本综述进一步把 WAM 置于统一 PCA 阶梯并补齐了运行时验证恢复与模型自修闭环 | PAD [65], UVA [122], UWM [271], WorldVLA [20], FLARE [261], DreamZero [234], Fast-WAM [243], FAWAM [76] |

### 9.3 工程落地选型指南 `[本文工程启示]`

基于论文三阶能力与四大本体约束，以下是面向工程落地的架构选型矩阵与避坑建议（**注意：本节为本文作者结合论文机制提炼的工程建议，非原论文官方处方**）：

| 目标落地场景 | 推荐世界模型形态 | 核心锚定优先级 | 推荐接入模式 | 关键工程避坑点 |
|---|---|---|---|---|
| **高频足式/灵巧底盘控制 (50–500 Hz)** | 紧凑潜动力学（DreamerV3 / TD-MPC2 / 轻量残差网络 ReDRAW） | Physics > Action > Geometry | 离线想象 RL + 毫秒级在线潜 MPC | 严禁把像素视频扩散放进底层控制环；高频底盘与低频视觉规划必须解耦时钟 |
| **接触丰富双臂/灵巧操作 (10–30 Hz)** | 隐式特征 WAM（FLARE / ForeWAM / Fast-WAM）+ 触觉/力矩残差验证器（OmniVTA / FAWAM）+ 异步补偿（FutureRTC） | **Physics + Action** > Geometry | 训练期视频/动力学对齐，推理期免解码出动作 + 运行时截断恢复（CycleVLA / B2FF） | 切勿只采集成功遥操作数据；务必录制 15–30% 的扰动/失败/人工回溯数据以训练验证器 |
| **开放室内视觉导航与探索 (1–10 Hz)** | 稀疏未来/3D 空间记忆世界模型（Persistent WM / SparseVideoNav / VISTAv2） | **Geometry (Memory)** > Action | 候选分支价值地图投影 + 遮挡重访记忆检索 | 用 Hide-and-Reveal 测试检验重访一致性，避免只看单步深度误差 |
| **自动驾驶规划与闭环仿真** | 4D 占据/BEV 潜世界（OccWorld / DriveWorld-VLA）+ 多视角可控仿真平台（DriveArena / Vista） | Geometry + Action + Multi-agent Safety | 潜空间直连规划器 + 生成式闭环长尾压力测试 | 坚决用闭环碰撞/接管/长尾指标替代开环 L2 轨迹误差 |
| **VLA 策略离线评测与强化微调 (RFT)** | 动作条件多视角神经仿真器（Ctrl-World / WorldGym / RoboWorld）+ 关键帧截断 RL（WoVR / GigaBrain） | Action Fidelity + Physics Calibration | 离线大规模排序筛选 + 门控想象 RL + 独立真机回归审计 | **绝对不要用同一个神经仿真器既做 RL 训练又做最终上线验收**；上线前必跑 Masked/Shuffled 动作消融 |

### 9.4 高频 FAQ 与核心术语表

**FAQ 1：既然 Fast-WAM、ForeWAM、UVA 都在推理期跳过像素视频解码，那视频生成式世界模型还有用吗？**
- 有不可替代的价值。按论文 §6.2–§6.3 与 §7.1，高保真可控视频模型的核心阵地正在转向三个**非高频在线控制**环节：① **训练期物理与动力学表征注入**（让策略在预训练/共训阶段吸收世界规律）；② **离线数据合成引擎**（DreamGen、GigaWorld-0、Dream2Fix 合成罕见与反事实失败轨迹）；③ **离线闭环策略评测与长程高层子目标规划**（WorldGym、Veo Simulator、VLP）。

**FAQ 2：怎么最快判断一篇声称“可控/可行动”的新世界模型论文水分有多大？**
- 直接用论文 Table 4 的“三连击”审计清单：① **看 Plausible**：是否只给了 FVD/PSNR，有没有误差随步长 $h$ 增长的漂移曲线和实体/几何误差？② **看 Controllable**：有没有同初始态下的 Masked / Shuffled / Wrong-Action 对照？③ **看 Actionable**：有没有去掉世界模型的同主干、等算力、等数据预算对照，以及墙钟延迟报告？

**中英核心术语表**：

| 英文术语 / 缩写 | 中文译名 | 论文精确定义与位置 |
|---|---|---|
| **Plausible / Controllable / Actionable (P-C-A)** | 合理一致 / 可控因果 / 可行动有效用 | 三级累计递进的决策中心世界模型能力阶梯（§3.1, Eq. 1–3） |
| **Grounding (Geometry / Physics / Action)** | 三重锚定（几何 / 物理 / 动作） | 预测输出与具身交互可测属性之间的显式、可检验对应关系（§3.1） |
| **Four Improvement Loops** | 四大改进闭环 | Data、Reward/Critic、Policy、Model-Self 四条闭环更新路径（§3.2, §7, Eq. 4） |
| **WAM (World Action Model)** | 世界-动作模型 | 通过级联、共享表征或联合生成紧密耦合未来预测与动作生成的模型（§2.2, §5.4） |
| **JEPA (Joint-Embedding Predictive Architecture)** | 联合嵌入预测架构 | 跳过像素重建、直接在抽象特征空间预测未来表征的范式（§4.1） |
| **Model Exploitation** | 模型利用（钻仿真器空子） | 策略在想象训练中利用预测误差刷高分，却在真实环境中退化的现象（§2.1, §7.3） |
| **Hide-and-Reveal Protocol** | 遮挡-重现检验协议 | 检验长时序空间记忆与物理属性持久性的核心开放测试范式（§10.1） |
| **Settlement Metric** | 结算指标 | 判定一条闭环改进路径在多轮更新后是否真正有效的决定性度量（Table 3, §7） |

---

## 10. 原文图表全索引（Fig. 1–5 + Table 1–4）与核心参考文献

### 10.1 原文图表物理页码全索引

| 图/表编号 | 英文原标题 | PDF 页码链接 | 核心内容与本文解读位置 |
|---|---|---|---|
| **Fig. 1** | Overview of this survey paper (From Plausible to Controllable to Actionable) | [PDF 第 3 页](https://arxiv.org/pdf/2609.16697v1#page=3) | 全文核心框架总览（嵌入于第 4.1 节） |
| **Fig. 2** | Taxonomy of grounded world models for embodied intelligence | [PDF 第 9 页](https://arxiv.org/pdf/2609.16697v1#page=9) | 179 篇核心工作的 3×12×24 完整分类谱系（嵌入于第 4.3 节） |
| **Fig. 3** | Plausible World Model | [PDF 第 13 页](https://arxiv.org/pdf/2609.16697v1#page=13) | §4.1–§4.4 状态一致性四阶段递进图（嵌入于第 6.1 节） |
| **Fig. 4** | Controllable World Model | [PDF 第 17 页](https://arxiv.org/pdf/2609.16697v1#page=17) | §5.1–§5.4 干预控制四阶段演进图（嵌入于第 6.2 节） |
| **Fig. 5** | Actionable world models | [PDF 第 20 页](https://arxiv.org/pdf/2609.16697v1#page=20) | §6.1–§6.4 四大决策落点象限图（嵌入于第 6.3 节） |
| **Table 1** | Closest survey anchors and the scope added by this review | [PDF 第 4 页](https://arxiv.org/pdf/2609.16697v1#page=4) | 与 13 篇相邻综述（驾控/视频/VLA/WM/WAM）的增量定位对比（第 1.2 节参考） |
| **Table 2** | Grounding–improvement matrix | [PDF 第 12 页](https://arxiv.org/pdf/2609.16697v1#page=12) | 3 重锚定 × 4 大改进闭环的 12 接口矩阵（第 7.1 节完整解读） |
| **Table 3** | The four improvement loops of Section 7 | [PDF 第 26 页](https://arxiv.org/pdf/2609.16697v1#page=26) | 四闭环流转信号、自强化失效风险与结算指标（第 7.1 节完整解读） |
| **Table 4** | Concrete evaluation protocols for the three capability levels | [PDF 第 32 页](https://arxiv.org/pdf/2609.16697v1#page=32) | 三阶能力对齐评测协议、基准、指标与核心对照（第 8.3 节完整解读） |

### 10.2 核心参考文献精选（按原文编号索引）

- **旗舰主文献**：Nanjie Yao, Hao Wang, Chong Cheng, Zhikang Chen, Wenzhe Li, Jiafei Lyu, Li Shen, Peilin Zhao, Zongqing Lu, Gao Huang, Steven Hoi, Dacheng Tao, Deheng Ye. *World Models for Embodied Intelligence: From Plausible to Controllable to Actionable*. `arXiv:2609.16697v1`, Sep 2026.
- **横向对比相邻综述**：[42] Ding et al. (ACM CSUR 2025, `2411.14499`); [124] Li et al. (`2510.16732`); [201] Wang et al. (*WAM: The Next Frontier*, `2605.12090`); [181] Shen et al. (*WAM Survey*, `2606.20781`); Zidan et al. (`2606.00133v1`, `[跨综述对比补充]`).
- **奠基与潜空间 MBRL**：[38] PETS (NeurIPS 2018); [45] Visual Foresight (2018); [68] World Models (2018); [69] Dreamer (2019); [70] PlaNet (ICML 2019); [72] DreamerV3 (2023); [73] TD-MPC2 (ICLR 2024); [87] SafeDreamer (ICLR 2024); [177] MuZero (Nature 2020); [215] DayDreamer (CoRL 2023).
- **Plausible（JEPA / 3D-4D / 物理 / 记忆）**：[2] Cosmos WFM (2025); [5] I-JEPA (CVPR 2023); [13] V-JEPA (TMLR 2024); [86] ParticleFormer (2025); [88] PointWorld (CVPR 2026); [150] LeWorldModel (2026); [160] V-JEPA 2.1 (2026); [168] Long-Context SSM Video WM (ICCV 2025); [210] Geometry Forcing (ICLR 2026); [216] Long-term Spatial Memory (NeurIPS 2025); [262] OccWorld (ECCV 2024); [270] Persistent Embodied WM (NeurIPS 2025); [274] Aether (ICCV 2025); [275] GaussianWorld (CVPR 2025).
- **Controllable（动作条件 / 潜动作 / 物理触觉 / 联合 WAM）**：[1] Physically Embodied 3DGS (2024); [4] ACT-Bench (2024); [18] Genie (ICML 2024); [20] WorldVLA (2025); [23] GR-2 (2024); [55] Vista (NeurIPS 2024); [56] AdaWorld (ICML 2025); [57] DreamDojo (ICML 2026); [65] PAD (NeurIPS 2024); [67] Ctrl-World (ICLR 2026); [122] UVA (2025); [123] PIN-WM (2025); [146] LDA-1B (2026); [200] EVA (2026); [224] UniSim (ICLR 2024); [233] LAPA (ICLR 2025); [263] OmniVTA (2026); [265] 3DFlowAction (2025); [271] UWM (2025); [272] IRASim (ICCV 2025).
- **Actionable & 四大改进闭环**：[6] V-JEPA 2 (2025); [19] AHA-WAM (2026); [27] LaWAM (2026); [39] WorldSimProbe (2026); [40] See, Plan, Rewind (2026); [48] WCM (2026); [66] VLAW (ICML 2026); [76] FAWAM (2026); [83] ForeWAM (2026); [93] DreamGen (CoRL 2025); [95] RoboWorld (2026); [99] FutureRTC (2026); [104] WoVR (2026); [109] Cosmos Policy (ICLR 2026); [113] ReDRAW (L4DC 2026); [116] Dream2Fix (2026); [125] SIMPLER (CoRL 2025); [126] WorldEval (2025); [137] World-VLA-Loop (2026); [139] World Action Verifier (2026); [140] CheckVLA (2026); [148] CycleVLA (2026); [171] GE-Sim 2.0 (2026); [173] WorldGym (ICLR 2026); [179] WorldArena (AI Open 2026); [183] B2FF (2026); [189] GigaBrain-0.5M\* (2026); [190] GigaWorld-0 (2025); [214] RLVR-World (NeurIPS 2025); [221] WorldSample (2026); [223] RISE (2026); [225] MiraBench (2026); [226] DriveArena (ICCV 2025); [234] DreamZero (2026); [243] Fast-WAM (2026); [250] World-in-World (ICLR 2026); [261] FLARE (CoRL 2025); [267] DINO-WM (ICML 2025).
