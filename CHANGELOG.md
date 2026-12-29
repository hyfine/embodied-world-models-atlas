# Changelog

All notable updates to the **Embodied AI × World Models Atlas** are documented here. Dates reflect the verification cutoff of primary sources.

## [2026-12-29] — VLA Diffusion & Flow Matching Zero-to-Mastery Teaching Lab

- Upgraded the single-file offline bilingual lab [Diffusion_Flow_Lab.html](deep-dives/VLA/Diffusion_Flow_Lab.html) (4 stages · 15 interactive experiments) and enriched [Diffusion_and_Flow_Matching_Deep_Dive.md](deep-dives/VLA/Diffusion_and_Flow_Matching_Deep_Dive.md) + [Action_Expert_Deep_Dive.md](deep-dives/VLA/Action_Expert_Deep_Dive.md):
  - Added discrete→continuous differential equation bridge ($\sqrt{\Delta t}$ Brownian variance proof), complete 7-variant SDE & 8-variant ODE taxonomies, full zero-skip derivations of ELBO, Fokker–Planck → PF-ODE, Continuity Equation flux check, and Lipman Theorems 1 & 2 (with live mini-batch SGD gradient simulation & $\pi_0$ Beta timestep sampling).
  - Added animated 2D Flow Matching particle transport & live velocity vector field grid, 2D Rectified Flow crossing → 1-RF rewiring → 2-RF Reflow straightening, a 5-generation sampling evolution race arena (1000-step Markov DDPM → DDIM skip → Heun/EDM → OT-CFM/Reflow → 1-step Consistency/Shortcut/MeanFlow), and a perturbable 2D closed-loop VLA Action Experience → Action Expert simulator.
  - Embedded 4 new ultra-HD pedagogical vector diagrams (SVG + 2× PNG) directly inside [Diffusion_and_Flow_Matching_Deep_Dive.md](deep-dives/VLA/Diffusion_and_Flow_Matching_Deep_Dive.md) — covering Markov sampling & ELBO intuition (`visual_01`), SDE/ODE variants & Fokker–Planck bridge (`visual_02`), 6-step Flow Matching & Rectified Flow deep visual (`visual_03`), and 5-generation sampling evolution + Action Experience → Action Expert closed loop (`visual_04`) — along with plain-language worked numerical examples and a dedicated §5.3 VLA closed-loop walkthrough. The research snapshot (`works.tsv`) is unchanged.

## [2026-12-28] — End-of-December 2026 Controlled WAM vs VLA, Non-Pixel WAMs & Live Refresh

