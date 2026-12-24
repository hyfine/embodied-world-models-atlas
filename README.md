<p align="center"><a href="https://hyfine.github.io/embodied-world-models-atlas/"><img src="assets/atlas-mark.svg" width="72" height="72" alt="Field Atlas compass"></a></p>

<h1 align="center">Embodied AI × World Models Atlas</h1>
<p align="center"><strong>From world models to world action models: how learning what happens next can shape what a robot does next.</strong></p>
<p align="center"><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="#ai-auto-update-skill">AI Auto-Update Skill</a></p>

<p align="center">
  <a href="https://github.com/hyfine/embodied-world-models-atlas/actions/workflows/validate.yml"><img src="https://github.com/hyfine/embodied-world-models-atlas/actions/workflows/validate.yml/badge.svg" alt="Validate atlas"></a>
  <a href="https://hyfine.github.io/embodied-world-models-atlas/"><img src="https://img.shields.io/badge/Live_Atlas-GitHub_Pages-1b5d50?style=flat" alt="Live Atlas"></a>
  <a href="CATALOG.md"><img src="https://img.shields.io/badge/Core_Catalog-56_works-184e68?style=flat" alt="56 curated works"></a>
  <a href="https://hyfine.github.io/embodied-world-models-atlas/deep-dives.html"><img src="https://img.shields.io/badge/Deep_Dives-32_articles-4c2c72?style=flat" alt="32 deep dives"></a>
  <a href="https://hyfine.github.io/embodied-world-models-atlas/repos.html"><img src="https://img.shields.io/badge/Open_Repos-110_tracked-7a3e1d?style=flat" alt="110 open repos"></a>
  <a href=".github/skills/atlas-auto-update/SKILL.md"><img src="https://img.shields.io/badge/Agent_Skill-atlas--auto--update-0f766e?style=flat" alt="AI Auto-Update Skill"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-334155?style=flat" alt="MIT License"></a>
</p>

