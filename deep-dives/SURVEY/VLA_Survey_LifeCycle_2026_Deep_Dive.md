# Vision-Language-Action Models: A Life-Cycle Survey of Design, Training and Deployment 旗舰精读

> **阅读定位与证据规范**：本文是对 2026 年 11 月最新 VLA 全生命周期旗舰综述 **`arXiv:2611.18372v2`**（Suvarna Kadam & Soran Parsa，全书 44 页、10 张图、11 张表、136 篇参考文献）的深度中文精读。文中严格区分三类信息：
> - **【论文事实】**：直接源自原文正文、表格、图示或附录，均标注精确章节、图表号与物理 PDF 页码（点击链接可跳转本地 PDF 对应页）；
> - **【跨综述对比 / 背景补充】**：用于交代横向定位或补全标准数学定义（例如标准 Flow Matching / Diffusion 损失函数展开），均显式注明非原文公式或来自外部对照综述；
> - **【本文工程启示】**：基于论文实证证据与 Appendix A 实践指南提炼的工程判断与落地建议。

---

## 1. 论文元信息、选型理由与 2024–2026 VLA 综述横向对比

### 1.1 论文元信息

| 元信息字段 | 详情 |
| :--- | :--- |
| **英文标题** | *Vision-Language-Action Models: A Life-Cycle Survey of Design, Training and Deployment* |
| **作者与单位** | Suvarna Kadam (Witsense AI)、Soran Parsa (Department of Computer Science, University of Huddersfield) |
| **版本与时间** | `arXiv:2611.18372v2 [cs.RO]`，2026 年 11 月 19 日（[PDF 第 1 页](https://arxiv.org/pdf/2611.18372v2#page=1)） |
| **体量与覆盖** | **44 页**，**10 张图**，**11 张表**，**136 篇参考文献**；系统评述 **2022 年 12 月至 2026 年 10 月** 间 **89 篇核心文献**（5 篇先驱基础 + 38 篇操作 VLA + 12 篇导航 VLA + 5 篇相关综述 + 29 篇人形全身控制、世界动作模型与评测文献；[§1, PDF 第 3–4 页](https://arxiv.org/pdf/2611.18372v2#page=3)） |
| **本地 PDF 路径** | [`../../papers/SURVEY/261113_VLA-LifeCycle-Survey_Vision-Language-Action Models A Life-Cycle Survey of Design, Training and Deployment.pdf`](https://arxiv.org/pdf/2611.18372v2) |
| **方法论透明性** | 作者在致谢中披露了 structured review 筛选准则（[§1, PDF 第 3 页](https://arxiv.org/pdf/2611.18372v2#page=3)）及对每个数据/指标逐篇回溯原文 PDF 核验的做法，且明确区分同行评审论文、预印本（表格标注 `*`）与未公开方法的产品发布（如 GR00T N1.5–N1.7 与 GR00T N2 / Gemini 4 预告；[§4, §10.4, PDF 第 11, 26–27 页](https://arxiv.org/pdf/2611.18372v2#page=26)） |

### 1.2 2024–2026 主流 VLA 综述横向对比与旗舰选型理由

> **【跨综述对比】** 为确保选择最具时效性与工程参考价值的旗舰综述，我们将 `arXiv:2611.18372v2` 与本地书架及 2026 年最新 VLA 代表综述进行横向对比：

| 维度 | **`arXiv:2611.18372v2`（本文旗舰）**<br>Kadam & Parsa (Nov 2026) | `arXiv:2507.01925v1`<br>Zhong et al. (Jul 2025, PKU) | `arXiv:2405.14093v8`<br>Ma et al. (IEEE TNNLS 2026) | `arXiv:2604.23001`<br>(Apr 2026, Data/Benchmarks) |
| :--- | :--- | :--- | :--- | :--- |
| **体量与最新性** | **44 页 · 覆盖至 2026.10**（含 π0.7、Qwen-VLA、GR00T N1.7、DreamZero、UniWAM、HAF） | 70 页 · 覆盖至 2025 中期（未涵盖 2025H2–2026 新浪潮） | 54 页 · 首个 VLA 综述，TNNLS 2026 出版/更新至 2026.05 | 聚焦 2026 上半年数据引擎、数据集与评测基准 |
| **分类视角** | **7 轴全生命周期**（模型 4 轴 + 训练 2 轴 + 部署 1 轴） | **单一动作词元化视角**（Action Tokenization Perspective） | **三线模块分类**（构建模块、低层控制器、高层规划器） | **数据与评测中心**（Datasets / Benchmarks / Data Engines） |
| **覆盖领域** | **四轨并行**：操作 + 导航 + 人形全身控制 + VLA↔WAM 边界 | 以操作 VLA 动作编码为主 | 侧重通用具身操作与早期架构 | 侧重数据管线与仿真/真机评测 |
| **定量与部署深度** | **极强**：逐篇抽取 22 模型 7 轴矩阵（Table 3）、硬件/延迟/参数（Table 2）、数据规模散点图（Fig. 7）与工程默认选型（Appendix A） | 动作表示数学与分词机制极细致，但缺少 2026 实时执行（RTC/AsyncVLA）与部署 RL（RECAP） | 历史脉络完整、奠基性强，但对 2026 亚十亿分化与 WAM 对比深度不及 | 适合检索数据集与评测集细节，但不覆盖架构演化与实时控制 |
| **为何选为旗舰** | **唯一同时兼具“最新时间窗口（至 2026.10）+ 全生命周期 7 轴工程框架 + 操作/导航/人形/WAM 四轨全景 + 严格定量数据审计与选型手册”的综述** | 推荐作为“动作词元化”专题的深度补充读物 | 推荐作为早期 VLA 历史脉络参考 | 推荐作为数据引擎与基准选型补充 |

> 此外，原文 [§1 (PDF 第 4 页)](https://arxiv.org/pdf/2611.18372v2#page=4) 还清晰界定了本综述与 Sapkota et al. (`2505.04769`)、Zhang et al. (`2509.19012`)、Kawaharazuka et al. (`IEEE Access 2025`)、OpenHelix (`2505.03912`)、Shao et al. (`2508.13073`)、Yu et al. (`IEEE TPAMI 2026`，效率专题) 及 Xu et al. (`2512.11362`) 的四大差异：**生命周期 7 轴归位、操作/导航/人形并置、从 VLA 视角正面对照 WAM、基于全文实测抽取的定量数据审计**。

### 1.3 完整目录

- [1. 论文元信息、选型理由与 2024–2026 VLA 综述横向对比](#1-论文元信息选型理由与-20242026-vla-综述横向对比)
- [2. 一页核心结论（Executive Summary）](#2-一页核心结论executive-summary)
- [3. VLA 问题定义、本质跃迁与数学形式化](#3-vla-问题定义本质跃迁与数学形式化)
- [4. 算法家族树形图与 7 轴全生命周期分类体系](#4-算法家族树形图与-7-轴全生命周期分类体系)
- [5. 发展时间泳道图与四大领域演进脉络](#5-发展时间泳道图与四大领域演进脉络)
- [6. 模型结构细节深度拆解与核心定量发现](#6-模型结构细节深度拆解与核心定量发现)
- [7. 核心算法 7 轴工程优化演进脉络（Bottleneck → Fix → Gain → Tradeoff）](#7-核心算法-7-轴工程优化演进脉络bottleneck--fix--gain--tradeoff)
- [8. 评测体系、5 阶 Benchmark 阶梯与实验证据分析](#8-评测体系5-阶-benchmark-阶梯与实验证据分析)
- [9. 开放挑战、局限性、工程落地选型指南与术语表](#9-开放挑战局限性工程落地选型指南与术语表)
- [10. 原文图表全索引（Fig. 1–10 + Table 1–11）与参考文献](#10-原文图表全索引fig-110--table-111与参考文献)

### 1.4 自绘交互图解与原文核心插图索引

| 图解编号 | 主题与内容 | 静态预览（嵌入本文） | 离线交互 HTML 版 |
| :--- | :--- | :--- | :--- |
| **自绘图 1** | VLA 全生命周期 7 轴算法家族树 + 22 模型对照矩阵 | [`01-vla-family-tree.svg`](./vla-survey-diagrams/01-vla-family-tree.svg) | [打开交互家族树与 Table 3 矩阵](./vla-survey-diagrams/01-vla-family-tree.html) |
| **自绘图 2** | 2022.12–2026.10 四大赛道发展时间泳道图（支持步进回放） | [`02-vla-timeline-swimlane.svg`](./vla-survey-diagrams/02-vla-timeline-swimlane.svg) | [打开交互时间泳道回放器](./vla-survey-diagrams/02-vla-timeline-swimlane.html) |
| **自绘图 3** | 三种架构内核 + 分块执行时序 + 7 轴工程优化演进链路 | [`03-vla-arch-evolution.svg`](./vla-survey-diagrams/03-vla-arch-evolution.svg) | [打开交互架构与 7 轴演进实验台](./vla-survey-diagrams/03-vla-arch-evolution.html) |
| **原文图 1–10** | 原论文全部 10 张高清裁剪图（均保留精确出处与页码） | 见正文中对应章节（[`./figures/vla/`](./figures/vla/)） | 详见 [第 10 节图表全索引](#10-原文图表全索引fig-110--table-111与参考文献) |

---

## 2. 一页核心结论（Executive Summary）

### 一句话主旨
> **【论文事实】** 在不到四年时间里（2022.12–2026.10），视觉-语言-动作模型（Vision-Language-Action Models, **VLA**）已经从把机器人动作转写为文本 Token 的概念验证（RT-2），演进为一个覆盖**模型设计、跨模态多源训练与高频实时部署**完整生命周期的工程生态系统；但行业正同时面临**评测基准饱和失真、数据统计口径割裂、端侧算力受限与物理动力学先验不足**四大结构性瓶颈（[Abstract & §11, PDF 第 1, 26–27 页](https://arxiv.org/pdf/2611.18372v2#page=1)）。

### 五大核心贡献与三大宏观趋势（[§1, PDF 第 1–2 页](https://arxiv.org/pdf/2611.18372v2#page=2)）

1. **趋势一 · 训练数据突破遥操作边界**：数据来源从早期的昂贵实机遥操作（如 π0 约 10,000 小时、LingBot-VLA 约 20,000 小时），向低成本社区数据（SmolVLA 22,900 条 SO-100 轨迹）、大规模人类第一视角视频（GR00T N1.7 的 20,000 小时 EgoScale）、大规模仿真（Qwen-VLA 7.2M 轨迹）、视频生成的“神经轨迹”（GR00T N1 约 300k）以及部署期自主 rollout/失败纠错数据（π*0.6、π0.7）全面扩展。
2. **趋势二 · 模型规模两极分化**：参数量并非单向变大或变小——2025–2026 主流旗舰集中在 **3B–7B**（如 π0 3.3B、OpenVLA 7B、NaVILA 8B），同时诞生了一个全新的 **<1B 亚十亿轻量族群**（SmolVLA 0.45B、VLA-Adapter 0.5B、SimVLA 0.5B、X-VLA 0.9B），可在单张消费级 GPU 甚至 CPU 上微调与推理。
3. **趋势三 · 操作、导航与世界模型的合流**：长期割裂的 Manipulation 与 Navigation 开始出现统一通才模型（UniVLA、Qwen-VLA）；同时 VLA（理解优先，Understanding-First）与世界动作模型 WAM（动力学优先，Dynamics-First）的边界正在消融（VLA-JEPA、π0.7 ↔ UniWAM）。

### 核心定量发现一览（全部严格源自论文核验数据）

- **架构与动作输出**：流匹配（Flow Matching）专家成为前沿操作默认；OpenVLA-OFT 的“并行解码 + 分块 + 连续动作 + L1”微调配方将 OpenVLA 的 LIBERO 平均成功率从 **76.5% 提升至 97.1%**、吞吐提升 **26×**（71.4Hz，A100；[§3.6, Table 2, PDF 第 9, 12 页](https://arxiv.org/pdf/2611.18372v2#page=9)）。
- **推理增益与部署 RL**：ECoT 不增加任何机器人数据使 OpenVLA 绝对成功率提升 **+28%**（[§3.4, PDF 第 8 页](https://arxiv.org/pdf/2611.18372v2#page=8)）；π*0.6 通过 RECAP 部署期离线 RL，在叠衣/浓缩咖啡/装盒等最难任务上使**吞吐翻倍以上、失败率约减半**（[§3.6, PDF 第 9 页](https://arxiv.org/pdf/2611.18372v2#page=9)）。
- **评测饱和与脆弱性警报**：标准 LIBERO 得分已饱和至 **97.1%–98.6%**（OpenVLA-OFT 97.1%、Qwen-VLA 97.9%、X-VLA ~98%、SimVLA 98.6%），但 **LIBERO-PRO** 显示标准分数 >90% 的 OpenVLA 与 π0 在物体轻微移位后**直接暴跌至 0%**（π0.5 仅在一个套件保持 38%）；**LIBERO-Plus** 显示改变相机视角或机器人初始位姿会使成功率从 **~95% 跌至 <30%**（[§9, PDF 第 23 页](https://arxiv.org/pdf/2611.18372v2#page=23)）。
- **行业数据报告乱象**：在 43 篇操作文献中，**仅 16 篇**报告了单一的机器人 episode 数量，**11 篇**未报告部署策略的参数量，推理速度单位互不兼容（[§10.4, PDF 第 26 页](https://arxiv.org/pdf/2611.18372v2#page=26)）。

### 适用边界
- **本文综述覆盖范围**：以视觉+语言为条件并输出机器人动作或动作级中间量的学习策略（2022.12–2026.10），重点覆盖操作、导航、人形全身控制与 WAM 对比；
- **显式排除范围**：纯预告而未公布技术方法细节的闭源产品（如 2026 年 3 月预览的基于 DreamZero 的 NVIDIA GR00T N2，以及 2026 年 10–11 月发布、通过编写并运行控制代码操控机械臂的 Google Gemini 4 Argon / Hydrogen；[§10.4, PDF 第 26 页](https://arxiv.org/pdf/2611.18372v2#page=26)）。

---

## 3. VLA 问题定义、本质跃迁与数学形式化

### 3.1 从 VLM 到 VLA 的本质跃迁（[§1, §2.2, PDF 第 1, 5 页](https://arxiv.org/pdf/2611.18372v2#page=1)）

**【论文事实】** 传统机器人学习长期受困于“一机一任务一策略”的孤岛模式，每个策略的数据量比互联网图文预训练数据少几个数量级。视觉-语言模型（Vision-Language Models, **VLM**）从互联网图文对中习得了开放世界的物体语义、常识与指令理解能力，却无法直接输出物理世界的电机控制指令。

**VLA 的本质跃迁**在于：以预训练 VLM 初始化策略 $\pi$ 的主体权重，通过在机器人轨迹（常与网络图文数据共训）上微调，使模型能够**在输出文本的同时、或替代文本直接输出机器人动作**，将互联网语义先验迁移至物理控制。这一范式由五大非 VLA 先驱共同铺路（[§2.2, PDF 第 5 页](https://arxiv.org/pdf/2611.18372v2#page=5)）：
1. **RT-1**（2022.12，35M，~130k 实机轨迹）：证明**数据多样性比单纯数据规模更重要**；
2. **PaLM-E**（2023.03，562B）：将连续传感器编码注入大语言模型充当高层规划器，验证多任务混合的正迁移；
3. **Diffusion Policy**（2023.03）：将视觉运动控制建模为条件去噪过程以表达多模态动作分布，较前代平均提升 **46.9%**；
4. **ACT**（2023.04，ALOHA 双臂）：提出 **Action Chunking（动作分块）** 与条件变分自编码器（CVAE），仅靠 50 条演示学得精细双臂技能；
5. **Open X-Embodiment (OXE)**（2023.10）：汇集 21 家机构、22 种机器人本体的 **1M+ 条轨迹** 成为标准开源预训练语料。

### 3.2 核心数学形式化

#### （1）原文核心策略方程（【论文事实】Eq. (1)–(3)，[§2.1, §8, PDF 第 4–5, 21 页](https://arxiv.org/pdf/2611.18372v2#page=4)）

1. **标准条件动作块策略（Eq. 1）**：
$$\pi(A_t \mid o_t), \quad A_t = [a_t, a_{t+1}, \dots, a_{t+H-1}], \quad o_t = [I_t, \ell_t, q_t] \tag{1}$$
其中：
- $I_t \in \mathbb{R}^{N_c \times C \times H_{\text{img}} \times W_{\text{img}}}$ 为单目或多视角相机当前图像帧；
- $\ell_t$ 为自然语言任务指令（可选包含实时纠错或本体提示）；
- $q_t \in \mathbb{R}^{d_q}$ 为机器人本体感知状态（proprioception，如关节角、末端位姿、夹爪开合度）；
- $A_t \in \mathbb{R}^{H \times d_a}$ 为长度为 $H$ 的**动作块（Action Chunk）**，$d_a$ 为单步动作维度（例如单臂 7-DoF 末端增量位姿+夹爪，或 GR00T N1.7 的最高 132 维全身状态/动作空间，$H$ 从 16 扩至 40）。动作分块是现代操作 VLA 降低误差累积的标准配置，而多数导航 VLA 仍逐帧预测单步动作（$H=1$）。

2. **分层式策略因子分解（Eq. 2）**：
$$\pi(A_t \mid o_{0:t}) = \pi_{\text{low}}(A_t \mid I_t, q_t, z_t)\, \pi_{\text{high}}(z_t \mid I_{0:t}, \ell_t) \tag{2}$$
其中 $z_t$ 为显式可解释中间变量，可以是语言子任务（MemER、Hi Robot）、2D 末端路径（HAMSTER）、目标图像帧（Mobility VLA）或中层运动指令（NaVILA）。注意历史观测 $o_{0:t}$ 被隔离在低频高层 $\pi_{\text{high}}$ 中，低层 $\pi_{\text{low}}$ 仅依赖当前局部观测 $(I_t, q_t)$ 与 $z_t$。

3. **对比：世界动作模型（WAM）的联合分布目标（Eq. 3，[§8, PDF 第 21 页](https://arxiv.org/pdf/2611.18372v2#page=21)）**：
$$p\left(O_{t+1:t+k},\, A_t \mid o_t, \ell_t\right) \tag{3}$$
其中 $O_{t+1:t+k}$ 表示未来 $k$ 步的图像帧或其隐嵌入（Latent Embeddings）。相较于仅由动作监督驱动的 Eq. (1)，WAM 同时利用未来观测提供的物理动力学监督信号。

#### （2）四类主流动作头训练损失对比（【背景补充：标准形式化对照】）

> **说明**：原综述在 [§3.3 & Table 1 (PDF 第 7 页)](https://arxiv.org/pdf/2611.18372v2#page=7) 概念性地归纳了 7 类动作输出家族及其优缺点，未逐一写出损失公式。为便于工程实现对照，下面补充四种核心动作头的标准目标函数形式：

| 动作头家族 | 标准训练目标函数（背景补充） | 维度与采样特征 | 代表模型（论文表 1） |
| :--- | :--- | :--- | :--- |
| **离散 Token（分箱 / DCT 压缩）** | $\mathcal{L}_{\text{AR}} = -\sum_{m=1}^{M} \log p_\theta(y_m \mid y_{<m}, o_t)$ | 分箱法长度 $M = H \cdot d_a$；FAST 经 DCT+BPE 压缩使 $M \ll H \cdot d_a$，串行自回归解码 | RT-2, OpenVLA, FAST, SpatialVLA, VLA-0 |
| **扩散动作头（Diffusion）** | $\mathcal{L}_{\text{Diff}} = \mathbb{E}_{\tau, \epsilon}\left[\|\epsilon - \epsilon_\theta(A_t^{(\tau)}, \tau, h_t)\|_2^2\right]$ | $\tau \in [1, T]$ 为加噪步，$\epsilon \sim \mathcal{N}(0, I)$，$h_t$ 为 VLM 特征；迭代去噪表达多模态分布 | Octo, CogACT, RDT-1B, DexVLA, GR00T N1 |
| **流匹配专家（Flow Matching）** | $\mathcal{L}_{\text{FM}} = \mathbb{E}_{\tau \sim \mathcal{U}(0,1),\, A^0 \sim \mathcal{N}(0,I)}\left[\|v_\theta(A_t^{(\tau)}, \tau, h_t) - (A_t - A^0)\|_2^2\right]$ | 线性插值 $A_t^{(\tau)} = (1-\tau)A^0 + \tau A_t$；学习速度场，推理仅需少量 ODE 积分步，平滑高频 | π0, π0.5, SmolVLA, X-VLA, Qwen-VLA |
| **连续回归（Parallel L1）** | $\mathcal{L}_{\text{L1}} = \frac{1}{H \cdot d_a}\left\|\hat{A}_\theta(o_t) - A_t\right\|_1$ | 一次前向并行输出整个 $H \times d_a$ 矩阵，推理延迟最低，但单峰均值回归弱于多模态建模 | OpenVLA-OFT, VLA-Adapter, VLingNav |

---

## 4. 算法家族树形图与 7 轴全生命周期分类体系

### 4.1 自绘 7 轴算法家族树（静态图 + 离线交互版）

![VLA 全生命周期 7 轴算法家族树](./vla-survey-diagrams/01-vla-family-tree.svg)

> **交互探索**：打开 [**`01-vla-family-tree.html`**](./vla-survey-diagrams/01-vla-family-tree.html)，支持按生命周期三阶段过滤、输入模型名快速定位（如 `π0.7`、`FAST`、`MemER`、`RTC`）、点击任意分支查看论文依据，并一键切换至 **22 模型 × 7 轴完整矩阵（Table 3）**。

### 4.2 原论文全生命周期分类总图（Fig. 2）

![原文 Fig. 2：VLA 全生命周期七轴分类体系](./figures/vla/fig02_lifecycle_taxonomy.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 2, [PDF 第 5 页](https://arxiv.org/pdf/2611.18372v2#page=5)。*

### 4.3 七大设计轴逐一深拆（【论文事实】[§3.1–§3.8, PDF 第 5–13 页](https://arxiv.org/pdf/2611.18372v2#page=5)）

1. **轴 (a) 输入与记忆（Inputs and Memory，§3.1）**
   - **基础输入**：多相机图像 + 语言指令 +（操作任务中的）本体状态。
   - **扩展条件**：Hi Robot 接受开放式指令与实时人类口头纠错；π0.7 条件化于轨迹元数据与子目标图像；跨本体模型加入机器人/数据集/视角标识 Token 或软提示。
   - **记忆机制**：多数 VLA 为无记忆马尔可夫策略，因为直接喂入长历史不仅耗时，还易诱发模仿学习的**因果混淆（Causal Confusion）**——策略错把历史中的非因果视觉线索当成决策依据。为此，**MemER** 让高层 VLM 提名关键帧并经 1D 聚类压缩为情景记忆（支持数分钟长程操作）；**StreamVLN** 结合快滑动窗口与慢 3D 感知剪枝记忆，并复用 Transformer KV Cache 锁住延迟；**VLingNav** 维护视觉辅助语言记忆防重复探索；**NaVid** 直接将单目视频历史作为时空上下文。

2. **轴 (b) 系统架构（Architecture，§3.2，Fig. 3）**
   - 论文在 Shao et al. 的分类基础上，将**双系统（Dual-System）**独立为与**单体式（Monolithic）**、**分层式（Hierarchical）**并列的第三大架构范式（详见第 6 节详拆）。

3. **轴 (c) 动作输出（Action Output，§3.3，Table 1）**
   - 全综述最活跃的设计轴，分化为 **7 大家族**（详见表 1 与第 7.1 节演进链）。
   - **两条横切精进**：① **知识隔离（Knowledge Insulation, π0.5-KI）**——阻断新接入的未训练动作专家向预训练 VLM 骨干回传梯度，同时让骨干通过离散动作 Token 学习，避免破坏 VLM 的语义先验并加速训练；② **异步流匹配（AsyncVLA-FM）**——采用非均匀、上下文感知的去噪调度，并在执行前对低置信度动作 Token 进行自修正精炼（注：论文脚注 1 特别提醒 2025–2026 有两篇同名 *AsyncVLA*，分别指操作流匹配 `[52]` 与边缘导航系统 `[53]`；[PDF 第 7 页](https://arxiv.org/pdf/2611.18372v2#page=7)）。

4. **轴 (d) 中间预测（Intermediate Predictions，§3.4）**
   - **行动前文本推理**：ECoT（规划、子任务、运动、边界框、夹爪位置，绝对成功率 **+28%**）、π0.5（单网络内部文本子任务）、Gemini Robotics 1.5（自然语言思维与动作交错）、VLingNav（自适应 CoT，按需思考）。
   - **未来观测预测**：3D-VLA（目标图+点云）、GR-2（38M 视频生成预训练）、VLA-JEPA（预测未来隐嵌入以过滤无关像素细节，且预测模块不直接见未来帧）、π0.7（轻量世界模型生成子目标图）。

5. **轴 (e) 预训练数据（Pretraining Data，§3.5，Fig. 5）**
   - 呈现 5 层数据金字塔（从海量通用 Web VQA → 人类视频 → 仿真/生成轨迹 → 跨本体数据 → 稀缺目标机遥操作）+ 顶部回流的自主经验。
   - **5 种跨本体动作空间统一机制**：RDT-1B 物理可解释统一空间、X-VLA 每源可学习软提示、Qwen-VLA 本体感知文本提示、Gemini Robotics 1.5 的 Motion Transfer（论文未披露具体设计）、NavFoM 相机视角与时间标识 Token。
   - **Web 共训的真实作用**：在 π0.5 的消融实验中，**跨机器人与跨环境数据**对未见真实家居表现至关重要，而 **Web 数据主要帮助识别机器人语料之外的新物体，其对整体任务成功率的独立贡献并未达到统计显著**（[§3.5, PDF 第 8 页](https://arxiv.org/pdf/2611.18372v2#page=8)）。

6. **轴 (f) 后训练（Post-Training，§3.6）**
   - 从默认监督微调（SFT）与高效配方（OpenVLA-OFT、LoRA/量化），跨入大规模部署期强化学习（π*0.6 RECAP、VLingNav 在线 RL）及元数据条件化失败轨迹复用（π0.7）。

7. **轴 (g) 实时执行（Real-Time Execution，§3.7，Fig. 6，Table 2）**
   - 解决“几 Hz 推理模型驱动数十至百 Hz 物理机器人”的核心矛盾：动作分块（ACT/π0）、异步推理栈（SmolVLA）、零重训练实时分块修补（RTC）、云端-边缘拆分（AsyncVLA-Nav）与多频分层控制（MemER 1Hz/2Hz、GR00T N1 10Hz/120Hz）。

### 4.4 Table 3 纵横解剖：22 个核心模型在 7 轴上的分布规律（[§3.8, Table 3, PDF 第 10, 13 页](https://arxiv.org/pdf/2611.18372v2#page=13)）

**【论文事实】** 将 15 个操作 VLA 与 7 个导航 VLA 映射到 7 轴矩阵（Table 3）后，纵向与横向呈现高度清晰的研究热力图：
- **按列（轴）观察**：
  - **动作输出**与**预训练数据**是绝对内卷区：**22/22 全部差异化**；
  - **输入与记忆**有 **9/22** 做出独特扩展，其中**导航模型 7 席占 5 席**（导航强依赖历史轨迹与多视角）；
  - **中间预测**有 **10/22** 采用，但**仅 2 个（VLA-JEPA、π0.7）**真正预测未来观测；
  - **后训练**仍是蓝海：仅 **7/22** 在微调/RL 上做出独特设计。
- **按行（模型）观察**：设计复杂度沿时间累积——早期 RT-2 与 OpenVLA 仅在 4 个轴上发力，而 2026 年的 **π0.7 成为唯一在全部 7 个设计轴上均具备独特设计的模型**（元数据+子图输入、VLA+高层+世界模型架构、流匹配专家、世界模型子目标图预测、含失败轨迹与人视预训练、元数据条件后训练、边执行边生成下一子目标图）。

---

## 5. 发展时间泳道图与四大领域演进脉络

### 5.1 自绘四大赛道时间泳道图（2022.12–2026.10）

![VLA 四大赛道发展时间泳道图](./vla-survey-diagrams/02-vla-timeline-swimlane.svg)

> **交互回放**：打开 [**`02-vla-timeline-swimlane.html`**](./vla-survey-diagrams/02-vla-timeline-swimlane.html)，支持 **Play / Pause / Step / Reset** 按首次 arXiv 时间轴回放 36 组核心里程碑、按四大赛道过滤，点击任意节点即在右侧抽屉查看参数量、数据规模与论文出处。

### 5.2 原论文里程碑总览（Fig. 1）与覆盖机器人本体图谱（Fig. 4）

![原文 Fig. 1：四大赛道里程碑时间线](./figures/vla/fig01_milestones_timeline.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 1, [PDF 第 3 页](https://arxiv.org/pdf/2611.18372v2#page=3)。*

![原文 Fig. 4：综述涵盖的 8 类机器人本体构型](./figures/vla/fig04_robot_bodies.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 4, [PDF 第 9 页](https://arxiv.org/pdf/2611.18372v2#page=9)。涵盖操作端（单臂、双臂、移动操作器、人形）与移动端（轮式、四足、无人机、汽车）共 8 类本体。*

---

### 5.3 领域一：操作 VLA（Manipulation VLAs — 38 篇 VLA + 5 篇先驱，[§4, Table 4–5, Fig. 7, PDF 第 10–17 页](https://arxiv.org/pdf/2611.18372v2#page=10)）

![原文 Fig. 7：操作 VLA 数据量与参数量时间演化散点图](./figures/vla/fig07_manipulation_scaling.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 7, [PDF 第 17 页](https://arxiv.org/pdf/2611.18372v2#page=17)。左图仅含报告单一 episode 数的 16 篇文献（仅报小时数的 π0、LingBot-VLA 无法绘入）；右图涵盖报告参数量的 32 篇文献。*

**【论文事实】** 操作 VLA 的演进可清晰划分为四个阶段：
1. **2023 · 萌芽期**：**RT-2**（55B）确立“动作即文本 Token + Web VQA 共微调”范式；**RoboFlamingo** 证明开源 VLM 搭配轻量历史策略头即可在 CALVIN 上具备竞争力。
2. **2024 · 开源通才与流匹配破局**：**Octo**（93M，800k OXE）与 **OpenVLA**（7B，970k OXE，以 **7× 更小参数**击败 55B RT-2-X）引爆开源生态；**ECoT**、**TinyVLA**、**RDT-1B**、**LAPA**、**CogACT** 并行探索思维链、紧凑化、双臂扩散、隐动作与双系统；年末 **π0**（3.3B，PaliGemma + 流匹配专家 + ~10kh 多构型灵巧数据）奠定连续高频控制新范式。
3. **2025 · 效率分化、分层控制与实机 RL**：
   - *动作与微调提速*：**FAST**（DCT 压缩 5× 提速）、**OpenVLA-OFT**（LIBERO 97.1%、26× 吞吐）；
   - *工业级开放世界与双系统*：**GR00T N1**（2.2B 开源双系统人形）、**Gemini Robotics**、**π0.5**（未见真实家庭端到端清洁）、**π0.5-KI**（知识隔离）；
   - *轻量亚十亿族群崛起*：**SmolVLA**（0.45B，22.9k 社区 SO-100 轨迹，异步推理）、**VLA-Adapter**（0.5B，单消费 GPU 训 8 小时）、**X-VLA**（0.9B，每源软提示）、**VLA-0**（3B，零改动纯文本数字）；
   - *记忆与 RL 突破*：**MemER**（分钟级关键帧记忆）、**RTC**（零重训平滑分块）、**π*0.6**（RECAP 部署期离线 RL）。
4. **2026 · 可控性、规模化与跨域统一**：**LingBot-VLA** 将开源实机双臂数据推至 ~20k 小时（实证 3k→20k 持续增益）；**VLA-JEPA** 引入隐世界预训练；**SimVLA**（0.5B）以极简架构+标准配方追平远大于它的大模型，警示业界很多“架构创新”收益实则与训练配方混杂；**π0.7** 实现元数据+子图可控与零样本跨本体叠衣；**Qwen-VLA** 一体化统一操作、导航与轨迹预测。

#### 关键现象：“无纸化”代码迭代（以 NVIDIA GR00T N1–N1.7 为例，[Table 4, PDF 第 11, 14 页](https://arxiv.org/pdf/2611.18372v2#page=14)）
综述敏锐指出，最具影响力的部分开源 VLA 现已通过 GitHub Release Notes 而非学术论文快速演进。**GR00T 系列**中仅 N1 发布了技术报告，N1.5–N1.7 均无论文（非同行评审），其四代演进清晰折射出 2025–2026 工业界技术转向：

| 版本 | VLM 骨干 | 架构、动作空间与数据核心演化（Table 4 论文事实） |
| :--- | :--- | :--- |
| **GR00T N1** | Eagle-2 VLM | 2.2B 双系统（VLM + 流匹配 DiT）；人视 + 780k 仿真 + ~300k 生成神经轨迹 + 真机人形 |
| **GR00T N1.5** | Eagle 2.5（预训与微调全冻结） | 简化 MLP 适配器；新增 **FLARE 未来隐特征对齐**损失学习人视；DreamGen 轨迹；Fourier GR-1 语言遵循从 **46.6% 跃升至 93.3%** |
| **GR00T N1.6** | 内部 Cosmos-Reason-2B 变体（原生纵横比） | DiT 加倍至 32 层；移除适配器并**解冻 VLM 顶 4 层**；改为**状态相对动作块**；增补 YAM/Genie-1/Galaxea R1 Pro/Unitree G1 数据，总机器人数据达 **10k+ 小时** |
| **GR00T N1.7** | Cosmos-Reason2-2B (Qwen3-VL) | **3B 参数**；人机共享**相对末端动作空间**；预训练接入 **20k 小时 EgoScale 人类视频**；DiT 精简回 16 层；状态/动作维度 **29→132**，动作视界 **16→40**；ONNX/TensorRT 导出；**Apache-2.0 开源** |

---

### 5.4 领域二：导航 VLA（Navigation VLAs — 12 篇，[§5, Fig. 8, Table 6, PDF 第 16–19 页](https://arxiv.org/pdf/2611.18372v2#page=16)）

![原文 Fig. 8：导航 VLA 两条主血脉与分层系统演进图](./figures/vla/fig08_navigation_lineages.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 8, [PDF 第 19 页](https://arxiv.org/pdf/2611.18372v2#page=19)。*

**【论文事实】** 区别于大多数仅关注机械臂操作的综述，本文首次将导航 VLA 系统梳理为**两条平行血脉 + 一条分层分支**：
1. **血脉一 · 视觉导航基础模型（Berkeley 谱系：ViNT → NoMaD → LeLaN → OmniVLA → AsyncVLA）**
   - *共性特征*：以**真实机器人数据**为主、输出**航点（Waypoints）**、面向**边缘部署**。
   - *演化路径*：**ViNT**（23.06，100+h 跨 8 平台，可插拔目标编码器）→ **NoMaD**（23.10，目标掩码扩散统一探索与到达）→ **LeLaN**（24.10，用 VLM 自动标注 ~130h YouTube/步行野外视频）→ **OmniVLA**（25.09，~10k 小时数据，支持 2D 位姿/图像/语言全模态目标，本地 4090 上 3Hz 输出 8 步块）→ **AsyncVLA-Nav**（26.02，远程 4090 大 VLA + 车端 Jetson Orin 适配器，抗 **6 秒**通信延迟，人群中无碰撞到达率 **85%**，超最强基线 **40%**）。
2. **血脉二 · 基于视频 VLM 的视觉语言导航（NaVid → Uni-NaVid → NavFoM；并行独立工作 StreamVLN、VLingNav）**
   - *共性特征*：主要在 **Habitat 仿真**训练、输出**下一步离散/连续动作**、在 **R2R-CE / RxR-CE** 上评测，7–8B 模型通常部署在远程 RTX 4090 / A100 服务器。
   - *演化路径*：**NaVid**（24.02，仅凭单目 RGB 视频流实现无图无深度 VLN）→ **Uni-NaVid**（24.12，3.6M Habitat 样本一模四任务）→ **StreamVLN**（25.07，慢快上下文 + KV Cache 复用）→ **NavFoM**（25.09，8.02M 导航 + 4.76M QA，靠视角与时间 Token 覆盖四足/无人机/轮式/汽车）→ **VLingNav**（26.01，4.5M 样本含 Nav-AdaCoT-2.9M，自适应 CoT + 语言记忆 + 在线 RL，500 帧下每步 **<300ms** + ~100ms 网络）。
3. **分支三 · 分层式导航（将 VLM 移出高频控制环）**
   - **Mobility VLA**（24.07）：**零策略训练**，长上下文 VLM 在演示漫游视频中锁定目标帧，交给拓扑图控制器行驶；
   - **NaVILA**（24.12，8B，~1 FPS）：高层 VLM 输出中层自然语言指令，由 Unitree Go2 的 RL 步态控制器执行。

---

### 5.5 领域三：人形全身控制（Humanoid Whole-Body Control — 7 篇，[§6, Table 7, PDF 第 18–20 页](https://arxiv.org/pdf/2611.18372v2#page=18)）

**【论文事实】** 人形机器人的核心难点在于**动态平衡耦合**（腿、腰、臂协同运动）与**高质量遥操作数据极度稀缺**。LeVERB 指出，照搬“末端位姿/速度”固定接口会把人形限制在缓慢的准静态任务中。2025–2026 涌现出两大路线（Table 7）：

| 路线 | 代表工作 | 数据来源 | 核心创新与实证指标（论文 Table 7 & §6） |
| :--- | :--- | :--- | :--- |
| **分层式：VL 高层 + 学习型全身控制器** | **Humanoid-VLA** (25.02) | 人动+文本、第一视角视频、自生 QA | 语言-运动预对齐 + 视频参数高效微调接驳全身控制 |
| | **LeVERB** (25.06) | 17.1h 渲染合成 + 2.7h 纯语言 | 发射隐式“动词（Latent Verbs）”驱动 RL 全身控制器；150 项闭环任务达 **58.5%**（朴素分层基线的 **7.8×**） |
| | **SONIC** (25.11, *Science Robotics* 2026) | 700h 动捕（100M+ 帧，21k GPU 时） | 扩展控制器本身至 42M 参数，统一 Token 空间同时服务 VR 遥操作与 VLA（已进入 GR00T N1.7） |
| | **WholeBodyVLA** (25.12, ICLR 2026) | 无动作人视 + AgiBot X2 遥操作 | 隐动作 VLA + 专用移动操作 RL 策略；AgiBot X2 均分 **78.0%**（超 OpenVLA-OFT **+21.3pt**，超非 VLA 模块化基线 **+14pt**） |
| **端到端：语言直出关节动作** | **SENTINEL** (25.11, CVPR 2026) | 仿真追踪人类动作+文本 | 端到端流匹配直出关节动作 + 残差 RL 头，部署于 Unitree G1 |
| | **WOLF-VLA** (26.06) | **277h 最优控制**合成轨迹（6 任务族） | 以动力学可行最优控制替代人动数据，RH5 人形端到端训练 |
| | **HAF** (26.08) | 7 项实机任务演示 + 在线 RL | **不重训 VLA 权重**：将现有流匹配 VLA 适配为“腿→腰→臂”三阶段动作流，并在紧凑噪声子空间做谱隐空间 RL |

---

### 5.6 领域四：跨域合流（§7）与 VLA ↔ 世界动作模型（WAM）边界（[§8, Fig. 9, Table 8, PDF 第 20–23 页](https://arxiv.org/pdf/2611.18372v2#page=20)）

#### （1）操作与导航的早期合流（§7）
- **UniVLA**（25.05）在 DINOv2 空间学习任务中心隐动作，联合 OXE、GNM 导航与 Ego4D 训练，同时验证操作与 R2R；
- **Qwen-VLA**（26.05）将操作、导航与轨迹预测统一为单一预测问题，单模型达到 **LIBERO 97.9%** 与 **RxR 59.6%**，且消融表明多机器人混训无显著性能损失。
- 论文指出，合流的主要瓶颈正从**架构**转向**数据与评测**（目前操作与导航仍在不同基准上分别打分，缺乏同时考察移动与操作的统一评测）。

#### （2）VLA 与 WAM 的正面交锋与融合（§8）

![原文 Fig. 9：VLA 与世界动作模型（WAM）的起点对比](./figures/vla/fig09_vla_vs_wam_start.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 9, [PDF 第 21 页](https://arxiv.org/pdf/2611.18372v2#page=21)。*

| 对比维度（Table 8 论文事实） | 视觉-语言-动作模型（VLA） | 世界动作模型（WAM） |
| :--- | :--- | :--- |
| **预训练先验** | 互联网图文对预训练的 **VLM**（**理解优先 / Understanding-First**） | 大规模视频预训练的 **视频生成模型**（**动力学优先 / Dynamics-First**） |
| **核心监督信号** | 机器人动作（常与 VQA/Web 共训） | **未来帧或未来隐特征 + 机器人动作**（Eq. 3） |
| **输出内容** | 动作块（可选文本子任务/思维链） | 未来观测 + 动作块（部分还输出价值估计，如 Cosmos Policy） |
| **核心优势** | 指令遵循、开放语义泛化、逻辑推理 | 物理动力学建模、时间一致性、利用无动作视频、测试时规划 |
| **核心短板** | 物理动力学接地弱（仅靠动作标签学物理）；强依赖动作标注 | 语言语义理解与推理弱于 VLM；视频骨干算力极其昂贵 |
| **代表系统与 2026 突破** | RT-2, OpenVLA, π0, π0.5, GR00T N1, VLA-JEPA, π0.7 | **UniPi**, **VPP**(+18.6% CALVIN), **UVA**, **WorldVLA**, **Genie Envisioner**(GE-Sim), **Cosmos Policy**(LIBERO **98.5%**, RoboCasa **67.1%**), **DreamZero**(14B, 38×加速达 **7Hz**, 未见任务进度超顶尖 VLA **2×+**, 30 分钟玩耍数据适配新机), **LeWAM**(**0.4B** JEPA, RoboTwin 2.0 **92.3%**), **UniWAM**(加入物理推理器+人机共训对数线性规模律) |

**世界模型在机器人学习中的三大角色（[§8, PDF 第 22–23 页](https://arxiv.org/pdf/2611.18372v2#page=22)）**：① **策略主干**（WAM 路线）；② **数据生成器**（DreamGen 仅凭单任务遥操作合成神经轨迹，让人形习得 **22 种新行为**，GR00T N1 使用约 300k 条）；③ **神经仿真评测器**（Genie Envisioner 的 GE-Sim，但尚未完成与真机结果的相关性验证）。

---

## 6. 模型结构细节深度拆解与核心定量发现

### 6.1 自绘架构内核与 7 轴演进全景图

![VLA 架构内核对比与 7 轴工程优化演进链路](./vla-survey-diagrams/03-vla-arch-evolution.svg)

> **交互实验台**：打开 [**`03-vla-arch-evolution.html`**](./vla-survey-diagrams/03-vla-arch-evolution.html)，可在上半部分交互切换 **Monolithic / Dual-System / Hierarchical / Chunking (Sync vs Async vs RTC)** 的动态数据流，并在下半部分使用 **Play / Pause / Step / Reset** 逐轴审视 7 条工程优化演进链路。

### 6.2 三种核心架构范式深度剖析（原文 Fig. 3）

![原文 Fig. 3：三种核心架构范式](./figures/vla/fig03_three_architectural_patterns.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 3, [PDF 第 6 页](https://arxiv.org/pdf/2611.18372v2#page=6)。*

1. **单体式（Monolithic）**：单一网络将多模态观测直接映射至动作块。论文特别澄清了一个极易混淆的分类界线：**π0 属于单体式而非双系统**——尽管 π0 的流匹配动作专家拥有独立权重，但它仍位于同一个 Transformer 内部，并在**每一层**与 VLM Token 进行注意力交互；而双系统只在网络间传递压缩隐特征（[§3.2, PDF 第 6 页](https://arxiv.org/pdf/2611.18372v2#page=6)）。
2. **双系统（Dual-System）**：慢速 System 2（VLM 语义推理器）与快速 System 1（DiT 扩散/流匹配动作模块）经由隐特征耦合且**联合训练**（代表：GR00T N1、CogACT、Gemini Robotics）。优势在于允许大 VLM（~10Hz）与高频动作模块（~120Hz）以悬殊频率运行而不牺牲联合优化。
3. **分层式（Hierarchical）**：高层 VLM 输出**显式可解释中间量 $z_t$**，交由**独立训练**的低层策略执行（代表：Hi Robot、HAMSTER、MolmoAct、MemER、Mobility VLA、NaVILA）。其工程红利有三：① 可直接接入人类在线纠错或编辑轨迹（MolmoAct 可编辑轨迹迹线）；② 高层可使用极低成本的域外数据训练（HAMSTER 2D 路径）；③ 将长程记忆和慢推理安全移出高频控制闭环。

### 6.3 五层训练数据金字塔（原文 Fig. 5）

![原文 Fig. 5：VLA 五层训练数据金字塔](./figures/vla/fig05_training_data_pyramid.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 5, [PDF 第 10 页](https://arxiv.org/pdf/2611.18372v2#page=10)。*

由底至顶，数据呈现“丰富但通用 → 稀缺但目标机专用”的倒金字塔结构，顶端则叠加了 2025–2026 最具突破性的**自主运行回流层（Autonomous Rollouts, Failures & Corrections）**：
- **底层（Web 图文）**：RT-2、π0.5、MolmoAct（2M 样本）、NaVid（763k 样本）；
- **二层（人类与网络视频）**：GR-2（38M 片段）、SSv2（220k，LAPA/VLA-JEPA）、Ego4D（UniVLA）、YouTube 漫游（LeLaN）、**20k 小时 EgoScale（GR00T N1.7）**；
- **三层（仿真与视频生成轨迹）**：GR00T N1（780k 仿真 + ~300k 生成）、**Qwen-VLA（7.2M 仿真）**、DreamGen、RoboTwin 2.0；
- **四层（跨本体机器人数据）**：OXE（1M+ 轨迹，22 本体）、X-VLA（290k：DROID + RoboMIND + AgiBot World）；
- **顶层（目标机遥操作 + 自主回流）**：π0（~10kh，7 构型）、LingBot-VLA（~20kh，9 双臂）、任务微调（~50 demos/task）+ π*0.6 / π0.7 自主失败与纠错回流。

### 6.4 动作分块实时执行机制深度解析（原文 Fig. 6 & Table 2）

![原文 Fig. 6：同步、异步与实时分块（RTC）执行时序对比](./figures/vla/fig06_action_chunk_execution.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 6, [PDF 第 11 页](https://arxiv.org/pdf/2611.18372v2#page=11)。*

- **同步分块（Fig. 6a）**：执行完 Chunk 1 后机械臂被迫停止等待 Chunk 2 推理完毕，每个块边界产生明显顿挫。
- **简单异步（Fig. 6b，SmolVLA / AsyncVLA-Nav）**：在执行 Chunk 1 时后台异步计算 Chunk 2，消除了停顿；但若环境变化导致 Chunk 2 规划出不同动作模态，切换瞬间机械臂会发生剧烈跳变（Jerky Movement）。
- **实时分块修补（Real-Time Chunking, RTC, Fig. 6c，NeurIPS 2025）**：在推理 Chunk 2 期间，机器人继续执行 Chunk 1 的尾部动作（图中斜线区）——这部分动作已承诺执行、物理上不可撤销。RTC 将该前缀**冻结固定**，在扩散/流匹配去噪过程中以 Chunk 1 剩余部分为引导对 Chunk 2 其余动作进行**条件修补（Inpainting）**，从而在**完全不重新训练模型**的前提下彻底消除停顿与块间跳变。

#### 核心硬件与推理速度实测表（Table 2 精选整理，[PDF 第 12 页](https://arxiv.org/pdf/2611.18372v2#page=12)）

> **【论文事实提醒】** 各论文报告的速率单位互不相同（吞吐量、单块延迟、FPS、有效控制频率）且 GPU 型号各异，**不可直接横向排序**。

| 模型 | 参数量 | 论文报告的推理速度 | 实测硬件平台 |
| :--- | :--- | :--- | :--- |
| **RT-2** | 55B (5B) | 1–3Hz（5B 约 5Hz） | 云端多 TPU（网络调用） |
| **OpenVLA** | 7B | ~6Hz（bf16 占 15GB） | 单张 RTX 4090 |
| **TinyVLA** | 1B | 14ms / 动作预测（对比 OpenVLA-7B: 292ms） | 单张 A6000 |
| **π0** | 3.3B | 板载 73ms / 块，离机 86ms / 块；控制最高 50Hz | 单张 RTX 4090（移动机经 Wi-Fi） |
| **OpenVLA-OFT** | 7B | 71.4Hz 吞吐，0.11s 延迟（LIBERO）；实机双臂 25Hz | 单张 A100 |
| **GR00T N1*** | 2.2B | 63.9ms / 16 步块；VLM 10Hz，动作 120Hz | 单张 L40 |
| **Gemini Robotics*** | 未披露 | 端到端 ~250ms；有效控制 50Hz | 云端骨干（<160ms）+ 机载解码器 |
| **SmolVLA*** | 0.45B | 未报具体值；异步推理栈 | 面向消费级 GPU 与 CPU |
| **VLA-Adapter** | 0.5B | 219.2Hz 吞吐，0.04s 延迟（LIBERO） | H100 |
| **VLA-0*** | 3B | 4Hz | 单张 RTX 5090 桌面机 |
| **NaVILA** | 8B | ~1 FPS | 单张 RTX 4090 |
| **OmniVLA** | 7B | 8 步动作块 @ 3Hz | 本地单张 RTX 4090 PC |
| **VLingNav** | 7B 基座 | 500 帧下 <300ms / 步 + ~100ms 网络 | 远程 RTX 4090 服务器 |
| **AsyncVLA (Nav)*** | 未披露 | 3Hz 控制；**可容忍 6 秒延迟** | 远程 RTX 4090 + 车端 **Jetson Orin** |

**Table 2 暴露的三大行业真相（[§3.7, PDF 第 9–10 页](https://arxiv.org/pdf/2611.18372v2#page=9)）**：① **几乎零全量端侧部署**——所有具名硬件的完整 VLA 均依赖桌面或数据中心 GPU/云 TPU，嵌入式芯片（Jetson Orin）仅用于拆分系统的边缘适配器；② 7–8B 视频导航 VLM 普遍经网络远程托管在 4090/A100 上；③ 缺乏统一延迟基准（**VLA-Perf** 正试图以解析延迟模型填补此空白）。

---

## 7. 核心算法 7 轴工程优化演进脉络（Bottleneck → Fix → Gain → Tradeoff）

> **【论文事实 + 工程脉络综合】** 以下 7 条演进链严格锚定综述正文实证数据，完整还原每一项核心技术为何出现、如何解决瓶颈、带来何种实证收益，以及又引入了什么新代价：

### 链路 ① 动作表示：Binning → FAST → Diffusion / Flow Matching → Parallel L1 (OFT)
- **Bottleneck（痛点）**：RT-2 与 OpenVLA 将连续动作逐维离散分箱，在高频（50Hz）灵巧多自由度控制下 Token 极长、自回归解码极慢且量化损失严重（[Table 1, PDF 第 7 页](https://arxiv.org/pdf/2611.18372v2#page=7)）。
- **Modification（改进）**：① 频域压缩路线：**FAST** 用 DCT 压缩动作块、**SpatialVLA** 用自适应动作网格；② 连续生成路线：**Octo/CogACT/RDT-1B/GR00T N1** 引入扩散头，**π0/π0.5/SmolVLA/X-VLA** 升级为更少步数的流匹配专家；③ 极速微调路线：**OpenVLA-OFT** 与 **VLA-Adapter** 改用并行解码 + 连续 L1 回归；④ 横切保护：**π0.5-KI** 知识隔离防梯度污染 VLM，**AsyncVLA-FM** 异步流匹配按置信度精修。
- **Gain（实证收益）**：FAST 使自回归训练提速高达 **5×** 并追平扩散模型；π0 达 **50Hz** 平滑灵巧控制；OpenVLA-OFT 在 LIBERO 上从 **76.5% 跃升至 97.1%** 且吞吐暴增 **26×**（71.4Hz）；VLA-Adapter 在 H100 上达 **219.2Hz**。
- **New Tradeoff（新权衡）**：外挂连续动作专家易侵蚀预训练 VLM 的语言语义（需配合知识隔离）；扩散/流匹配引入迭代采样开销；连续 L1 回归虽最快，但单峰特性使其仅适合窄域微调，难以表征多模态动作分布。

### 链路 ② 推理延迟与实时执行：Monolithic Sync → Dual-System → AsyncVLA / SmolVLA → RTC
- **Bottleneck（痛点）**：7B–55B 单体模型推理仅 **1–6Hz**，同步分块执行造成机械臂周期性停顿；导航端侧算力更是无法承载 7–8B 视频 VLM（[§3.7, Table 2, PDF 第 9–12 页](https://arxiv.org/pdf/2611.18372v2#page=9)）。
- **Modification（改进）**：① 架构异频解耦：**GR00T N1** 双系统（VLM 10Hz / 动作 120Hz）、**MemER** 分层（1Hz / 2Hz）；② 异步与云边拆分：**SmolVLA** 异步推理栈、**AsyncVLA-Nav** 远程 4090 + 车端 Jetson Orin；③ 平滑接轨：**RTC** 冻结推理期已承诺尾部动作并对下一块做条件修补。
- **Gain（实证收益）**：**RTC 零重训练**即可消除同步停顿与异步切块抖动；**AsyncVLA-Nav** 容忍高达 **6 秒**网络延迟，在行人场景达 **85%** 无碰撞到达率（较最强基线 **+40%**）；亚十亿新族群可在消费级 GPU 甚至 CPU 运行。
- **New Tradeoff（新权衡）**：朴素异步在重规划时易产生动作跳变；全量泛化大模型仍强依赖桌面/数据中心 GPU，如何借量化/蒸馏无损下沉至嵌入式端侧仍是开放难题（§10.3）。

### 链路 ③ 视觉空间与长程记忆：单帧 RGB → 3D/深度编码 → MemER / StreamVLN 压缩时序记忆
- **Bottleneck（痛点）**：默认单步 RGB 观测缺乏 3D 几何感知且完全失忆（马尔可夫假设）；但直接输入原始长视频会导致显存/延迟暴涨，且极易引发**因果混淆（Causal Confusion）**（[§3.1, PDF 第 6 页](https://arxiv.org/pdf/2611.18372v2#page=6)）。
- **Modification（改进）**：① 空间感知增强：**SpatialVLA** 引入 Ego3D 位置编码、**MolmoAct** 引入深度 Token 与空间迹线、**3D-VLA** 引入 3D 点云；② 压缩记忆设计：**MemER** 关键帧提名 + 1D 聚类情景记忆、**StreamVLN** 慢快 3D 剪枝记忆 + KV Cache 复用、**VLingNav** 视觉辅助语言记忆。 *(注：原综述聚焦视觉、深度/3D、语言与本体感知，未对触觉传感模态做独立定量评测。)*
- **Gain（实证收益）**：MemER 支撑需要**数分钟回溯**的长程操作任务；StreamVLN 用 KV 复用锁住流式延迟；VLingNav 防止室内导航反复绕回已探索区域。
- **New Tradeoff（新权衡）**：Table 3 中仅少数操作模型采用记忆；现有记忆止步于“分钟级”，尚无法扩展至**小时级空间地图 + 情景记忆联合架构**（§10.1）。

### 链路 ④ 中间推理：直接映射 → ECoT / 子任务 → 自适应 CoT / 隐未来表征
- **Bottleneck（痛点）**：观测到动作的端到端黑盒映射在长程多步骤、开放式口头指令及突发纠错场景下泛化力弱且不可控（[§3.4, PDF 第 8 页](https://arxiv.org/pdf/2611.18372v2#page=8)）。
- **Modification（改进）**：**ECoT** 输出显式规划/子任务/边界框/夹爪坐标；**π0.5** 单网络内部先预测文本子任务；**Gemini Robotics 1.5** 交错语言思考与动作；**VLingNav** 引入自适应 CoT 仅在需要时思考；**HAMSTER / MolmoAct** 输出可解释 2D/空间轨迹；**VLA-JEPA / π0.7** 转向未来隐嵌入与子目标图。
- **Gain（实证收益）**：ECoT 在**零新增机器人数据**条件下将 OpenVLA 绝对成功率大幅推升 **+28%**；π0.5 攻克从未见过真实家居的端到端长程清洁。
- **New Tradeoff（新权衡）**：自回归生成冗长思维链会显著拉高单步延迟，必须在推理收益与控制频率之间做自适应触发（VLingNav）或分层异频隔离（Hi Robot/MemER）。

### 链路 ⑤ 训练数据扩展：单机遥操作 → OXE 跨本体 → 人类视频 / 仿真 / 神经轨迹共训
- **Bottleneck（痛点）**：目标机遥操作极其昂贵（特别是双臂与人形），且跨实验室数据的本体结构、相机布局、动作空间高度异构（[§3.5, §6, PDF 第 8, 18 页](https://arxiv.org/pdf/2611.18372v2#page=8)）。
- **Modification（改进）**：从 **OXE**（1M+ 轨迹）演进到万小时实机（π0 ~10kh、LingBot-VLA ~20kh），全面吸纳人类第一视角视频（**GR00T N1.7 20kh EgoScale**、GR-2 38M、Ego4D、LeLaN）、海量仿真（**Qwen-VLA 7.2M**、GR00T N1 780k）与视频生成的神经轨迹（DreamGen / GR00T N1 ~300k），并配以软提示（X-VLA）、统一物理空间（RDT-1B）或本体文本提示（Qwen-VLA）。
- **Gain（实证收益）**：LingBot-VLA 验证 3k→20k 小时持续稳定增益；Qwen-VLA 证明多构型混训无显著负迁移；DreamGen 仅凭单任务遥操作即拓展出 **22 种新行为**。
- **New Tradeoff（新权衡）**：跨源配比仍依赖启发式经验（如 π0 按 $n^{0.43}$ 加权或后期手动丢弃 DROID）；Web VQA 共训对整体成功率增益有限；行业数据计量单位严重不统一（§10.2, §10.4）。

### 链路 ⑥ 后训练范式突破：纯 SFT → OFT 配方 → 部署期 RL（π*0.6 / VLingNav）与元数据条件化（π0.7）
- **Bottleneck（痛点）**：纯监督模仿学习受限于示教专家的水平上限，且部署过程中产生的失败与次优自主运行数据被白白丢弃或混入训练反而拉低性能（[§3.6, §10.2, PDF 第 9, 25 页](https://arxiv.org/pdf/2611.18372v2#page=9)）。
- **Modification（改进）**：**OpenVLA-OFT** 确立高效 SFT 配方；**π*0.6 (RECAP)** 结合示教、自主 rollout 与人类纠错训练价值函数与优势条件离线 RL 策略；**VLingNav** 引入专家引导在线 RL；**π0.7** 通过轨迹元数据条件化把失败与低质轨迹转化为可控信号；**HAF** 在冻结 VLA 权重下做谱隐空间 RL。
- **Gain（实证收益）**：RECAP 在叠衣、做浓缩咖啡、装盒中最难任务上使**吞吐翻倍以上、失败率约减半**；π0.7 做到让低质量数据改善而非损害策略。
- **New Tradeoff（新权衡）**：22 个核心模型中仅 7 个有独特后训练；RECAP 仍高度依赖人类专家在环介入，无人工监督的真机安全自主试错尚未规模化实现。

### 链路 ⑦ 向世界动作模型（WAM）演进：纯动作监督 VLA → 隐/视频未来联合预测
- **Bottleneck（痛点）**：纯动作监督的 VLA 缺乏显式物理动力学先验，依赖大量动作标注且在视角/位置扰动下极易崩溃（[§8, §9, PDF 第 21–23 页](https://arxiv.org/pdf/2611.18372v2#page=21)）。
- **Modification（改进）**：VLA 侧通过 **VLA-JEPA**（隐空间未来预测）与 **π0.7**（子目标图世界模型）引入动力学信号；WAM 侧通过 **Cosmos Policy**（视频隐帧写入动作+未来态+价值）、**DreamZero**（14B 自回归流匹配视频+动作，每块后用真实帧替换预测帧防漂移）、**LeWAM**（0.4B JEPA 轻量替代视频扩散）与 **UniWAM**（融合“物理推理器”）双向靠拢。
- **Gain（实证收益）**：DreamZero（38× 加速至 7Hz）在未见任务上进度超顶尖 VLA **2 倍以上**，30 分钟玩耍数据适配新机；Cosmos Policy 达 **98.5% LIBERO** 且支持测试时规划；LeWAM 仅 **0.4B** 可训参数即达 RoboTwin 2.0 **92.3%**。
- **New Tradeoff（新权衡）**：视频扩散骨干算力极其高昂，且 WAM 的语言/语义推理天然弱于 VLM；未来预测的算力投入在哪些任务上真正划算，目前严重缺乏严格控制变量的对比实验（§10.1）。

---

## 8. 评测体系、5 阶 Benchmark 阶梯与实验证据分析

### 8.1 原文 5 阶评测阶梯（Fig. 10）

![原文 Fig. 10：从标准仿真到分布式真机的 5 阶 VLA 评测阶梯](./figures/vla/fig10_evaluation_levels.png)
*原图来源：Kadam & Parsa, arXiv:2611.18372v2, Fig. 10, [PDF 第 24 页](https://arxiv.org/pdf/2611.18372v2#page=24)。*

### 8.2 当前评测的三大系统性失效（【论文事实】[§9, PDF 第 23 页](https://arxiv.org/pdf/2611.18372v2#page=23)）

1. **基准天花板饱和（Saturation）**：LIBERO 已沦为过拟合温床——OpenVLA-OFT **97.1%**、Qwen-VLA **97.9%**、X-VLA **~98%**、SimVLA **98.6%**。更尖锐的是，**VLA-0、VLA-Adapter 与 SimVLA 在完全不做任何机器人预训练的前提下就达到了上述高分**，意味着标准 LIBERO 已彻底丧失检验“大规模机器人预训练价值”的区分度。
2. **严重记忆化与脆弱性（Memorisation & Brittleness）**：
   - **LIBERO-PRO**：在标准 LIBERO 上均超 **90%** 的 OpenVLA 与 π0，仅把物体从训练位置轻微移动后，成功率便**骤降至 0%**（π0.5 相对抗造，但也仅在一个任务套件上保持 **38%**）；
   - **LIBERO-Plus**：在 7 类扰动下测试 OpenVLA-OFT、π0 等模型，仅改变相机视角或机械臂初始位姿，成功率便从 **~95% 断崖式跌至 <30%**，且大量模型实际上几乎忽略了语言指令。
3. **混杂变量导致无法归因（Confounded Comparisons）**：不同论文往往把架构改动、骨干更换、训练数据与超参配方打包发布，导致收益归因模糊（SimVLA 用 0.5B 极简基线+统一配方戳破了这一问题）。

### 8.3 五阶公平评测协议与主流 Benchmark 全览（Table 9 & Fig. 10，[PDF 第 23–24 页](https://arxiv.org/pdf/2611.18372v2#page=23)）

| 评测层级（由廉价可复现 → 逼近真实部署） | 代表基准 / 平台 | 核心机制与论文核验结论 |
| :--- | :--- | :--- |
| **L1 · 标准仿真** | **LIBERO** (NeurIPS 23)、**CALVIN** (RA-L 22)、**RoboCasa** (RSS 24)、**VLABench** (ICCV 25)、**R2R-CE / RxR-CE** (ECCV 20) | 成本最低、最普及，但 LIBERO 已近饱和（97–98.6%），不可单独作为泛化凭证 |
| **L2 · 鲁棒性扰动测试** | **LIBERO-PRO**、**LIBERO-Plus** (CVPR 26)、**RoboTwin 2.0** (ICML 26) | 系统扰动位置/视角/光照/背景/桌面高度/指令；暴露出 >90% 模型暴跌至 0% 的记忆化缺陷 |
| **L3 · 真机相关性校验仿真** | **SimplerEnv** (CoRL 24) | 精细校准 Google Robot 与 WidowX 仿真复刻的控制动力学与外观，与真机表现强相关（目前仅覆盖 2 套平台） |
| **L4 · 自动化真机评测** | **AutoEval** (CoRL 25) | 队列化远程任务、自动成功检测与自动场景复位，可 24 小时不间断真机评测，得分与人工评测高度一致（WidowX 场景开源） |
| **L5 · 分布式多机构盲测真机** | **RoboArena** (CoRL 25)；实景家庭盲测（如 π0.5 未见家庭） | 横跨 **7 家机构**、统一 DROID 平台开展 **600+ 组配对盲测**，排序准确度超越单一中心实验室 |
| **横切基线与效率维度** | **SimVLA**（受控基线与统一配方）· **VLA-Perf**（解析延迟模型）· **数据透明清单** | 任何层级的对比都应与同数据/同配方受控基线对齐，并同步报告延迟与训练数据量 |

---

## 9. 开放挑战、局限性、工程落地选型指南与术语表

### 9.1 六大开放挑战与研究问题（【论文事实】[§10, PDF 第 25–26 页](https://arxiv.org/pdf/2611.18372v2#page=25)）

1. **超越分钟级的长程记忆（§10.1）**：如何从分钟级扩展至小时级，并融合“去过哪里的空间地图”与“做过什么的情景记忆”？
2. **VLA 内置世界模型的性价比（§10.1）**：哪些任务中“预测未来”能值回算力与延迟代价？如何用真机数据校验视频生成器和神经仿真器（GE-Sim / DreamGen Bench）？
3. **从经验配比走向原则化数据混合（§10.2）**：如何定量刻画不同数据源分别塑造哪种能力，而不是盲目堆砌总小时数？
4. **低人工监督的安全部署期 RL（§10.2）**：如何摆脱 RECAP 对人类专家介入的依赖，让 VLA 跨任务跨本体安全地从自主试错中进化？
5. **人形全身数据与敏捷接触控制（§10.2）**：如何融合最优控制、人类动捕与少量真机遥操作，实现真实人形的敏捷接触式全身控制？
6. **端侧压缩（§10.3）、移动操作统一评测（§10.4）与行业报告规范（§10.4）**：论文呼吁所有 VLA 论文至少统一披露 **6 项必报元数据**——各阶段机器人 episodes 与小时数、非机器人数据占比、本体种类数、推理总参数量、以及具名硬件上的单动作块延迟。

### 9.2 工程落地选型指南（【论文事实 + 工程启示】源自 Appendix A & Table 10，[PDF 第 40–41 页](https://arxiv.org/pdf/2611.18372v2#page=40)）

#### （1）常见场景首选起点（Table 10）

| 你的工程场景 | 推荐首选起点 | 核心依据（Appendix A.1） |
| :--- | :--- | :--- |
| **单张消费级 GPU + 低成本机械臂** | **SmolVLA** | 0.45B 参数、单卡可训、基于社区 SO-100 预训练、自带异步推理栈 |
| **针对单台机器人/特定任务集微调开源 VLA** | **OpenVLA-OFT 配方** | 并行解码+分块+连续动作+L1 损失，LIBERO 76.5%→97.1%，吞吐 26× |
| **灵巧、双臂或高频连续控制（25–50Hz）** | **流匹配动作专家（如 π0 路线）** | 平滑高速动作块，前沿默认选择；加挂新专家时配合 **Knowledge Insulation** |
| **少样本仿真基准快速验证** | **VLA-Adapter** 或 **VLA-0** | 无需机器人预训练即在 LIBERO 表现优异（但切记补做扰动与真机验证） |
| **人形机器人全身控制** | **GR00T N1–N1.7** 或 **VLA + 学习型全身控制器** | 开源权重与人形数据（N1.7 Apache-2.0）；多数方案依赖独立全身控制器 |
| **机载算力受限的真机导航** | **视觉导航基础模型（ViNT / NoMaD / OmniVLA）** | 实机数据训练、航点输出、原生面向边缘端部署 |
| **复杂语言指令导航（VLN）** | **视频 VLM 导航（NaVid / StreamVLN / NavFoM）** | 针对 R2R-CE/RxR-CE 构建，7–8B 模型通常部署于远程 GPU |
| **需要数分钟跨步记忆的长程任务** | **分层记忆架构（如 MemER）** | 将关键帧情景记忆保留在快速控制环之外 |

#### （2）全生命周期默认决策清单（Appendix A.2–A.5 提炼）
- **输入与记忆**：先从“当前多视角图像 + 语言 + 本体状态”起步；**非必要不加长历史**，确需记忆时务必做压缩（关键帧聚类或慢快 KV 裁剪）。
- **架构选择**：默认**单体式**起步；需要可解释子任务、现场口头纠错、分钟级记忆或廉价域外数据时切**分层式**；需要大 VLM 与超高速控制并存时选**双系统**。
- **动作与推理**：优先预测**动作块**而非单步；灵巧/多模态选流匹配或扩散，极致速度窄域选连续 L1，纯自回归选 FAST，无动作视频预训选隐动作；长程与开放指令加入 CoT/子任务推理。
- **数据与后训练**：**多样性优先于体量**；混训多机器人务必显式注入本体标识；**保留所有失败与自主轨迹**（用元数据/优势条件化变废为宝）；新任务通常 **~50 条示教**即可 SFT 起步，仅在具备安全大量自主试错条件时升级部署期 RL。
- **部署与评测**：先在目标硬件实测单块延迟；推理慢于控制周期时优先采用**异步执行**或**零重训练 RTC**，高网络延迟场景采用 **AsyncVLA 云边拆分**；评测严禁只报 LIBERO，至少组合 **扰动集（LIBERO-PRO/Plus）+ SimplerEnv + 受控基线 + 延迟/数据清单**。

### 9.3 高频 FAQ 与核心术语表（精选自 Appendix B Table 11，[PDF 第 42–44 页](https://arxiv.org/pdf/2611.18372v2#page=42)）

- **Q1：为什么吞吐量（Throughput）高不等于控制延迟（Latency）低？**
  **答**：动作分块（Action Chunking）一次预测 $H$ 步，把每秒产出动作数（Throughput）拉高了 $H$ 倍，但观测到来至首步动作生效的端到端等待时间（Latency）并未缩短（Table 11, PDF 第 43 页）。
- **Q2：π0 有独立权重的动作专家，为什么综述仍把它归为“单体式”而非“双系统”？**
  **答**：判断标准在于信息耦合深度——π0 的动作专家与 VLM 共处同一 Transformer 且在每一层相互注意力交互；双系统（如 GR00T N1、CogACT）则是两个独立网络之间仅通过压缩隐特征连接（§3.2, PDF 第 6 页）。
- **Q3：为什么“两篇 AsyncVLA”经常让人混淆？**
  **答**：论文脚注 1（PDF 第 7 页）明确辨析：2025.11 的 `AsyncVLA` `[52]` 是操作领域的**异步流匹配调度算法**；2026.02 的 `AsyncVLA` `[53]` 则是 Berkeley 团队的**远程 VLA + 车端 Orin 边缘异步导航系统**，两者毫无隶属关系。

| 术语（English） | 简明释义（Appendix B Table 11） |
| :--- | :--- |
| **Action Chunk** | 单次前向预测并在下次查询前连续执行的一小段未来动作序列 |
| **FAST** | 先对动作块做离散余弦变换（DCT）压缩再编码为 Token 的高效动作分词器 |
| **Flow Matching** | 扩散模型的近亲，学习将噪声直接映射至动作的速度场，通常需要更少采样步 |
| **Knowledge Insulation** | 阻断新接入动作专家流向 VLM 主干的梯度，保护预训练语言视觉知识 |
| **Latent Actions** | 从无动作标签视频中学习的类动作隐编码，后续经小解码器映射到真机动作 |
| **JEPA** | 联合嵌入预测架构：预测未来/掩码输入的隐嵌入而非像素，过滤无关视觉细节 |
| **Neural Trajectories** | 由视频世界模型合成而非真机采集的机器人训练轨迹（如 DreamGen / GR00T） |
| **Advantage Conditioning** | 告知策略某动作/轨迹比平均水平优多少，使失败与自主轨迹可用于 RL 训练（π*0.6） |
| **Real-Time Chunking (RTC)** | 异步推理中冻结即将执行动作并修补新块其余部分，实现平滑无停顿衔接 |
| **VLN-CE** | 连续环境中的视觉-语言导航，输出低层连续移动而非导航图节点间瞬移 |

---

## 10. 原文图表全索引（Fig. 1–10 + Table 1–11）与参考文献

### 10.1 原文 10 张插图索引

| 原图编号 | 主题 | 原文页码 | 本地高清裁剪图 |
| :--- | :--- | :--- | :--- |
| **Fig. 1** | 四大赛道里程碑时间线（2022–2026） | [PDF 第 3 页](https://arxiv.org/pdf/2611.18372v2#page=3) | [`fig01_milestones_timeline.png`](./figures/vla/fig01_milestones_timeline.png) |
| **Fig. 2** | 7 轴全生命周期分类总图（含部署回流环） | [PDF 第 5 页](https://arxiv.org/pdf/2611.18372v2#page=5) | [`fig02_lifecycle_taxonomy.png`](./figures/vla/fig02_lifecycle_taxonomy.png) |
| **Fig. 3** | Monolithic / Dual-System / Hierarchical 三种架构 | [PDF 第 6 页](https://arxiv.org/pdf/2611.18372v2#page=6) | [`fig03_three_architectural_patterns.png`](./figures/vla/fig03_three_architectural_patterns.png) |
| **Fig. 4** | 操作端与移动端 8 类机器人本体图谱 | [PDF 第 9 页](https://arxiv.org/pdf/2611.18372v2#page=9) | [`fig04_robot_bodies.png`](./figures/vla/fig04_robot_bodies.png) |
| **Fig. 5** | 5 层训练数据金字塔与自主回流层 | [PDF 第 10 页](https://arxiv.org/pdf/2611.18372v2#page=10) | [`fig05_training_data_pyramid.png`](./figures/vla/fig05_training_data_pyramid.png) |
| **Fig. 6** | Synchronous vs Asynchronous vs RTC 执行时序 | [PDF 第 11 页](https://arxiv.org/pdf/2611.18372v2#page=11) | [`fig06_action_chunk_execution.png`](./figures/vla/fig06_action_chunk_execution.png) |
| **Fig. 7** | 操作 VLA 训练数据量（16 篇）与参数量（32 篇）散点图 | [PDF 第 17 页](https://arxiv.org/pdf/2611.18372v2#page=17) | [`fig07_manipulation_scaling.png`](./figures/vla/fig07_manipulation_scaling.png) |
| **Fig. 8** | 导航 VLA 双血脉（视觉导航 vs 视频 VLM）与分层系谱 | [PDF 第 19 页](https://arxiv.org/pdf/2611.18372v2#page=19) | [`fig08_navigation_lineages.png`](./figures/vla/fig08_navigation_lineages.png) |
| **Fig. 9** | VLA 与 WAM 的起点与监督结构对比 | [PDF 第 21 页](https://arxiv.org/pdf/2611.18372v2#page=21) | [`fig09_vla_vs_wam_start.png`](./figures/vla/fig09_vla_vs_wam_start.png) |
| **Fig. 10** | 从标准仿真到分布式真机的 5 阶评测阶梯 | [PDF 第 24 页](https://arxiv.org/pdf/2611.18372v2#page=24) | [`fig10_evaluation_levels.png`](./figures/vla/fig10_evaluation_levels.png) |

### 10.2 原文 11 张表格全索引

| 表号 | 表格主题 | 原文位置 |
| :--- | :--- | :--- |
| **Table 1** | VLA 7 大动作表示家族与核心权衡 | [PDF 第 7 页](https://arxiv.org/pdf/2611.18372v2#page=7) |
| **Table 2** | 17 个主力 VLA 的参数量、报告推理速度与硬件平台 | [PDF 第 12 页](https://arxiv.org/pdf/2611.18372v2#page=12) |
| **Table 3** | 22 个核心 VLA（15 操作 + 7 导航）在 7 轴上的完整对照矩阵 | [PDF 第 13 页](https://arxiv.org/pdf/2611.18372v2#page=13) |
| **Table 4** | NVIDIA GR00T N1 / N1.5 / N1.6 / N1.7 四代代码发布演化 | [PDF 第 14 页](https://arxiv.org/pdf/2611.18372v2#page=14) |
| **Table 5** | 43 篇操作 VLA 与先驱全表（发布时间、训练数据、核心思想） | [PDF 第 14–16 页](https://arxiv.org/pdf/2611.18372v2#page=14) |
| **Table 6** | 12 篇导航 VLA 全表 | [PDF 第 17–18 页](https://arxiv.org/pdf/2611.18372v2#page=17) |
| **Table 7** | 7 篇人形全身控制 VLA 全表 | [PDF 第 20 页](https://arxiv.org/pdf/2611.18372v2#page=20) |
| **Table 8** | VLA 与世界动作模型（WAM）系统对比表 | [PDF 第 22 页](https://arxiv.org/pdf/2611.18372v2#page=22) |
| **Table 9** | 7 大主流 VLA 仿真评测基准总览 | [PDF 第 23 页](https://arxiv.org/pdf/2611.18372v2#page=23) |
| **Table 10** | 8 类典型工程场景的首选起点与推荐依据（Appendix A） | [PDF 第 40 页](https://arxiv.org/pdf/2611.18372v2#page=40) |
| **Table 11** | 全生命周期双语/跨领域术语表（Appendix B） | [PDF 第 42–44 页](https://arxiv.org/pdf/2611.18372v2#page=42) |

### 10.3 核心参考文献

- **旗舰主综述**：Suvarna Kadam & Soran Parsa. *Vision-Language-Action Models: A Life-Cycle Survey of Design, Training and Deployment*. `arXiv:2611.18372v2`, Nov 19, 2026.
- **横向对比综述**：
  - Yueen Ma et al. *A Survey on Vision-Language-Action Models for Embodied AI*. IEEE TNNLS, 37(7):3031–3051, 2026 (`arXiv:2405.14093v8`).
  - Yifan Zhong et al. *A Survey on Vision-Language-Action Models: An Action Tokenization Perspective*. `arXiv:2507.01925v1`, Jul 2025.
  - Zuxing Lu et al. *World-Action Models for Robot Learning and Control: A Survey*. `arXiv:2609.16074`, Sep 2026.
  - Nanjie Yao et al. *World Models for Embodied Intelligence: From Plausible to Controllable to Actionable*. `arXiv:2609.16697`, Sep 2026.
- **代表性里程碑文献**（均收录于 `arXiv:2611.18372v2` 参考文献 `[1]–[136]`）：RT-2 (`CoRL 2023`), Open X-Embodiment (`ICRA 2024`), OpenVLA (`CoRL 2024`), ECoT (`CoRL 2024`), π0 (`RSS 2025`), FAST (`RSS 2025`), OpenVLA-OFT (`RSS 2025`), GR00T N1 (`arXiv:2503.14734`), π0.5 (`CoRL 2025`), π0.5-KI (`NeurIPS 2025`), SmolVLA (`arXiv:2506.01844`), RTC (`NeurIPS 2025`), MemER (`ICLR 2026`), π*0.6 (`RSS 2026`), π0.7 (`arXiv:2604.15483`), Qwen-VLA (`arXiv:2605.30280`), StreamVLN (`ICRA 2026`), NavFoM (`ICLR 2026`), VLingNav (`IEEE T-RO 2026`), AsyncVLA-Nav (`arXiv:2602.13476`), WholeBodyVLA (`ICLR 2026`), SONIC (`Science Robotics 2026`), DreamZero (`arXiv:2602.15922`), Cosmos Policy (`ICLR 2026`), LeWAM (`arXiv:2609.27455`), UniWAM (`arXiv:2610.02054`), LIBERO-PRO (`arXiv:2510.03827`), LIBERO-Plus (`CVPR 2026`), AutoEval (`CoRL 2025`), RoboArena (`CoRL 2025`).