### Added
- **5 curated milestone works** in [data/works.tsv](data/works.tsv) (56 → **61** records), integrated into `data/method-families.mjs`, `data/survey-coordinates.mjs`, and [late-December 2026 frontier watch](docs/convergence.en.md#frontier):
  - **WAM vs VLA (Controlled)** (`arXiv:2612.41454v1`, family `E`, `iPPLab/WAM-vs-VLA`) — Head-to-head matched-scale comparison (`Qwen3-VL-8B` vs `Wan2.2-5B + UMT5-XXL` + identical 638M Flow expert): W-WAM wins 62/114 tasks (+6.4–9.1 pts under perturbations), with gains driven entirely by training-time video supervision (+10.65–16.00 pts).
  - **ORIGIN-0** (`arXiv:2612.40796v1`, family `J`) — 1B ViT-free physics-native JEPA (`World Transformer`) pretrained from scratch in a single stage across 28,000 hrs without pixel generation.
  - **VoxWAM** (`arXiv:2612.40194v1`, family `J`) — 3D-native 2 cm 4D semantic occupancy WAM from calibrated multi-view RGB (no depth hardware) with future-decoding-free control.
  - **SwiftRTC** (`arXiv:2612.39884v1`, family `F`) — Training-free RTC acceleration for WAMs (1.71–2.40× faster than CUDA-graph RTC; 30 Hz conveyor grasping 13.3% → 86.7%).
  - **WAM-Guard** (`arXiv:2612.38068v1`, family `E`) — Closed-loop WAM failure monitor fusing 3 internal by-products on Cosmos Policy (AUROC 0.795 vs 0.725; documents 1-in-8 noise-seed outcome flips).
- **11 verified 2026 open-source repositories** in [data/open-repos-registry.json](data/open-repos-registry.json) (110 → **121** open repos, all 121/121 live-refreshed via GitHub API):
  - VLA (+5): `PyRUA-Lean` (`DAGroup-PKU/PyRUA-Lean`), `InSpatio-R2S2R` (`inspatio/InSpatio-R2S2R`), `SequenceLink` (`General-Sequences/sequence-ai`), `Alpamayo 2 Edge` (`NVlabs/alpamayo2-edge`), `InSync` (`InSync-robotics/InSync`).
  - WAM (+6): `SimWAM` (`H-EmbodVis/SimWAM`), `StarWAM` (`shaohua-pan/StarWAM`), `DreamForge` (`rzc156/dreamforge`), `Motubrain 2.0` (`shengshu-ai/Motubrain-2.0`), `Touch in the Loop` (`bl9cksheep/touch-in-the-loop-code`), `A Simple WAM / YODO` (`adobe-research/ASimpleWAM`).

### Refactored & Upgraded
- **SVG canopy & timeline scaling** in [scripts/plates.mjs](scripts/plates.mjs): added automatic multi-row wrapping (`perRow <= 7`) for growing `E`/`S` support bands and bounded horizontal dot jitter in `timePlate` so dense 2026 lanes never clip the 1120px right border.
- Upgraded all 9 self-drawn Action Expert, Diffusion (DDPM/DDIM/Score SDE/EDM/1D U-Net/DiT) and Flow Matching circuit posters to 2× native ultra-HD PNGs (`8000×6800` & `7200×5100`).

## [2026-12-25] — Dedicated Action Expert Deep Dive & π₀ ~ π₁ Bilingual Report Upgrade

### Added & Upgraded
- **[Action Expert Deep Dive](deep-dives/VLA/Action_Expert_Deep_Dive.md)** (+ 6 newly cropped figures from `FLOWER 2509.04996`, `X-VLA 2510.10274`, `MechanisticVLA 2603.19233`, and `APT 2606.12366`, plus 2 custom vector SVGs in `deep-dives/figures/action_expert_deepdive/`): complete engineering handbook covering Action Expert purpose & mechanistic override evidence (99.6% trajectory override on π₀.₅), 7 families / 18 versions, 6-layer internals & 4 attention masks, 4 industrial training data formats, 6 loss paradigms with runnable PyTorch code, and 4-stage training playbook. Linked `X-VLA` in `data/open-repos-registry.json`.
- **Upgraded & Renamed [π₀ ~ π₁ Bilingual Interactive HTML Report](deep-dives/VLA/Pi0_to_Pi1_Series_Deep_Dive.html)** & [Markdown companion](deep-dives/VLA/Pi0_to_Pi1_Series_Deep_Dive.md): extended the 5-generation `π₀ ~ π₀.₇` report to **6 generations** (10 primary papers, 27 cropped figures, 250 symmetric ZH/EN blocks) with full Chapter 6 dissecting **π₁ (Action-Native Pre-Training)**.
- Deep dives library expanded from 32 → **33 articles** (3 flagship 2026 surveys + 30 model/topic deep dives).

## [2026-12-24] — π₁ Action-Native & Embodied Action Expert Architectures Deep Dives

### Added
- **[Embodied Action Expert Architectures Deep Dive](deep-dives/VLA/Embodied_Action_Expert_Architectures_Deep_Dive.md)** (+ 12 cropped original architecture figures in `deep-dives/figures/action_experts/`): systematic six-generation synthesis (Gen 0 Discrete/OFT Parallel → Gen 1 CVAE/1D U-Net/Octo MLP → Gen 2 Decoupled DiT [CogACT, RDT-1B, GR00T N1, VLA-Adapter] → Gen 3 Shared-Attention MoT [Transfusion, MoT, π₀/π₀.₅+KI, SmolVLA, HybridVLA] → Gen 4 Tri-Expert Video-Action-Value MoT [UWM, Motus, Fast-WAM, FLEX-π, π₁] → Gen 5 Sparse Routing & One-Step [PSF DAAR, Drift-WAM]) covering attention masks, Knowledge Insulation, real-time KV-cache/RTC scheduling, and a full acronym glossary. Linked `CogACT`, `VLA-Adapter`, and `FLEX-π` in `data/open-repos-registry.json`.
- **[π₁ Deep Dive](deep-dives/VLA/Pi1_ActionNative_Deep_Dive.md)** (+ 12 cropped original paper figures in `deep-dives/figures/pi1/`): comprehensive primary-source analysis combining Physical Intelligence's 33-page technical report (*Action-native pre-training for long-horizon reasoning and dexterous control*, `pi1.pdf`) and official blog (`pi.website/blog/pi1`, Dec 16, 2026).
- Added **π₁** to [data/works.tsv](data/works.tsv) (55 → **56** curated works), `data/method-families.mjs`, `data/survey-coordinates.mjs`, late-December frontier watch (`scripts/convergence.mjs`), and [data/open-repos-registry.json](data/open-repos-registry.json) `closedLandmarks` (15 → **16** closed landmarks).
- Deep dives library expanded from 30 → **32 articles** (3 flagship 2026 surveys + 29 model/topic deep dives).
- Fixed cross-platform CI float determinism in [scripts/plates.mjs](scripts/plates.mjs) by rounding SVG coordinates to 2 decimal places.

## [2026-12-23] — Flagship VLA Deep Dives: Diffusion/Flow Matching & π₀ ~ π₀.₇ Bilingual HTML Report

### Added
- **[Diffusion & Flow Matching Deep Dive](deep-dives/VLA/Diffusion_and_Flow_Matching_Deep_Dive.md)** (+ 13 cropped original paper figures in `deep-dives/figures/diffusion_flow_matching/`): end-to-end technical monograph spanning DDPM (`2006.11239`), DDIM (`2010.02502`), Score-Based SDE (`2011.13456`), EDM (`2206.00364`), Rectified Flow (`2209.03003`), Flow Matching (`2210.02747`), DiT (`2212.09748`), Diffusion Policy (`2303.04137`), π₀/RDT-1B/GR00T N1/SmolVLA, Consistency Models & Consistency Policy (`2405.07503`), Shortcut Models (`2410.12557`), MeanFlow (`2505.13447`), FPO (`2510.09976`), and Drift-WAM (`2612.29867`).
- **[π₀ ~ π₁ Series Bilingual Interactive HTML Report](deep-dives/VLA/Pi0_to_Pi1_Series_Deep_Dive.html)** & [Markdown companion](deep-dives/VLA/Pi0_to_Pi1_Series_Deep_Dive.md) (originally `π₀ ~ π₀.₇`, expanded to `π₁` on 2026-12-25): full-screen figure zoom, sticky TOC, and instant **中文 / English** switching covering Physical Intelligence's VLA generations across problem, training data, architecture, training, inference, and limitations.
- Updated `deep-dives` library count from 28 → **30 deep dives** (3 flagship 2026 surveys + 27 model/topic deep dives) and linked `π*0.6 / π0.7` in `data/open-repos-registry.json` to the new series deep dive.

## [2026-12-22] — Late-December 2026 Efficiency, Diagnostics & Ecosystem Refresh

### Added
- **5 curated milestone works** in [data/works.tsv](data/works.tsv) (50 → **55** records), integrated into the family tree, swimlanes, 5-axis coordinate table, and [late-December 2026 frontier watch](docs/convergence.en.md#frontier):
  - **SlotWorld** (`arXiv:2612.32619v1`, family `M`) — Fast object-centric slot world model (~2 orders of magnitude faster rollouts; 29s air-hockey imagination RL).
  - **Act by Drawing** (`arXiv:2612.32223v1`, family `J`) — Renders proprioception and future 6-DoF actions as a canonical pixel "action panel" inside the video canvas with analytical decoding.
  - **Drift-WAM** (`arXiv:2612.29867v1`, family `J`) — One-step WAM without a multi-step teacher via Future Video Alignment + per-component drifting loss (45.5 ms/chunk).
  - **Action-Free Vision Misleads WAMs** (`arXiv:2612.30659v1`, family `E`) — Controlled evidence that biased static-future action-free video collapses WAM success (95.5% → 0.2%) unless action labels cover the condition.
  - **Blind Floor** (`arXiv:2612.34519v1`, family `E`) — Measures 156 visuomotor policies against zeroed-camera blind baselines (62.5–82.1% on LIBERO), showing sighted policies often fall below the blind floor under perturbations.
- **22 verified 2026 open-source repositories** across VLA (+7), WM (+5), and WAM (+10) in [data/open-repos-registry.json](data/open-repos-registry.json) (88 → **110** open-source repos, live-refreshed via GitHub API):
  - VLA: `PEAR` (`mit-han-lab/pear`), `Fast-RUA`, `LingBot-Touch`, `Dobot Nexus`, `VLAct`, `X-Harness`, `FPO`.
  - WM: `WorldAAKit`, `SADL`, `XMimic`, `NoPeWorld`, `AnyMotion (BlinkMimic 2)`.
  - WAM: `OpenWAM (Stanford)`, `AW-0 (Agentic WAM)`, `N₀-TWAM`, `E0.5`, `InternW0-Δ`, `UniWAM`, `UNITAS`, `DexWAM`, `TouchWAM`, `Simple-WAM`.

### Fixed & Refactored
- **Eliminated SVG overflow risk in [scripts/plates.mjs](scripts/plates.mjs)**: replaced hardcoded `E/S` support-layer X-step (`143px`) and fixed canopy height (`452px`) with dynamic layout spacing, and made `timePlate` X-axis spacing auto-fit future years (`2027+`) inside the `1120px` viewBox.
- **Closed UX/accessibility gaps across interactive filters**: added `#row-empty` empty state on `evidence.html` / `evidence.zh.html` ([scripts/research.mjs](scripts/research.mjs), [assets/research.js](assets/research.js)) and unified `/` keyboard search focus across `index.html`, `evidence.html`, `deep-dives.html`, and `repos.html`.
- **Hardened arXiv discovery against HTTP 429/503**: added polite query spacing and automatic retry backoff in [scripts/discover-latest.mjs](scripts/discover-latest.mjs).

## [2026-12-14] — December 2026 Frontier Refresh, Global Refactor & AI Auto-Update Skill

### Added
- **5 curated milestone works** in [data/works.tsv](data/works.tsv) (45 → **50** records), integrated into the family tree, swimlanes, 5-axis coordinate table, and [December 2026 frontier watch](docs/convergence.en.md#frontier):
  - **Atlas (World Labs)** (`arXiv:2612.12474v1`, family `F`) — 14B framewise autoregressive diffusion unifying 3D reconstruction & world generation.
  - **SuperMimic** (`arXiv:2610.28480v3`, `HybridRobotics/supermimic`, family `M`) — Single differentiable world model scaling humanoid whole-body motion tracking.
  - **DejaWorld** (`arXiv:2612.15199v1`, family `F`) — In-context dynamics grounding for action-conditioned world models across unfamiliar embodiments & cameras.
  - **WM4VLA** (`arXiv:2612.17132v2`, family `J`) — World-model forecasting of execution-time observations to offset asynchronous VLA chunk staleness.
  - **WorldMemory** (`arXiv:2612.18403v1`, family `J`) — Native episodic recall unified with future prediction in a single visual diffusion WAM.
- **19 verified 2026 open-source repositories** across VLA (+7), WM (+7), and WAM (+5) in [data/open-repos-registry.json](data/open-repos-registry.json) (69 → **88** open-source repos, live-refreshed via GitHub API), including `OpenDM`, `LingBot-VLA 2.0`, `TurboVLA`, `τ0-VLA`, `StreamPI`, `REKI`, `Alpamayo 2 Edge (Robotics)`, `SuperMimic`, `OpenDW`, `WorldCrafter`, `CleanJepa`, `WorldFoundry`, `Terrain-Grounded Imagination`, `Ropedia W0`, `UnifoLM-WMA`, `Motus2`, `VLA-JEPA`, `LeWAM`, and `Flex-π`.
- **Self-contained pure Node.js automation & governance tooling** (zero npm dependencies):
  - [scripts/discover-latest.mjs](scripts/discover-latest.mjs) — Queries arXiv Atom API + GitHub Search and auto-deduplicates against the Atlas.
  - [scripts/refresh-open-repos.mjs](scripts/refresh-open-repos.mjs) — Live-refreshes GitHub Stars, pushed dates, licenses, and transparent composite scores for all tracked repos.
  - [scripts/validate-repo.mjs](scripts/validate-repo.mjs) — Offline CI validator enforcing cross-registry, README count, deep-dive index, and skill metadata consistency.
  - [package.json](package.json) — Zero-install npm script shortcuts (`build`, `check`, `check:links`, `validate`, `refresh:repos`, `discover`).
- **Reusable AI Auto-Update & Refactor Skill** at [.github/skills/atlas-auto-update/SKILL.md](.github/skills/atlas-auto-update/SKILL.md) with companion audit checklist and bilingual usage instructions in [README.md](README.md) and [README.zh-CN.md](README.zh-CN.md).
- GitHub Issue & PR templates (`.github/ISSUE_TEMPLATE/`, `.github/PULL_REQUEST_TEMPLATE.md`).

### Fixed & Refactored
- **Fixed 7 broken `dossier` paths** in [data/open-repos-registry.json](data/open-repos-registry.json) and patched path slicing in [scripts/sync-from-workspace.py](scripts/sync-from-workspace.py) so closed-source dossier links now render properly on `repos.html` / `repos.zh.html`.
- **Linked World Labs `Marble / Atlas`** in `closedLandmarks` directly to `arXiv:2612.12474` and [Atlas_WorldLabs_Deep_Dive.md](deep-dives/WM/Atlas_WorldLabs_Deep_Dive.md).
- **Eliminated count & date drift**: made [scripts/knowledge.mjs](scripts/knowledge.mjs) compute all counts/dates dynamically, auto-generated [open-repos/README.md](open-repos/README.md) from `data/open-repos-registry.json` (removing stale local-clone wording), and fixed the `24 篇` → `25 篇` heading drift in [deep-dives/README.md](deep-dives/README.md).
- **Hardened & upgraded the offline Markdown reader** ([assets/reader.js](assets/reader.js), [assets/knowledge.css](assets/knowledge.css)): added strict allowlist validation on `?doc=` (blocking external URL injection), added H5 / strikethrough / inline-math styling, one-click code Copy buttons, Prev/Next deep-dive navigation, `/` search focus shortcut, and `#repo-empty` empty state.

## [2026-12-10] — Scalable Deep Dives & Open Repos Library
- Added 28 full paper/code deep dives (3 flagship 2026 surveys + 25 VLA/WM/WAM models including World Labs *Atlas*), 99 cropped primary figures, 11 offline interactive HTML/SVG diagrams, and 69 open-source + 15 closed-source ecosystem entries.
- Added zero-dependency in-browser Markdown reader (`reader.html` / `reader.zh.html`) and hardened `scripts/check-links.mjs` against repository-root escape.

## [2026-11-25] — WAM Convergence & Expanded Research Desk
- Expanded introductory catalog to 45 records, added WAM origins & November frontier watch (`convergence.html`), 9-survey perspectives (`perspectives.html`), 15-direction runtime plates (`runtime.html`), 390-row workbook evidence ledger (`evidence.html`), and versioned PDF shelf catalog (`shelf.html`).

## [2026-11-23] — Initial Release
- Launched bilingual static field guide (`index.html` / `zh.html`), tabletop Cup Lab MPC demo, interactive family tree / trajectory / swimlane plates, and pure-Node static site generator (`scripts/build.mjs`).
