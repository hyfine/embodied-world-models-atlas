# 检索与证据口径 · Search & evidence

**2026-12-28 · End-of-December 2026 autonomous update & SVG refactor (61 works / 33 deep dives / 121 open repos / 16 closed landmarks).** Added 5 Dec 22–24 2026 curated works to [data/works.tsv](data/works.tsv) (*WAM vs VLA Controlled* `2612.41454`, *ORIGIN-0* `2612.40796`, *VoxWAM* `2612.40194`, *SwiftRTC* `2612.39884`, and *WAM-Guard* `2612.38068`), added 11 verified runnable repositories (VLA +5 / WAM +6) and live-refreshed all **121** open-source repositories via GitHub API, and refactored [scripts/plates.mjs](scripts/plates.mjs) for multi-row support-band wrapping and bounded 2026 timeline dot spacing.

**2026-12-25 · Action Expert dedicated monograph added & π₀ ~ π₁ bilingual HTML report upgraded (56 works / 33 deep dives / 16 closed landmarks).** Added [deep-dives/VLA/Action_Expert_Deep_Dive.md](deep-dives/VLA/Action_Expert_Deep_Dive.md) (4 newly archived papers: `FLOWER 2509.04996`, `X-VLA 2510.10274`, `MechanisticVLA 2603.19233`, `APT 2606.12366`; 6 cropped figures + 2 custom vector SVGs) and upgraded + renamed the Physical Intelligence bilingual report to [deep-dives/VLA/Pi0_to_Pi1_Series_Deep_Dive.html](deep-dives/VLA/Pi0_to_Pi1_Series_Deep_Dive.html) (10 primary papers, 27 cropped figures).

**2026-12-24 · π₁ & Embodied Action Expert Architectures deep dives added (56 works / 32 deep dives / 16 closed landmarks).** Added Physical Intelligence's **π₁** (*Action-native pre-training for long-horizon reasoning and dexterous control*, `pi1.pdf` + `pi.website/blog/pi1`) to [data/works.tsv](data/works.tsv), [data/open-repos-registry.json](data/open-repos-registry.json), and [deep-dives/VLA/Pi1_ActionNative_Deep_Dive.md](deep-dives/VLA/Pi1_ActionNative_Deep_Dive.md) (12 figures), plus the six-generation synthesis [deep-dives/VLA/Embodied_Action_Expert_Architectures_Deep_Dive.md](deep-dives/VLA/Embodied_Action_Expert_Architectures_Deep_Dive.md) (9 newly archived papers, 12 architecture figures).

**2026-12-23 · Two flagship VLA deep dives added (30 total deep dives).** Added [Diffusion & Flow Matching Deep Dive](deep-dives/VLA/Diffusion_and_Flow_Matching_Deep_Dive.md) (13 foundational & acceleration papers with 13 cropped figures) and the bilingual interactive HTML report [π₀ ~ π₁ Series Deep Dive](deep-dives/VLA/Pi0_to_Pi1_Series_Deep_Dive.html) (originally `π₀ ~ π₀.₇`, later expanded to `π₁`).

**2026-12-22 · Late-December 2026 efficiency & diagnostics refresh.** The introductory [catalog](CATALOG.md) now tracks **55 curated records** (adding *SlotWorld*, *Act by Drawing*, *Drift-WAM*, *Action-Free Vision Misleads WAMs*, and *Blind Floor*), while [data/open-repos-registry.json](data/open-repos-registry.json) live-refreshes **110 open-source repositories** (VLA 36 / WM 34 / WAM 40) alongside **15 closed-source landmarks** and **30 deep dives**. All newly added papers and repositories are verified against primary arXiv preprints or official upstream repositories and checked offline by `npm run validate`.

**2026-12-14 · December 2026 frontier & open-repos refresh.** The introductory [catalog](CATALOG.md) expanded to 50 curated records (*Atlas*, *SuperMimic*, *DejaWorld*, *WM4VLA*, *WorldMemory*) and 88 open-source repositories with pure-Node discovery, live star refresh, and consistency validation.

**2026-11-25 · WAM convergence update.** The expanded [introductory catalog](CATALOG.md) now includes early video-to-action and joint-prediction work as well as November preprints. The [history and frontier](docs/convergence.en.md) attaches sources to each claim and separates reported results from editorial forecasts. The 390-row workbook and version-pinned PDF shelf below remain independent snapshots. 早期机制、作者用名和综述发表各有日期；本文不据此裁定首创权。未公开本地阅读笔记或第三方全文。

## Expanded workbook edition · 2026-11-24

The workbook input (SHA-256 `5bb5ae15d0236441097563ebb0ff0ff5b1f0abcc54d04febe8026074fc45e2c8`) has seven sheets. `Paper_Repo_List` contributes 320 rows and `Supplementary_List` another 70. `README` defines its fields, `Taxonomy` its 15 directions, `Family_Tree` its 30 proposed lines, `Trends_2026` its 12 hypotheses, and `Timeline_Stats` aggregates the main sheet by year. Only the first two lists are counted as source records. The accompanying technical review was used as a set of hypotheses to check, not as independent validation.

**行 ≠ 论文。** 同一工作可出现两次；一行也可能代表多个版本、一个代码库、一张数据卡或一次企业发布。`main-N` 与 `supplement-N` 保留原行号以便查错，不把 390 行称为 390 篇独立论文。提供的两个 Awesome 合集是线索，不把其中的每个外链自动计入工作簿。入门树的六个决策家族和工作簿的 15 个技术方向是不同的分类轴，不强行一一对应。

