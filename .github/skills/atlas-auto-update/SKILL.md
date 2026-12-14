---
name: atlas-auto-update
description: Use when the user asks to automatically update, refresh, or refactor the Embodied AI × World Models Atlas repository (日常更新, 自动检索最新论文/开源仓库, 全局审视与 refactor). Runs automated arXiv + GitHub discovery, enforces primary-source evidence curation, refreshes live GitHub stars and rankings, updates catalog/registries/frontier watch, audits and refactors repo architecture, and verifies all builds, links, and consistency checks.
---

# Embodied AI × World Models Atlas — Auto-Update & Refactor Skill

Maintain `embodied-world-models-atlas` as a rigorous, zero-drift, publication-grade bilingual research atlas and GitHub repository.

## 1. Execution Modes

Determine which mode fits the user's request (default to **Full Cycle** when unspecified):

| Mode | Scope |
| --- | --- |
| `update` | Discover latest VLA / WM / WAM papers & open-source repos, refresh live GitHub stars/scores, curate verified additions into registries & catalog, rebuild & validate. |
| `refactor` | Audit the entire repository against `references/refactor-and-quality-checklist.md`, eliminate hardcoded drift/dead code/UX or security issues, rebuild & validate. |
| `full` (default) | Run `update` followed by `refactor`, update `CHANGELOG.md`, `EVIDENCE.md`, `CITATION.cff`, and bilingual READMEs, then verify everything end-to-end. |

Verify the repository root contains `scripts/build.mjs`, `data/works.tsv`, and `data/open-repos-registry.json` before making any edits.

---

## 2. Hard Guardrails (Non-Negotiable)

1. **Primary sources only.** Every added paper must be verified via arXiv Atom API, proceedings (PMLR / CVF / RSS / Nature / DOI), or official author repository. Never invent arXiv IDs, author claims, star counts, or benchmark scores.
2. **Never vendor third-party assets.** Never commit cloned third-party source trees, model weights, datasets, or full third-party PDFs. Link upstream (`https://arxiv.org/abs/...`, `https://github.com/...`, `https://huggingface.co/...`).
3. **Preserve epistemological rigor.** Every entry in `data/works.tsv` must state what is predicted, how actions are produced (or not produced), and **one concrete limitation or boundary condition**. Every new frontier call in `scripts/convergence.mjs` must include an explicit disconfirmation condition.
4. **Preserve stable IDs.** Never rename or delete existing `id` values in `data/works.tsv` so existing citations and anchors remain valid.
5. **Single source of truth.** Never hand-edit generated files (`index.html`, `en.html`, `zh.html`, `CATALOG.md`, `open-repos/README.md`, `data/deep-dives-registry.json`, `deep-dives*.html`, `repos*.html`, `reader*.html`, `docs/convergence.*.md`, `assets/convergence.*.svg`, `assets/growth-tree.*.svg`, `assets/panorama.*.svg`). Always edit source data/scripts and run `npm run build`.
6. **Zero npm install.** Keep the build & validation toolchain 100% pure Node.js (20+) with zero external npm dependencies.

---

## 3. End-to-End Workflow

### Phase 1 — Baseline Check
From the repository root:
```sh
git status --short
npm run validate
```
Record any pre-existing drift or warnings before starting updates.

### Phase 2 — Full-Web Discovery (arXiv + GitHub + Optional Web Search)
Run the built-in discovery script (auto-deduplicates against `data/works.tsv`, `data/open-repos-registry.json`, and `data/deep-dives-registry.json`):
```sh
node scripts/discover-latest.mjs --days 45 --min-stars 50
```
Supplement with targeted `gh search repos` or web search when investigating specific breakthroughs (e.g., new flagship labs: Physical Intelligence, NVIDIA GEAR/Cosmos, Google DeepMind, World Labs, Figure AI, Hugging Face LeRobot, Robbyant, GigaAI, Tsinghua, Stanford, UC Berkeley, ETH RSL).

### Phase 3 — Evidence Triage & Curation
For every candidate paper or repository, verify before accepting:
- **Open-source repos (`data/open-repos-registry.json`)**:
  - Must be an official author/lab repository (not a fork, wrapper, or empty placeholder) with real code/weights/benchmarks.
  - Verify via `gh api repos/<owner>/<repo>` (`stargazers_count`, `pushed_at`, `license`, `archived`, README arXiv link).
  - Assign exact `category`: `VLA` | `WM` | `WAM`.
  - Write a crisp Chinese `summary` (15–45 chars) stating the actual mechanism, not marketing hype.
- **Closed-source milestones (`data/open-repos-registry.json` → `closedLandmarks`)**:
  - Add or update only field-defining industrial/academic landmarks; verify `dossier` and `deepDive` paths exist on disk.
