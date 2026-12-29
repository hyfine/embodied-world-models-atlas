<p align="center"><a href="https://hyfine.github.io/embodied-world-models-atlas/zh.html"><img src="assets/atlas-mark.svg" width="72" height="72" alt="研究图谱指南针标识"></a></p>

<h1 align="center">具身智能 × 世界模型研究图谱</h1>
<p align="center"><strong>从世界模型到世界动作模型：机器人怎样把“会发生什么”变成“下一步怎么做”。</strong></p>
<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong> · <a href="CHANGELOG.md">更新日志</a> · <a href="#ai-auto-update-skill">AI 自动更新 Skill</a></p>

<p align="center">
  <a href="https://github.com/hyfine/embodied-world-models-atlas/actions/workflows/validate.yml"><img src="https://github.com/hyfine/embodied-world-models-atlas/actions/workflows/validate.yml/badge.svg" alt="Validate atlas"></a>
  <a href="https://hyfine.github.io/embodied-world-models-atlas/zh.html"><img src="https://img.shields.io/badge/在线图谱-GitHub_Pages-1b5d50?style=flat" alt="在线图谱"></a>
  <a href="CATALOG.md"><img src="https://img.shields.io/badge/核心索引-61_篇-184e68?style=flat" alt="61 篇核心条目"></a>
  <a href="https://hyfine.github.io/embodied-world-models-atlas/deep-dives.zh.html"><img src="https://img.shields.io/badge/深度精读-33_篇-4c2c72?style=flat" alt="33 篇深度精读"></a>
  <a href="https://hyfine.github.io/embodied-world-models-atlas/repos.zh.html"><img src="https://img.shields.io/badge/开源仓库-121_个-7a3e1d?style=flat" alt="121 个开源仓库"></a>
  <a href=".github/skills/atlas-auto-update/SKILL.md"><img src="https://img.shields.io/badge/AI_Skill-atlas--auto--update-0f766e?style=flat" alt="AI 自动更新 Skill"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-334155?style=flat" alt="MIT License"></a>
</p>