**Reading depth.** The [ledger](https://hyfine.github.io/embodied-world-models-atlas/evidence.html) gives actual scope and location per row: version-level full reading (only if supported), selected body sections, abstract, repository/project evidence, or unresolved identity/access. A section read is not a claim to have checked every appendix. A fetched PDF is not counted as reading evidence. A repository inspection does not imply successful installation, reproduced scores or that the associated weights are open for commercial use.

**PDF shelf.** The [public manifest](data/pdf-shelf.json) contains source URL, revision, title, first arXiv submission date, relative filename, size, page count and SHA-256. First arXiv date is a reproducible naming convention, not necessarily the earliest announcement anywhere. Third-party PDFs, extracted text and the original workbook are not bundled. Original bilingual commentary and redrawings are distinct from authors’ claims and diagrams.

## Introductory atlas edition

**2026-11-23** · Curated narrative survey / 叙述性综述，非系统性综述或元分析。

**研究问题 / Question.** 预测的对象是什么，谁用预测选动作，有什么证据证明在测试的身体上有用？ What is predicted, who uses the prediction to select actions, and what evidence connects it to the tested body?

| 检索面 / Surface | 检索入口与关键词示例 / Discovery examples | 收录时的凭据 / Acceptance check |
|---|---|---|
| arXiv / web | `action-conditioned world model`, `robot manipulation world action models`, `latent dynamics`, `vision-language-action`, `counterfactual`, `2610` / `2611` + `world action model` | 原文摘要、方法或作者项目链接；不从新闻转载抽取成绩。Resolve the paper page; inspect the stated prediction target and evaluation. |
| Proceedings / journals | ICML & CoRL via [PMLR](https://proceedings.mlr.press/), RSS via [Robotics Proceedings](https://roboticsproceedings.org/), ICCV via [CVF](https://openaccess.thecvf.com/), Nature, ACM DOI / Crossref | 核对题名与载体。例如 [PlaNet](https://proceedings.mlr.press/v97/hafner19a.html)、[Habitat](https://openaccess.thecvf.com/content_ICCV_2019/html/Savva_Habitat_A_Platform_for_Embodied_AI_Research_ICCV_2019_paper.html)、[DreamerV3](https://www.nature.com/articles/s41586-025-08744-2)。Dyna 的 DOI 元数据另以 [Crossref](https://api.crossref.org/works/10.1145/122344.122377) 核验。 |
| GitHub | Paper/project name + `github`, author/team repository handles, GitHub repository metadata | 链到作者团队工程、实验仓库或对应软件库，不把同名 fork 当官方实现。A working repository is not evidence of complete training code. |
| Hugging Face | Model names in the Hub, `facebook` + `vjepa2`, OpenVLA / SmolVLA / DreamZero model cards; LeRobot dataset viewer | 区分模型卡、编码器和数据卡。E.g. [V-JEPA 2 encoder](https://huggingface.co/facebook/vjepa2-vitg-fpc64-384) vs [PushT data](https://huggingface.co/datasets/lerobot/pusht). A card does not imply unrestricted use. |

**选择与排除 / Selection.** 从代表性机制与两篇综述出发，沿引用、作者主页与发布卡追到一手来源；同时检索近月预印本，纳入能检验旧假设的反例。保留对技术路线有区分度的工作；排除没有可定位原文的二手榜单、重复版本与缺乏交互/决策联系的纯视频宣传。经典反应式控制、触觉预测和基准是对照项，不把它们标为通用世界模型。以操作为主；导航、足式与触觉为边界例子。自动驾驶、SLAM 和工业控制未做系统覆盖。

We started from mechanisms and two survey lenses, traced claims to primary papers and release artifacts, and searched recent preprints for contrasting approaches. Entries must clarify a decision role or supply an important counterexample, dataset or evaluation. We exclude duplicate versions, untraceable rankings and pure video demos without a decision-relevant connection. The center of gravity is manipulation; navigation, locomotion and touch establish boundaries. Autonomous driving, SLAM and industrial control are not systematically covered.

**版本 / Versions.** `year` is an early public release year, not a journal year. [PlaNet preprint](https://arxiv.org/abs/1811.04551) is 2018 / ICML 2019; [MuZero preprint](https://arxiv.org/abs/1911.08265) is 2019 / Nature 2020; [DreamerV3 preprint](https://arxiv.org/abs/2301.04104) is 2023 / Nature 2025. OpenVLA is CoRL 2024 with a 2025 proceedings volume. `arXiv` describes the cited source; it does **not** certify absence of subsequent peer review. 会议收录与预印本链接可同时成立；新版不另计一条。

**计数 / Counts.** One record per work/series entry, one primary reading family for navigation. A single record may link multiple artifact types. Count distinct nonempty code and Hub URLs, not “fully open models”; repeated `openpi` counts once. Blank means **not indexed**, not known closed. No star counts or incomparable success-rate leaderboard. Each external paper, codebase, dataset and checkpoint retains its own license; no third-party figures, weights or datasets are bundled.

**证据强度 / Interpretation.** The catalog summarizes the authors' claims; no robot policies were trained or reproduced for this edition. A benchmark is not a policy; a learned simulator is not independent evidence about itself. Outlook chapters label editorial judgments separately and state what would falsify them. Corrections should cite a specific primary source and say which claim, version or artifact changes.
