#!/usr/bin/env python3
"""Sync workspace deep_dives/ and open_repos/ docs into embodied-world-models-atlas.

Usage (from repo root):
  python3 scripts/sync-from-workspace.py
  python3 scripts/sync-from-workspace.py --workspace ..

Design principles:
  1. Never copy third-party cloned git repos from ../open_repos/<CAT>/<repo>.
  2. Never copy copyrighted PDFs from ../papers/.
  3. Rewrite workspace-local links (../../papers/*.pdf#page=N, ../open_repos/*,
     ../deep_dives/*) into valid repo-relative or upstream arXiv/GitHub URLs so
     every synced Markdown file has zero broken links on GitHub and Pages.
  4. Parse the three open-repos Excel workbooks into data/open-repos-registry.json
     so Node.js scripts/build.mjs remains 100% pure Node with zero Python dep in CI.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import urllib.parse
from pathlib import Path

import openpyxl

REPO_ROOT = Path(__file__).resolve().parent.parent

# Known filename -> arXiv PDF URL map built dynamically from ../papers/INDEX.md + manifest.json + overrides
EXTRA_PDF_ARXIV = {
    '261113_VLA-LifeCycle-Survey_Vision-Language-Action Models A Life-Cycle Survey of Design, Training and Deployment.pdf': '2611.18372v2',
    '260618_WAM-NUS-Survey_World Action Models A Survey.pdf': '2606.20781v1',
    '260913_WAM-RobotControl-Survey_World-Action Models for Robot Learning and Control A Survey.pdf': '2609.16074v1',
    '260915_PCA-Survey_World Models for Embodied Intelligence From Plausible to Controllable to Actionable.pdf': '2609.16697v1',
    '260512_WAM-Survey_World Action Models The Next Frontier in Embodied AI.pdf': '2605.12090v1',
    '261208_Atlas_Atlas Autoregressive View Synthesis from Reconstruction to Generation.pdf': '2612.12474v1',
}


def build_pdf_arxiv_map(workspace: Path) -> dict[str, str]:
    mapping: dict[str, str] = {}
    manifest_path = workspace / 'papers' / 'manifest.json'
    if manifest_path.exists():
        data = json.loads(manifest_path.read_text(encoding='utf-8'))
        items = data if isinstance(data, list) else data.get('items', data.get('papers', []))
        for item in items:
            if not isinstance(item, dict):
                continue
            f = item.get('file') or item.get('path') or ''
            src = item.get('source') or item.get('arxiv') or item.get('url') or ''
            m = re.search(r'(\d{4}\.\d{4,5}(?:v\d+)?)', src)
            if f and m:
                mapping[Path(f).name] = m.group(1)
    index_path = workspace / 'papers' / 'INDEX.md'
    if index_path.exists():
        txt = index_path.read_text(encoding='utf-8', errors='replace')
        for m in re.finditer(r'\]\(([^)]+\.pdf)\)[^\n]*?arxiv\.org/(?:pdf|abs)/(\d{4}\.\d{4,5}(?:v\d+)?)', txt):
            fname = Path(urllib.parse.unquote(m.group(1))).name
            mapping[fname] = m.group(2)
    mapping.update(EXTRA_PDF_ARXIV)
    return mapping


def parse_open_repos_excels(open_repos_src: Path) -> dict:
    categories = [
        ('VLA', 'VLA_OpenSource_Repos_2026.xlsx'),
        ('WM', 'WM_OpenSource_Repos_2026.xlsx'),
        ('WAM', 'WAM_OpenSource_Repos_2026.xlsx'),
    ]
    open_items = []
    closed_items = []
    github_by_local: dict[str, str] = {}

    for cat, fname in categories:
        xlsx = open_repos_src / fname
        if not xlsx.exists():
            continue
        wb = openpyxl.load_workbook(xlsx, data_only=True)
        # Sheet 1: Open Source Sorted
        ws1 = wb[wb.sheetnames[0]]
        rows1 = list(ws1.iter_rows(values_only=True))
        header_idx = next((i for i, r in enumerate(rows1) if r and any(str(c or '').strip() in ('Rank', '排名') for c in r)), 2)
        headers1 = [str(c or '').strip() for c in rows1[header_idx]]
        for r in rows1[header_idx + 1:]:
            if not r or not any(r):
                continue
            row = {headers1[i]: r[i] for i in range(min(len(headers1), len(r)))}
            repo = str(row.get('GitHub Slug') or row.get('GitHub Repo') or '').strip()
            name = str(row.get('Method / Repo') or row.get('Model / Project') or repo.split('/')[-1]).strip()
            if not name or name.startswith('排序'):
                continue
            stars_raw = row.get('Stars (2026-12)') or row.get('Stars') or 0
            try:
                stars = int(str(stars_raw).replace(',', '').strip())
            except Exception:
                stars = 0
            score_raw = row.get('综合分') or row.get('Score') or 0
            try:
                score = round(float(score_raw), 2)
            except Exception:
                score = 0.0
            dd_raw = str(row.get('Deep Dive 路径') or row.get('Deep Dive') or '').strip()
            dd_norm = ''
            if dd_raw and dd_raw not in ('-', '—', 'None'):
                dd_norm = dd_raw.replace('../deep_dives/', 'deep-dives/').replace('deep_dives/', 'deep-dives/')
            cloned_raw = str(row.get('本地克隆状态') or row.get('是否已 Clone') or '').strip()
            url = str(row.get('GitHub URL') or '').strip() or (f'https://github.com/{repo}' if repo and '/' in repo else '')
            if repo and '/' in repo and url:
                github_by_local[f'{cat}/{repo.split("/")[-1]}'] = url
            open_items.append({
                'category': cat,
                'rank': int(row.get('Rank') or row.get('排名') or len(open_items) + 1),
                'name': name,
                'repo': repo,
                'github': url,
                'org': str(row.get('机构') or row.get('机构 / 团队') or '').strip(),
                'stars': stars,
                'date': str(row.get('发布月份') or row.get('最近更新') or '').strip()[:10],
                'updated': str(row.get('最近更新') or '').strip()[:10],
                'license': str(row.get('License') or '').strip(),
                'score': score,
                'cloned': '已克隆' in cloned_raw,
                'summary': str(row.get('核心架构 / 技术特点') or row.get('价值与选型说明') or '').strip(),
                'paper': str(row.get('Paper URL') or '').strip(),
                'deepDive': dd_norm,
            })

        # Sheet 2: High Impact Closed
        if len(wb.sheetnames) > 1:
            ws2 = wb[wb.sheetnames[1]]
            rows2 = list(ws2.iter_rows(values_only=True))
            h2_idx = next((i for i, r in enumerate(rows2) if r and any('Method' in str(c or '') for c in r)), 1)
            headers2 = [str(c or '').strip() for c in rows2[h2_idx]]
            for r in rows2[h2_idx + 1:]:
                if not r or not any(r):
                    continue
                row = {headers2[i]: r[i] for i in range(min(len(headers2), len(r)))}
                name = str(row.get('Method / Model') or '').strip()
                if not name:
                    continue
                dd_raw = str(row.get('Deep Dive 路径') or '').strip()
                dd_norm = dd_raw.replace('../deep_dives/', 'deep-dives/').replace('deep_dives/', 'deep-dives/') if dd_raw and dd_raw not in ('-', '—', 'None') else ''
                dossier_raw = str(row.get('本地归档目录') or '').strip()
                dossier_norm = ''
                if dossier_raw and 'closed_source' in dossier_raw:
                    # e.g. VLA/closed_source/RT-2 -> open-repos/closed-source/VLA/RT-2/README.md
                    parts = Path(dossier_raw.strip('/')).parts
                    if len(parts) >= 3:
                        dossier_norm = f'open-repos/closed-source/{parts[0]}/{parts[2]}/README.md'
                closed_items.append({
                    'category': cat,
                    'name': name,
                    'org': str(row.get('机构') or '').strip(),
                    'date': str(row.get('时间') or '').strip(),
                    'venue': str(row.get('发表载体') or '').strip(),
                    'summary': str(row.get('核心贡献与行业影响') or '').strip(),
                    'link': str(row.get('官方 Paper / Blog 链接') or '').strip(),
                    'dossier': dossier_norm,
                    'deepDive': dd_norm,
                })

    return {
        'generatedFrom': [f'open-repos/{f}' for _, f in categories],
        'counts': {
            'openTotal': len(open_items),
            'closedTotal': len(closed_items),
            'byCategory': {
                cat: {
                    'open': sum(1 for x in open_items if x['category'] == cat),
                    'closed': sum(1 for x in closed_items if x['category'] == cat),
                }
                for cat, _ in categories
            },
        },
        'openRepos': open_items,
        'closedLandmarks': closed_items,
        '_githubByLocal': github_by_local,
    }


def rewrite_markdown_links(
    text: str,
    rel_to_repo: Path,
    pdf_map: dict[str, str],
    github_by_local: dict[str, str],
) -> str:
    depth = len(rel_to_repo.parts) - 1
    to_root = '../' * depth

    def transform_url(url: str) -> str:
        if url.startswith(('http://', 'https://', 'mailto:', '#')):
            return url
        path_part, sep, frag = url.partition('#')
        decoded = urllib.parse.unquote(path_part)

        # 1. Local PDF shelf links -> upstream arXiv PDF (preserving #page=N!)
        if 'papers/' in decoded and decoded.endswith('.pdf'):
            fname = Path(decoded).name
            aid = pdf_map.get(fname)
            if not aid:
                # Fallback: search for arXiv id embedded in text? no, keep shelf pointer
                return f'{to_root}shelf.html'
            return f'https://arxiv.org/pdf/{aid}{("#" + frag) if frag else ""}'

        # 2. Local papers/INDEX.md or papers/<subdir> directory links -> Atlas PDF shelf
        if decoded.endswith('papers/INDEX.md') or ('papers/' in decoded and not decoded.endswith('.pdf')):
            return f'{to_root}shelf.zh.html'

        # 3. Local benchmarks -> Atlas evidence/evaluation desk
        if 'benchmarks/' in decoded:
            return f'{to_root}evidence.zh.html'

        # 4. Local open_repos links
        if 'open_repos/' in decoded:
            sub = decoded.split('open_repos/', 1)[1]
            if sub in ('README.md', ''):
                return f'{to_root}open-repos/README.md'
            if sub.endswith('.xlsx'):
                return f'{to_root}open-repos/{sub}'
            m = re.match(r'^(VLA|WM|WAM)/closed_source(?:/(.+))?$', sub)
            if m:
                cat, rest = m.group(1), m.group(2)
                if not rest:
                    return f'{to_root}open-repos/README.md'
                return f'{to_root}open-repos/closed-source/{cat}/{rest}'
            m_repo = re.match(r'^(VLA|WM|WAM)/([^/]+)', sub)
            if m_repo:
                key = f'{m_repo.group(1)}/{m_repo.group(2)}'
                if key in github_by_local:
                    return github_by_local[key]
            return f'{to_root}open-repos/README.md'

        # 5. Local deep_dives references from open-repos/README.md or closed-source dossiers
        if 'deep_dives/' in decoded:
            sub = decoded.split('deep_dives/', 1)[1]
            return f'{to_root}deep-dives/{sub}'

        # 6. Inside open-repos/README.md: ./VLA/lerobot or ./VLA/closed_source
        if rel_to_repo == Path('open-repos/README.md'):
            m_cs = re.match(r'^\./(VLA|WM|WAM)/closed_source$', decoded)
            if m_cs:
                return f'./closed-source/{m_cs.group(1)}'
            m_loc = re.match(r'^\./(VLA|WM|WAM)/([^/]+)$', decoded)
            if m_loc:
                key = f'{m_loc.group(1)}/{m_loc.group(2)}'
                if key in github_by_local:
                    return github_by_local[key]

        return url

    # Rewrite inline links/images: [text](url) and [text](<url>)
    def repl_inline(m: re.Match) -> str:
        prefix, angle_open, url, rest = m.group(1), m.group(2), m.group(3), m.group(4)
        new_url = transform_url(url)
        if angle_open:
            return f'{prefix}<{new_url}>{rest}'
        return f'{prefix}{new_url}{rest}'

    text = re.sub(r'(\]\()(<)?([^\s)>]+)(>?(?:\s+"[^"]*")?\))', repl_inline, text)

    # Rewrite reference-style link definitions: [id]: url
    def repl_ref(m: re.Match) -> str:
        prefix, angle_open, url, suffix = m.group(1), m.group(2), m.group(3), m.group(4)
        new_url = transform_url(url)
        return f'{prefix}{"<" if angle_open else ""}{new_url}{">" if angle_open else ""}{suffix}'

    text = re.sub(r'^(\[[^\]]+\]:\s*)(<)?([^\s>]+)(>?[^\n]*)$', repl_ref, text, flags=re.M)
    return text


def sync_all(workspace: Path) -> None:
    dd_src = workspace / 'deep_dives'
    or_src = workspace / 'open_repos'
    assert dd_src.is_dir(), f'Missing {dd_src}'
    assert or_src.is_dir(), f'Missing {or_src}'

    pdf_map = build_pdf_arxiv_map(workspace)
    or_registry = parse_open_repos_excels(or_src)
    github_by_local = or_registry.pop('_githubByLocal')

    # Add manual local-dir fallback aliases if any repo folder name differs from GitHub slug
    github_by_local.setdefault('VLA/RoboticsDiffusionTransformer', 'https://github.com/thu-ml/RoboticsDiffusionTransformer')
    github_by_local.setdefault('WM/Matrix-Game', 'https://github.com/SkyworkAI/Matrix-Game')
    github_by_local.setdefault('WAM/FastWAM', 'https://github.com/yuantianyuan01/FastWAM')

    # 1. Sync deep_dives -> deep-dives (preserving TEMPLATE.md!)
    dd_dst = REPO_ROOT / 'deep-dives'
    dd_dst.mkdir(parents=True, exist_ok=True)
    synced_md = 0
    synced_assets = 0

    for src_path in sorted(dd_src.rglob('*')):
        if src_path.name == '.DS_Store' or src_path.name.startswith('.tmp'):
            continue
        rel = src_path.relative_to(dd_src)
        dst_path = dd_dst / rel
        if src_path.is_dir():
            dst_path.mkdir(parents=True, exist_ok=True)
            continue
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        if src_path.suffix.lower() == '.md':
            raw = src_path.read_text(encoding='utf-8')
            fixed = rewrite_markdown_links(raw, Path('deep-dives') / rel, pdf_map, github_by_local)
            dst_path.write_text(fixed, encoding='utf-8')
            synced_md += 1
        else:
            shutil.copy2(src_path, dst_path)
            synced_assets += 1

    # 2. Sync open_repos docs ONLY -> open-repos/
    or_dst = REPO_ROOT / 'open-repos'
    or_dst.mkdir(parents=True, exist_ok=True)

    # README.md
    or_readme = (or_src / 'README.md').read_text(encoding='utf-8')
    or_readme_fixed = rewrite_markdown_links(or_readme, Path('open-repos/README.md'), pdf_map, github_by_local)
    # Remove broken references to local cloned folders in explanatory note
    (or_dst / 'README.md').write_text(or_readme_fixed, encoding='utf-8')

    # Excel workbooks
    for xlsx in sorted(or_src.glob('*.xlsx')):
        shutil.copy2(xlsx, or_dst / xlsx.name)

    # Closed-source dossiers (flatten VLA/closed_source/<Model> -> open-repos/closed-source/VLA/<Model>)
    dossiers_count = 0
    for cat in ('VLA', 'WM', 'WAM'):
        cs_src = or_src / cat / 'closed_source'
        if not cs_src.is_dir():
            continue
        for md in sorted(cs_src.rglob('*.md')):
            rel_cs = md.relative_to(cs_src)
            dst_md = or_dst / 'closed-source' / cat / rel_cs
            dst_md.parent.mkdir(parents=True, exist_ok=True)
            raw = md.read_text(encoding='utf-8')
            fixed = rewrite_markdown_links(raw, Path('open-repos/closed-source') / cat / rel_cs, pdf_map, github_by_local)
            dst_md.write_text(fixed, encoding='utf-8')
            dossiers_count += 1

    # Write data/open-repos-registry.json
    reg_path = REPO_ROOT / 'data' / 'open-repos-registry.json'
    reg_path.write_text(json.dumps(or_registry, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    print(
        f'Synced {synced_md} deep-dive Markdowns, {synced_assets} figures/diagrams, '
        f'{dossiers_count} closed-source dossiers, 3 Excel summaries -> '
        f'open-repos-registry.json ({or_registry["counts"]["openTotal"]} open + '
        f'{or_registry["counts"]["closedTotal"]} closed).'
    )


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--workspace', type=Path, default=REPO_ROOT.parent)
    args = parser.parse_args()
    sync_all(args.workspace.resolve())
