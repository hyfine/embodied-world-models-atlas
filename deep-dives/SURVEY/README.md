# VLA / WM / WAM 三大方向旗舰 Survey 深度精读总览（2026）

本目录收录 **VLA（Vision-Language-Action）**、**WM（World Models）** 与 **WAM（World Action Models）** 三大方向截至 2026 年底**最新、最具体系性**的 3 篇旗舰综述论文深度中文精读（英文文件名、中文精讲），每篇均基于原文全文精读撰写，包含：

- **原文高清架构/分类/演进原图**（共 21 张，精确裁剪自原始 PDF 并逐一注明出处与物理页码，存于 [figures/](./figures)）；
- **三组自包含离线交互 HTML + 正文嵌入静态 SVG 专题图解**（算法家族树形图、发展时间泳道图、模型架构细节与算法优化演进脉络图，无任何外部 CDN 依赖）；
- **跨综述横向对比与选型理由**（说明为何从本地 [papers/SURVEY/](../../shelf.zh.html) 及全网 2024–2026 最新综述中选定这 3 篇作为主线）。

---

## 一、三大方向旗舰 Survey 选型矩阵

| 方向 | 选定旗舰 Survey | arXiv / 发布时间 / 篇幅 | 核心架构视角 | 对比淘汰/互补的同方向综述 | 深度精读文档 |
|---|---|---|---|---|---|
| **VLA** | *Vision-Language-Action Models: A Life-Cycle Survey of Design, Training and Deployment*（Kadam & Parsa） | `arXiv:2611.18372v2`<br>2026-11-13 · 44 页 · 10 图 11 表 | **7 轴全生命周期**（输入记忆 → 架构 → 动作输出 → 中间预测 → 预训练数据 → RL 后训练 → 实时部署），覆盖 2022.12–2026.10 共 89 篇工作（操作/导航/人形/WAM 边界） | 互补：`2507.01925v1`（70 页，Action Tokenization 8 类视角）、`2405.14093v8`（Ma et al., 2026-05 更新）、`2604.23001`（TMLR 数据与评测） | [VLA_Survey_LifeCycle_2026_Deep_Dive.md](./VLA_Survey_LifeCycle_2026_Deep_Dive.md) |
| **WM** | *World Models for Embodied Intelligence: From Plausible to Controllable to Actionable*（Yao, Wang, Huang, Hoi, Tao, Ye 等） | `arXiv:2609.16697v1`<br>2026-09-15 · 51 页 · 275 文献 · 5 图 4 表 | **P → C → A 三阶决策能力阶梯** × **3 维锚定（Geometry / Physics / Action）** × **4 大闭环改进（Data / Reward / Policy / Model-Self）** + 可证伪评测协议 | 互补：`2606.00133v1`（147 页百科式综述）、`2510.16732v3`（Li et al. 三轴分类）、`2411.14499v4`（Ding et al. 早期世界模型） | [WM_Survey_PCA_2026_Deep_Dive.md](./WM_Survey_PCA_2026_Deep_Dive.md) |
| **WAM** | *World Action Models: A Survey — Dream Less, Act More*（Shen, Zhang, Liao, Yan, Wang 等，NUS） | `arXiv:2606.20781v1`<br>2026-06-18 · 57 页 · 215+ 文献 · 6 图多表 | **三大设计哲学**（Render-and-Decode / Latent-Only / Video-Generation-Free）+ **四元件统一解剖** `WAM ≅ (Φ, F, B, D)`，统计 109 篇 WAM 普查（2026 上半年非像素路线达 51.6%） | 互补：`2605.12090v1`（Fudan/SII/NUS 69 页，Cascaded vs Joint + 9 数据/评测表）、`2609.16074v1`（MBZUAI/Caltech 19 页机器人控制视角） | [WAM_Survey_DreamLessActMore_2026_Deep_Dive.md](./WAM_Survey_DreamLessActMore_2026_Deep_Dive.md) |

> 所有选定及对照的原始 Survey PDF 均已归档于 [../../papers/SURVEY/](../../shelf.zh.html)。

---

## 二、九组自包含交互式 HTML / 静态 SVG 图解索引