- **Core introductory catalog (`data/works.tsv`)**:
  - Keep curated and high-signal (add only works that introduce a genuinely distinct interface, mechanism, counterexample, or deployment insight — typically 2–6 works per monthly/quarterly refresh).
  - For every new row in `data/works.tsv`, you **MUST** also update:
    1. `data/method-families.mjs` — assign the new `id` to **exactly one** reading branch matching its `family` (`M` / `F` / `P` / `J` / `E` / `S`).
    2. `data/survey-coordinates.mjs` — add its 5-axis coordinate entry (`role|target|form|horizon|test`).
    3. `scripts/plates.mjs` — add a concise entry to `short` if `name` is long (>16 chars) so the SVG canopy tree never clips.
- **Frontier watch (`scripts/convergence.mjs`)**:
  - When new papers sharpen a key debate (latency/alignment, memory, cross-body grounding, contact/body dynamics), add or update a dated block in `frontier` with explicit `Reported` vs `Atlas judgment` + disconfirmation criteria, and update the `frontier` heading date.
- **Optional Deep Dive (`deep-dives/<CATEGORY>/<ModelSlug>_Deep_Dive.md`)**:
  - If the user asks for deep dives or a landmark paper warrants one, follow `deep-dives/TEMPLATE.md`, add it to `deep-dives/README.md`, and link its `deepDive` path in `data/open-repos-registry.json`.

### Phase 4 — Live Star Refresh & Metadata Sync
1. Refresh live GitHub stars, pushed dates, licenses, rankings, and transparent composite scores:
   ```sh
   npm run refresh:repos
   ```
2. Update dated metadata where changed:
   - `cutoff` in `scripts/build.mjs` (to today's `YYYY-MM-DD`)
   - `date-released` in `CITATION.cff`
   - Top update note in `EVIDENCE.md`
   - New dated entry in `CHANGELOG.md`
   - `version` in `package.json` (`YYYY.MM.DD`)
   - Synchronized counts, badges, and "What's New" summary in **both** `README.md` and `README.zh-CN.md`

### Phase 5 — Global Repo Audit & Refactor
Consult `references/refactor-and-quality-checklist.md` and perform a structured sweep across:
- **Zero-drift architecture**: verify no scripts hardcode counts/dates that belong in `data/*.json` or `works.tsv`.
- **Link & path integrity**: ensure zero broken internal links, zero workspace-local path leaks (`../open_repos/`, `../papers/`), and zero repo-root escapes.
- **Web UX & security**: inspect `assets/reader.js`, `assets/atlas.js`, `assets/maps.js`, `assets/research.js`, and CSS for XSS/open-fetch hygiene, accessibility (`aria-*`, keyboard focus, reduced motion), and responsive layout.
- **GitHub polish**: verify README scannability, bilingual parity (`README.md` ↔ `README.zh-CN.md`), CI workflow coverage (`.github/workflows/validate.yml`), and clean working tree (no `.DS_Store`, scratch files, or temp logs).

Apply only high-value, surgical refactors — never churn stable code without a concrete quality gain.

### Phase 6 — Rebuild & Full Verification
Run the complete offline validation suite:
```sh
npm run build
npm run validate
for f in assets/*.js scripts/*.mjs data/*.mjs; do node --check "$f"; done
git status --short
git diff --stat
```
All commands must exit `0`. Do **not** commit, push, or declare success if any check fails or any generated file is stale.

### Phase 7 — Commit & Push (`git push`)
Once Phase 6 passes with zero errors and `git status` confirms no stray temporary files:
1. Stage both source and regenerated files (`git add -A`).
2. Create a clear, dated commit summarizing added papers/repos, live star refresh, and refactors (never rewrite history or force-push).
3. Push to the remote default branch so GitHub and GitHub Pages update immediately:
   ```sh
   git add -A
   git commit -m "Update atlas (YYYY-MM-DD): <concise summary of new papers, repos & refactors>"
   git push origin main
   ```
4. Verify `git status` is clean and confirm the pushed commit SHA (and CI status if `gh` is available).

---

## 4. Reporting Format

Conclude every run with a concise, evidence-grounded summary covering:
1. **New Papers & Repos Added** (with verified arXiv IDs / GitHub slugs and live star counts)
2. **Live Refresh Stats** (e.g., `Refreshed N/N open repos as of YYYY-MM-DD`)
3. **Refactors & Fixes Applied** (exact files and root causes resolved)
4. **Verification Evidence** (exact outputs of `npm run build`, `npm run validate`, and JS syntax checks)
5. **Git Push Confirmation** (branch, commit SHA, and remote push status)