[![预测与行动在级联或联合 WAM 中相遇；规划和直接策略仍是选择，决策收益需要独立验证。](assets/convergence.zh-CN.svg)](https://hyfine.github.io/embodied-world-models-atlas/convergence.zh.html#origins)

想象机器人要打开抽屉。模型能画出抽屉打开，却未必知道该抓哪里；策略能学会拉把手，也不必先画出下一帧。**世界动作模型（World Action Model，WAM）**把可检验的未来状态（图像、运动或潜在表征）与动作生成耦合起来。统一的是问题和系统，不一定只有一个网络；它也不保证想象中的动作真能成功。[定义与架构：Wang 等，图 3、§§2–4](https://arxiv.org/abs/2605.12090v1) · [决策收益怎样验证：Yao 等，表 4](https://arxiv.org/abs/2609.16697v1)。

**WAM 是不是前沿？** 是**重要前沿之一**，而不是所有策略或规划器的替代品。早在 2023 年，[UniPi](https://arxiv.org/abs/2302.00111) 已把视频计划交给动作解码器，[GR-1](https://arxiv.org/abs/2312.13139) 已同时学习未来图像与动作。到 2026 年，[DreamZero](https://arxiv.org/abs/2602.15922) 和 [Fast-WAM](https://arxiv.org/abs/2603.16666v2) 进一步追问：执行时到底要为想象付出多少计算？时间更新，不等于控制一定更好。

**按深度进入：** [五个历史转折](docs/convergence.zh-CN.md#origins) · [四条研究路线与经典原作](docs/convergence.zh-CN.md#research-routes) · [2026 年 12 月前沿观察与可推翻预测](docs/convergence.zh-CN.md#frontier) · [术语注解](docs/convergence.zh-CN.md#terms)。

**最新动态（`2026-12-29`，[完整更新日志](CHANGELOG.md)）：**
- [**从噪声到动作 · 15 个零基础双语交互实验（4 大阶段 · 含 2D 粒子流与机械臂闭环动画）**](https://hyfine.github.io/embodied-world-models-atlas/deep-dives/VLA/Diffusion_Flow_Lab.html)（中文 / EN，单文件离线）：零基础系统打通多模态动作、马尔可夫加噪、ELBO、微分方程（SDE/ODE 全变体）与 Diffusion 直接桥梁、2D Flow Matching 动态粒子搬运与实时速度场、连续性方程通量核验、CFM 梯度等价、2D Rectified Flow 解交叉与 Reflow 拉直、千步→单步五代采样竞速台，以及可扰动杯子的 Action Experience → Action Expert 闭环实战。配套[完整数学精读](deep-dives/VLA/Diffusion_and_Flow_Matching_Deep_Dive.md)。
- **12 月末自动更新与渲染重构（核心索引 56 → 61 篇 · 开源仓库 110 → 121 个全量实时刷新）**：新增 **WAM vs VLA 受控对比**（`2612.41454`）、**ORIGIN-0**（`2612.40796`）、**VoxWAM**（`2612.40194`）、**SwiftRTC**（`2612.39884`）与 **WAM-Guard**（`2612.38068`）5 篇 12 月 22–24 日里程碑，补齐 11 个高星真实代码仓库（`PyRUA-Lean`、`InSpatio-R2S2R`、`SequenceLink`、`NVIDIA Alpamayo 2 Edge`、`InSync`、`SimWAM`、`StarWAM`、`DreamForge`、`Motubrain 2.0`、`Touch in the Loop`、`Adobe ASimpleWAM`），并重构 SVG 冠层与时间轴自适应排版。
- **超清电路架构图与旗舰 VLA 专题（`2026-12-25`，累计 33 篇精读）**：[**Action Expert 七大族类工程手册**](deep-dives/VLA/Action_Expert_Deep_Dive.md)（附 8K π 系列电路总图）、[**π₀ ~ π₁ 六代双语交互 HTML 报告（中/EN，27 图）**](https://hyfine.github.io/embodied-world-models-atlas/deep-dives/VLA/Pi0_to_Pi1_Series_Deep_Dive.html) 与 [**Diffusion & Flow Matching 深度解析**](deep-dives/VLA/Diffusion_and_Flow_Matching_Deep_Dive.md)（DDPM / DDIM / Score SDE / EDM / 1D U-Net / DiT / Flow Matching 8K/7K 电路总图全覆盖）。

**[第一次来，从阅读导览开始 →](https://hyfine.github.io/embodied-world-models-atlas/research.zh.html#contract)** 先辨认输入与输出，再[比较部署时真正运行的模块](https://hyfine.github.io/embodied-world-models-atlas/research.zh.html#coupling)，最后[设计一个能推翻主张的实验](https://hyfine.github.io/embodied-world-models-atlas/research.zh.html#claim-test)。已有具体方法名或版本问题，再查路线图和书目。

**[探索方法路线图 ↗](https://hyfine.github.io/embodied-world-models-atlas/zh.html#family-tree)**　·　[阅读 33 篇深度精读（综述 + VLA/WM/WAM）](https://hyfine.github.io/embodied-world-models-atlas/deep-dives.zh.html)　·　[浏览 121 个开源仓库榜](https://hyfine.github.io/embodied-world-models-atlas/repos.zh.html)　·　[对照九篇综述的视角](https://hyfine.github.io/embodied-world-models-atlas/perspectives.zh.html)

### 深度精读库与开源仓库榜（可扩展架构版 · 2026-12）

在入门图谱之外，本仓库已整合持续扩充的**论文 + 源码深度精读库**与**开源/闭源生态排行索引**：

| 知识库模块 | 在线交互网页 | GitHub 目录与下载 | 核心内容 |
|---|---|---|---|
| **深度精读库（`deep-dives/`）** | [在线精读目录（中文）](https://hyfine.github.io/embodied-world-models-atlas/deep-dives.zh.html) · [English](https://hyfine.github.io/embodied-world-models-atlas/deep-dives.html) | [deep-dives/README.md](deep-dives/README.md) · [新增模板 TEMPLATE.md](deep-dives/TEMPLATE.md) | **共 33 篇**：**3 篇 2026 旗舰综述精读**（VLA `2611.18372` / WM `2609.16697` / WAM `2606.20781`）+ **30 篇核心模型与专题深潜**（覆盖 `VLA/` 含最新 **Action Expert 专项工程手册**、**具身动作专家六代架构 + DiT**、**π₁ 动作原生**、**Diffusion & Flow Matching** 与 **π₀ ~ π₁ 六代双语 HTML 报告**、`WM/` 含 World Labs **Atlas** `2612.12474`、`WAM/`），附原论文高清图与多组离线交互 SVG/HTML 图解。 |
| **开源仓库榜（`open-repos/`）** | [开源仓库浏览器（中文）](https://hyfine.github.io/embodied-world-models-atlas/repos.zh.html) · [English](https://hyfine.github.io/embodied-world-models-atlas/repos.html) | [open-repos/README.md](open-repos/README.md) · [VLA Excel](open-repos/VLA_OpenSource_Repos_2026.xlsx) · [WM Excel](open-repos/WM_OpenSource_Repos_2026.xlsx) · [WAM Excel](open-repos/WAM_OpenSource_Repos_2026.xlsx) | **121 个精选开源仓库**（由 `data/open-repos-registry.json` 驱动，按实时 GitHub Stars 与发布日期综合排序）+ **16 个高影响力闭源里程碑档案**（含最新 **π₁**），与深度精读一一联动。 |

> **面向持续追加的仓库架构**：后续每新增一篇精读，只需放入 `deep-dives/<CATEGORY>/<Model>_Deep_Dive.md`（参考 [TEMPLATE.md](deep-dives/TEMPLATE.md) 与 [CONTRIBUTING.md](CONTRIBUTING.md)），运行 `npm run build`（即 `node scripts/build.mjs`）即可自动更新注册表（`data/deep-dives-registry.json`）、`open-repos/README.md`、目录卡片与网页阅读器，无需手改 HTML，也无需安装任何 npm 依赖。

<a id="ai-auto-update-skill"></a>

### 使用 AI Skill 一键自动更新与重构（`atlas-auto-update`）

本仓库内置了可复用的标准 **Agent Skill**：[`.github/skills/atlas-auto-update/SKILL.md`](.github/skills/atlas-auto-update/SKILL.md)（附带全局质量与重构检查清单 [`references/refactor-and-quality-checklist.md`](.github/skills/atlas-auto-update/references/refactor-and-quality-checklist.md)）。下次需要日常更新或全局优化时，直接让 AI 调用该 Skill 即可自动完成：**全网检索最新 arXiv 论文与 GitHub 仓库 → 核验一手来源 → 实时刷新 Star 与排序 → 更新图谱与前沿观察 → 全局审视与 Refactor → 重建站点并执行完整 CI 校验 → 自动 `git commit && git push` 发布上线**。

#### 方式一：在 GitHub Copilot（VS Code / Copilot CLI）中直接调用
Skill 位于仓库标准路径 `.github/skills/atlas-auto-update/SKILL.md`，打开本仓库时 Copilot 会自动识别（如需在任意父目录调用，可执行 `cp -R .github/skills/atlas-auto-update ~/.copilot/skills/` 安装到用户目录）。直接发送以下指令：

```text
请使用 atlas-auto-update skill 对本仓库执行一次完整的自动更新与全局 refactor：
检索最新 VLA / WM / WAM 论文与开源仓库，刷新实时 GitHub Stars，筛选核验后写入索引，
审视并修复仓库潜在漂移或可优化项，最后重新构建、跑通全部校验并 git push。
```

也可以按需指定子模式：
- **仅日常增量更新：** `使用 atlas-auto-update skill 的 update 模式（近 30 天），补充核验后的最新论文与开源仓库、刷新 Stars 并重建校验。`
- **仅全局审视与 Refactor：** `使用 atlas-auto-update skill 的 refactor 模式，对仓库数据一致性、阅读器体验/安全、本地链接与中英文 README 对齐做全面优化。`

#### 方式二：在 Claude Code / Cursor / OpenAI Codex 中使用
在提示词中直接指向仓库内的 Skill 路径即可：

```text
请先阅读 .github/skills/atlas-auto-update/SKILL.md 与 .github/skills/atlas-auto-update/references/refactor-and-quality-checklist.md，然后按其中完整工作流对本仓库执行自动更新与 refactor。
```

#### 方式三：手动执行零依赖 CLI 工具链
仅需 **Node.js 20+**（无需 `npm install`）以及已登录的 `gh` CLI（用于 GitHub 搜索与实时刷星）：

```sh
npm run discover       # 1. 检索 arXiv API 与 GitHub 最新候选论文/仓库（自动与现有索引去重）
npm run refresh:repos  # 2. 实时刷新全部开源仓库的 GitHub Stars、更新时间、License 与综合分
npm run build          # 3. 重建中英文交互站、SVG 图板、CATALOG.md 与 open-repos/README.md
npm run validate       # 4. 执行离线 build --check、本地链接检查与全仓一致性校验
```

### 扩展研究版：按问题选标签页

[九篇综述逐篇复核](docs/taxonomy-review.md) · [15 个方向的代表作与反例](https://hyfine.github.io/embodied-world-models-atlas/runtime.zh.html)。工作簿代码同时包含机制、应用域和研究资源，是阅读入口，不是互斥的模型分类。

| 你想弄清楚什么？ | 从这里进入 |
|---|---|
| 从预测下一帧，到规划、再到出动作，关键差别在哪里？ | [跨家族研究综合](https://hyfine.github.io/embodied-world-models-atlas/research.zh.html) |
| 工作簿的 15 个方向，部署时究竟运行哪些组件？ | [在主页选择系统](https://hyfine.github.io/embodied-world-models-atlas/zh.html#system-studio)，或[浏览全部系统图](https://hyfine.github.io/embodied-world-models-atlas/runtime.zh.html)。沿信号线区分内部更新与实测反馈，再查对应的论文图表。 |
| 某条论文或仓库，实际核读到哪一层？ | [按来源和阅读深度查询 320 条主表与 70 条补表记录](https://hyfine.github.io/embodied-world-models-atlas/evidence.zh.html) |
| 本地存的是哪个版本？ | [分方向论文书架](https://hyfine.github.io/embodied-world-models-atlas/shelf.zh.html) · [指定 WAM 综述精读](docs/wam-survey-deep-dive.md) |

下方的 56 个条目是**入门精选**，不是扩展书目的总数。一条表格记录、一个可核的仓库、一份下载的 PDF 和一次逐页精读不能混作同一指标。

[![方法路线图：树冠分四条决策路线，下方另列基础设施与综述](assets/growth-tree.zh-CN.svg)](https://hyfine.github.io/embodied-world-models-atlas/zh.html#family-tree)

**把树冠读作四个问题**：谁预测、谁规划、谁行动、谁把未来和动作耦合？下方两层分别提供研究基础设施和综述视角，不与控制器并列。每项工作有一个主入口，点选后可见多个角色；枝条不表示已证实的技术继承。

**先看全貌，再选一篇读：** [回放方法时间轨迹](https://hyfine.github.io/embodied-world-models-atlas/zh.html#trajectory) · [对照家族泳道](https://hyfine.github.io/embodied-world-models-atlas/zh.html#swimlanes) · [展开家族树](https://hyfine.github.io/embodied-world-models-atlas/zh.html#family-tree)。再沿一张[模块架构图](https://hyfine.github.io/embodied-world-models-atlas/zh.html#architectures)走到[论文与源码精读](docs/deep-dives.zh-CN.md)。

| 第一次来？ | 建议路线 | 读完能做什么 |
|---|---|---|
| **3 分钟** | [试试桌面推杯实验](https://hyfine.github.io/embodied-world-models-atlas/zh.html#cup-lab) | 自己选“不动 / 轻推 / 重推”，理解模型为何不是策略 |
| **15 分钟** | [读两条技术史与家族树](docs/guide.zh-CN.md) | 分清 PlaNet、Diffusion Policy、V-JEPA 2-AC、DreamZero 的输入、输出和失败条件 |
| **30 分钟** | [打开论文标本架](https://hyfine.github.io/embodied-world-models-atlas/zh.html#library) → [读实验收据](docs/outlook.zh-CN.md) | 找论文、代码、权重，对照作者到底测了画质、进度还是真机成功 |

### 同一个任务，四种做法

[![上轨：策略根据观测直接输出动作。下轨：规划器比较三个预测终点，选择最靠近目标 8 的推法。两条路线在执行后都重新观测。](assets/decision-loop.svg)](https://hyfine.github.io/embodied-world-models-atlas/zh.html#decision-loop)

沿亮线从左读到右：上轨直接给动作；下轨先比较不动、轻推、重推的预测。**7 是预测，4 才是执行后的观测**。数字是教学设定，不是评测结果。[重播决策过程 ↗](https://hyfine.github.io/embodied-world-models-atlas/zh.html#decision-loop)

| 面对桌上的杯子 | 读哪一支 | 代表作 |
|---|---|---|
| **先在心里试几种推法，再做决定** | M · 模型规划和想象学习。区分部署时搜索和训练时想象 | [PlaNet](CATALOG.md#planet) · [DreamerV3](CATALOG.md#dreamerv3) |
| **预测下一帧，或预测够用的特征** | F · 感知未来。重点是预测是否跟着动作正确变化 | [Visual Foresight](CATALOG.md#foresight) · [V-JEPA 2-AC](CATALOG.md#vjepa2) |
| **从示范直接学怎样动** | P · 技能、动作符号与连续动作块。策略不一定生成未来 | [Diffusion Policy](CATALOG.md#diffusion-policy) · [OpenVLA](CATALOG.md#openvla) · [π0](CATALOG.md#pi0) |
| **让预测的未来参与动作生成** | J · 可以联合生成，也可以把预测交给独立动作模块；不要求全系统只有一张网络 | [DreamZero](CATALOG.md#dreamzero) · [GE-Act 2.0](CATALOG.md#geact) |

另设 **E**（环境、数据和评测）与 **S**（其他综述）。导航、四足运动、视触觉抓取是对照案例，不把具身智能等同于单臂桌面操作。

### 当前判断

**与其先问“视频像不像真的”，不如先问“把动作换掉，预测的后果是否跟着正确变化”。** [DreamTrue](CATALOG.md#dreamtrue) 研究动作遵从，[SIMPLER](CATALOG.md#simpler) 对照仿真与实机排序：前者不能替代后者。[四条可被推翻的判断 →](docs/outlook.zh-CN.md)

### 收录与复用

**入门图谱 2026-12-24 版：** [56 个精选条目，覆盖 1991–2026 年](CATALOG.md)。[扩展工作簿与 PDF 书架](EVIDENCE.md)另记版本。跨平台精选，**不是全网穷举或独立复现实验**。

- [可机读 TSV](data/works.tsv) → [双语索引](CATALOG.md) 与中英文静态站使用同一份数据；[data/open-repos-registry.json](data/open-repos-registry.json) 驱动 `repos.html`、`repos.zh.html` 与 [open-repos/README.md](open-repos/README.md)。
- [收录规则与版本差异](EVIDENCE.md) · [更新日志](CHANGELOG.md) · [贡献](CONTRIBUTING.md) · [引用](CITATION.cff) · [许可](LICENSE)。
- 无需 `npm install` 或下载模型。用浏览器打开 `zh.html` 即可离线浏览中文版；更新后运行 `npm run build`，完整校验运行 `npm run validate`。