每组图解均同时提供**正文嵌入静态 SVG**（可在 Markdown / GitHub / VS Code 直接预览）与**离线交互 HTML**（在浏览器打开，支持播放/暂停/单步/重置、泳道与家族过滤、搜索与节点证据抽屉）。

| 方向 | 1. 算法家族树形图 | 2. 发展时间泳道图 | 3. 模型架构细节与算法优化演进脉络图 | 原论文高清原图目录 |
|---|---|---|---|---|
| **VLA** | [SVG](./vla-survey-diagrams/01-vla-family-tree.svg) · [交互 HTML](./vla-survey-diagrams/01-vla-family-tree.html) | [SVG](./vla-survey-diagrams/02-vla-timeline-swimlane.svg) · [交互 HTML](./vla-survey-diagrams/02-vla-timeline-swimlane.html) | [SVG](./vla-survey-diagrams/03-vla-arch-evolution.svg) · [交互 HTML](./vla-survey-diagrams/03-vla-arch-evolution.html) | [figures/vla/](./figures/vla)（Fig. 1–10，共 10 张） |
| **WM** | [SVG](./wm-survey-diagrams/01-wm-family-tree.svg) · [交互 HTML](./wm-survey-diagrams/01-wm-family-tree.html) | [SVG](./wm-survey-diagrams/02-wm-timeline-swimlane.svg) · [交互 HTML](./wm-survey-diagrams/02-wm-timeline-swimlane.html) | [SVG](./wm-survey-diagrams/03-wm-arch-evolution.svg) · [交互 HTML](./wm-survey-diagrams/03-wm-arch-evolution.html) | [figures/wm/](./figures/wm)（Fig. 1–5，共 5 张） |
| **WAM** | [SVG](./wam-survey-diagrams/01-wam-family-tree.svg) · [交互 HTML](./wam-survey-diagrams/01-wam-family-tree.html) | [SVG](./wam-survey-diagrams/02-wam-timeline-swimlane.svg) · [交互 HTML](./wam-survey-diagrams/02-wam-timeline-swimlane.html) | [SVG](./wam-survey-diagrams/03-wam-arch-evolution.svg) · [交互 HTML](./wam-survey-diagrams/03-wam-arch-evolution.html) | [figures/wam/](./figures/wam)（Fig. 1–6，共 6 张） |

---

## 三、三篇旗舰综述如何拼出 2026 具身智能全景

1. **先读 [VLA_Survey_LifeCycle_2026_Deep_Dive.md](./VLA_Survey_LifeCycle_2026_Deep_Dive.md)**：建立"感知-语言-动作"端到端策略的工程底座——理解为什么离散动作分词会走向 Flow Matching / 并行解码，为什么同步推理必须演进为双系统 / Async / Real-Time Chunking (RTC)，以及纯 VLM 预训练在物理动态与无动作人类视频上的天然天花板。
2. **再读 [WM_Survey_PCA_2026_Deep_Dive.md](./WM_Survey_PCA_2026_Deep_Dive.md)**：建立物理世界预测的能力坐标系——理解为什么"视频看着像（Plausible）"远不等于"动作可控（Controllable）"与"决策可用（Actionable）"，掌握 Geometry / Physics / Action 三重锚定、4 大闭环改进机制与反 FVD 幻觉的可证伪评测协议。
3. **最后读 [WAM_Survey_DreamLessActMore_2026_Deep_Dive.md](./WAM_Survey_DreamLessActMore_2026_Deep_Dive.md)**：看清 VLA 与 WM 合流后的 2026 最前沿形态——理解为什么 WAM 正从"先渲染高清像素视频再逆动力学解码（Render-and-Decode）"加速转向"潜空间预测（Latent-Only）"与"去视频化紧凑预测（Video-Generation-Free）"，即 **"Dream Less, Act More"** 的范式收敛。
4. **纵向深化**：读完三篇全景综述后，回到 [../README.md](../README.md) 精读 24 篇代表算法的代码 + 论文深潜（每方向 Top 8），并配合 [../../benchmarks/README.md](../../evidence.zh.html) 与 [../../open_repos/README.md](../../open-repos/README.md) 落地实验与复现。