[![Prediction and action meet in cascaded and joint WAMs. Planning and direct policies remain alternatives; measured outcomes test the claim.](assets/convergence.en.svg)](https://hyfine.github.io/embodied-world-models-atlas/convergence.html#origins)

Imagine a robot opening a drawer. A predictor can show the drawer opening without knowing where to grip. A policy can learn a useful pull without drawing the next frame. A **World Action Model (WAM)** couples a measurable future—an image, motion or learned state—to the production of actions. The coupling may cross two modules or live in a jointly trained model. It does **not** guarantee that the imagined pull works. [Definition and architecture: Wang et al., Fig. 3, §§2–4](https://arxiv.org/abs/2605.12090v1) · [What would establish decision utility: Yao et al., Table 4](https://arxiv.org/abs/2609.16697v1).

**Is WAM the frontier?** It is **one active frontier**, not a replacement for all policies or planners. In 2023 [UniPi](https://arxiv.org/abs/2302.00111) passed a video plan to an action decoder while [GR-1](https://arxiv.org/abs/2312.13139) learned future images and actions together. By 2026 [DreamZero](https://arxiv.org/abs/2602.15922) and [Fast-WAM](https://arxiv.org/abs/2603.16666v2) illustrated different ways of paying for foresight at execution. A newer paper is not necessarily a better controller.

**Choose a depth:** [Origins in five stops](docs/convergence.en.md#origins) · [Four research routes with primary papers](docs/convergence.en.md#research-routes) · [December 2026 findings and falsifiable forecasts](docs/convergence.en.md#frontier) · [Glossary](docs/convergence.en.md#terms).

**What's new (`2026-12-24`, [full changelog](CHANGELOG.md)):**
- **NEW Monograph — [Embodied Action Expert Architectures (6 Generations)](deep-dives/VLA/Embodied_Action_Expert_Architectures_Deep_Dive.md)** ([Web Reader](https://hyfine.github.io/embodied-world-models-atlas/reader.html?doc=deep-dives%2FVLA%2FEmbodied_Action_Expert_Architectures_Deep_Dive.md), +12 architecture figures): traces six generations from discrete/parallel heads (`OpenVLA-OFT`) and visuomotor heads (`ACT`/`DP`/`Octo`) to decoupled DiTs (`CogACT`/`GR00T N1`/`VLA-Adapter`), shared-attention MoT (`Transfusion`/`MoT`/`π₀~π₀.₅`/`HybridVLA`), tri-expert video-action-value MoT (`Motus`/`Fast-WAM`/`FLEX-π`/`π₁`), and sparse/one-step DiTs (`PSF`/`Drift-WAM`).
- **NEW Flagship Deep Dive — Physical Intelligence [π₁](deep-dives/VLA/Pi1_ActionNative_Deep_Dive.md)** ([Web Reader](https://hyfine.github.io/embodied-world-models-atlas/reader.html?doc=deep-dives%2FVLA%2FPi1_ActionNative_Deep_Dive.md), +12 cropped figures): grounded in the 33-page `pi1.pdf` technical report & official blog (`pi.website/blog/pi1`), dissecting 8B action-native pre-training that extends the 50% physical task horizon to **6 min 53 s** (10.6× π₀.₇). Added to core catalog (55 → **56** works) & closed landmarks (15 → **16**).
- **Recent VLA Monographs (`2026-12-23`, 32 total deep dives)**: [**Diffusion & Flow Matching Deep Dive**](deep-dives/VLA/Diffusion_and_Flow_Matching_Deep_Dive.md) (13 papers, 13 figures, full acronym glossary) & [**π₀ ~ π₀.₇ Series Bilingual Interactive HTML Report (ZH / EN)**](https://hyfine.github.io/embodied-world-models-atlas/deep-dives/VLA/Pi0_to_Pi07_Series_Deep_Dive.html) (9 papers, 19 figures).

**[Start with the reading guide →](https://hyfine.github.io/embodied-world-models-atlas/research.html#contract)** Identify the inputs and outputs, [compare what actually runs](https://hyfine.github.io/embodied-world-models-atlas/research.html#coupling), then [design a test that could disprove the claim](https://hyfine.github.io/embodied-world-models-atlas/research.html#claim-test). Use the map and source index when you need a specific method or edition.

**[Explore the decision routes ↗](https://hyfine.github.io/embodied-world-models-atlas/#family-tree)**　·　[Browse 32 Deep Dives (Surveys + VLA/WM/WAM)](https://hyfine.github.io/embodied-world-models-atlas/deep-dives.html)　·　[Explore 110 Open Repos](https://hyfine.github.io/embodied-world-models-atlas/repos.html)　·　[Compare nine survey perspectives](https://hyfine.github.io/embodied-world-models-atlas/perspectives.html)

### Deep Dives & Open-Source Library (Scalable Edition · 2026-12)

Beyond the introductory map, this repository hosts a continuously growing library of full-paper & code deep dives plus curated open-source ecosystem benchmarks:

| Library | Interactive Web Portal | GitHub Directory & Downloads | Highlights |
|---|---|---|---|
| **Deep Dives (`deep-dives/`)** | [Deep Dives Hub](https://hyfine.github.io/embodied-world-models-atlas/deep-dives.html) · [中文版](https://hyfine.github.io/embodied-world-models-atlas/deep-dives.zh.html) | [deep-dives/README.md](deep-dives/README.md) · [TEMPLATE.md](deep-dives/TEMPLATE.md) | **32 deep dives**: **3 flagship 2026 Survey Deep Dives** (VLA `2611.18372`, WM `2609.16697`, WAM `2606.20781`) + **29 model/topic deep dives** across `VLA/` (incl. **Embodied Action Expert Architectures**, **π₁ Action-Native**, **Diffusion & Flow Matching**, and **π₀ ~ π₀.₇ Bilingual HTML Report**), `WM/` (incl. World Labs **Atlas** `2612.12474`), and `WAM/`, complete with cropped paper figures and offline interactive SVG/HTML diagrams. |
| **Open-Source Repos (`open-repos/`)** | [Open Repos Explorer](https://hyfine.github.io/embodied-world-models-atlas/repos.html) · [中文版](https://hyfine.github.io/embodied-world-models-atlas/repos.zh.html) | [open-repos/README.md](open-repos/README.md) · [VLA Excel](open-repos/VLA_OpenSource_Repos_2026.xlsx) · [WM Excel](open-repos/WM_OpenSource_Repos_2026.xlsx) · [WAM Excel](open-repos/WAM_OpenSource_Repos_2026.xlsx) | **110 open-source repositories** ranked by live GitHub Stars & recency (auto-synced from `data/open-repos-registry.json`) + **16 high-impact closed-source landmarks** (incl. **π₁**), linked 1-to-1 with deep dives. |

> **Scalable repo architecture:** Drop any new deep dive into `deep-dives/<CATEGORY>/<Model>_Deep_Dive.md` (see [TEMPLATE.md](deep-dives/TEMPLATE.md) and [CONTRIBUTING.md](CONTRIBUTING.md)) and run `npm run build` (`node scripts/build.mjs`) — the registry (`data/deep-dives-registry.json`), catalog pages, `open-repos/README.md`, and in-browser Markdown reader update automatically with zero external npm dependencies.

<a id="ai-auto-update-skill"></a>

### AI Auto-Update & Refactor Skill (`atlas-auto-update`)

This repository ships a reusable **Agent Skill** at [`.github/skills/atlas-auto-update/SKILL.md`](.github/skills/atlas-auto-update/SKILL.md) (with its audit checklist in [`references/refactor-and-quality-checklist.md`](.github/skills/atlas-auto-update/references/refactor-and-quality-checklist.md)) so an AI coding agent can autonomously discover new arXiv papers & GitHub repositories, refresh live stars, audit/refactor the codebase, rebuild the static site, run the full validation suite, and commit & `git push` to publish updates automatically.

#### Option 1 — Invoke via GitHub Copilot (VS Code / Copilot CLI)
Because the skill lives in `.github/skills/atlas-auto-update/SKILL.md`, GitHub Copilot discovers it automatically whenever you open this repository (or install it globally via `cp -R .github/skills/atlas-auto-update ~/.copilot/skills/`). Simply prompt:

```text
Use the atlas-auto-update skill to run a full update and refactor on this repository:
discover the latest VLA/WM/WAM papers and open-source repos, refresh live GitHub stars,
curate verified additions, audit for drift or refactor opportunities, rebuild, validate, and git push.
```

Targeted mode prompts:
- **Weekly content refresh only:** `Use atlas-auto-update in update mode (last 30 days) to add verified new papers/repos, refresh stars, rebuild, and validate.`
- **Code & architecture audit only:** `Use atlas-auto-update in refactor mode to audit data consistency, reader UX/security, links, and bilingual README parity.`

#### Option 2 — Use with Claude Code, Cursor, or OpenAI Codex
Point the agent directly to the skill file in your prompt:

```text
Read .github/skills/atlas-auto-update/SKILL.md and .github/skills/atlas-auto-update/references/refactor-and-quality-checklist.md, then execute the full update + refactor workflow on this repo.
```

#### Option 3 — Run the Zero-Dependency CLI Pipeline Manually
Requires only **Node.js 20+** (no `npm install`) and an authenticated `gh` CLI for GitHub star/search queries:

```sh
npm run discover       # 1. Query arXiv Atom API + GitHub Search, auto-deduped against the Atlas
npm run refresh:repos  # 2. Refresh live GitHub stars, pushed dates, licenses & composite scores
npm run build          # 3. Rebuild all bilingual HTML pages, SVGs, CATALOG.md & open-repos/README.md
npm run validate       # 4. Run offline build --check, link checker & cross-registry consistency audit
```

### Research desk · expanded edition

[Taxonomy audit: nine local survey editions](docs/taxonomy-review.md) · [What each direction’s exemplars actually represent](https://hyfine.github.io/embodied-world-models-atlas/runtime.html). The workbook codes mix mechanisms, domains and resources; they are navigation aids, not competing model classes.

| Choose a question | Where to go |
|---|---|
| What changes between predicting the next frame, planning and producing an action? | [Cross-family synthesis](https://hyfine.github.io/embodied-world-models-atlas/research.html) |
| What actually runs in each of the 15 workbook categories? | [Choose a system on the homepage](https://hyfine.github.io/embodied-world-models-atlas/#system-studio) or [browse all schematics](https://hyfine.github.io/embodied-world-models-atlas/runtime.html). Trace signals between modules, distinguish internal updates from measured feedback, then check the cited paper. |
| What was examined for a particular paper, model or repository? | [Search the 320 main + 70 supplementary rows by source and reading depth](https://hyfine.github.io/embodied-world-models-atlas/evidence.html) |
| Which PDF edition was used or collected? | [Versioned local-library catalog](https://hyfine.github.io/embodied-world-models-atlas/shelf.html) · [close reading of the supplied WAM survey](docs/wam-survey-deep-dive.md) |

The 56 records below form the **introductory map**, not the denominator of the larger bibliography. A row, a verified artifact, a PDF on disk and a cover-to-cover reading are four different things.

[![Four decision routes above two support layers for infrastructure and surveys](assets/growth-tree.en.svg)](https://hyfine.github.io/embodied-world-models-atlas/#family-tree)

**Read the canopy as four questions**, not four disjoint model classes: what predicts, what plans, what acts, and what couples futures to actions? Infrastructure and surveys sit below, not beside controllers. Each work has one address on the map; its evidence card can show several roles. No branch asserts technical descent.

**See the field before reading the papers:** [replay the timeline](https://hyfine.github.io/embodied-world-models-atlas/#trajectory) · [compare family swimlanes](https://hyfine.github.io/embodied-world-models-atlas/#swimlanes) · [open the family tree](https://hyfine.github.io/embodied-world-models-atlas/#family-tree). Then follow one [architecture plate](https://hyfine.github.io/embodied-world-models-atlas/#architectures) to a [paper-to-code deep dive](docs/deep-dives.en.md).

| Time | Route | What to take away |
|---|---|---|
| **3 minutes** | [Try the tabletop experiment](https://hyfine.github.io/embodied-world-models-atlas/#cup-lab) | Choose wait, gentle push or hard push; see why a predictor is not a policy |
| **15 minutes** | [Read the two histories and family tree](docs/guide.en.md) | Identify inputs, outputs and failure conditions for PlaNet, Diffusion Policy, V-JEPA 2-AC and DreamZero |
| **30 minutes** | [Explore the research library](https://hyfine.github.io/embodied-world-models-atlas/#library) → [request an experimental receipt](docs/outlook.en.md) | Trace papers to code and weights; separate visual fidelity, partial progress and physical success |

### One table, four approaches

[![Top lane: a policy maps an observation to an action. Bottom lane: a planner compares three predicted endpoints and picks the push closest to goal 8. Both observe again after acting.](assets/decision-loop.svg)](https://hyfine.github.io/embodied-world-models-atlas/#decision-loop)

Follow the bright paths from left to right. The top lane emits a push; the bottom lane first compares waiting, a gentle push and a hard push. **7 is a prediction; 4 is what the robot actually observes.** These are teaching values, not benchmark data. [Replay the decision ↗](https://hyfine.github.io/embodied-world-models-atlas/#decision-loop)

| At the cup | Reading family | Start with |
|---|---|---|
| **Try several pushes in imagination before choosing** | M · Model-based decisions. Separate decision-time search from training-time imagination | [PlaNet](CATALOG.md#planet) · [DreamerV3](CATALOG.md#dreamerv3) |
| **Predict future observations or sufficient features** | F · Ask whether predictions change *correctly* when actions change | [Visual Foresight](CATALOG.md#foresight) · [V-JEPA 2-AC](CATALOG.md#vjepa2) |
| **Learn actions directly from demonstrations** | P · Skills, action tokens and continuous chunks. A policy need not predict a future scene | [Diffusion Policy](CATALOG.md#diffusion-policy) · [OpenVLA](CATALOG.md#openvla) · [π0](CATALOG.md#pi0) |
| **Couple a visual future to executable actions** | J · Joint generation and a separately trained inverse-dynamics interface are different designs | [DreamZero](CATALOG.md#dreamzero) · [GE-Act 2.0](CATALOG.md#geact) |

E covers environments, data and evaluation; S covers other surveys. Navigation, quadruped locomotion and visuotactile grasping offer counterexamples to equating embodied AI with tabletop manipulation.

### Our current call

**Before asking “does this video look real?”, swap the proposed action and ask whether the predicted consequence changes correctly.** [DreamTrue](CATALOG.md#dreamtrue) studies action following; [SIMPLER](CATALOG.md#simpler) tests simulation against physical policy rankings. The first check does not replace the second. [Four falsifiable calls →](docs/outlook.en.md)

### Coverage and reuse

**2026-12-24 introductory edition:** [56 curated records spanning 1991–2026](CATALOG.md). The [larger workbook and PDF-shelf snapshot](EVIDENCE.md) is separately versioned. This is a cross-platform selection, **not an exhaustive index or an independent replication**.

- One [machine-readable TSV](data/works.tsv) drives the [bilingual catalog](CATALOG.md) and both static pages; [data/open-repos-registry.json](data/open-repos-registry.json) drives `repos.html`, `repos.zh.html`, and [open-repos/README.md](open-repos/README.md).
- [Inclusion rules and version distinctions](EVIDENCE.md) · [Changelog](CHANGELOG.md) · [Contribute](CONTRIBUTING.md) · [Cite](CITATION.cff) · [License](LICENSE).
- No `npm install` or model download needed. Open `index.html` locally for the offline explorer. Rebuild with `npm run build` and validate with `npm run validate`.
