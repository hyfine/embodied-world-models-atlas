import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {posix as pathPosix} from 'node:path';
import assert from 'node:assert/strict';

const ROOT = 'https://github.com/hyfine/embodied-world-models-atlas';
const CAT_ORDER = ['SURVEY', 'VLA', 'WM', 'WAM'];
const CAT_META = {
  SURVEY: ['旗舰综述精读', 'Flagship Survey Deep Dives', '覆盖 VLA / WM / WAM 三大方向最新旗舰综述，附原文高清图与自包含交互图解包'],
  VLA: ['VLA 核心算法精读', 'VLA Deep Dives', '视觉-语言-动作基础模型：源码级架构、动作表示、实时分块与跨本体训练'],
  WM: ['世界模型 (WM) 精读', 'World Model Deep Dives', '涵盖潜动力学 MBRL、JEPA 表征预测、交互视频模拟与 3D 空间视图合成世界模型'],
  WAM: ['世界动作模型 (WAM) 精读', 'World Action Model Deep Dives', '将未来世界预测与动作生成耦合：级联、联合去噪、免渲染推理与统一扩散'],
};
const CAT_DESC_EN = {
  SURVEY: 'Cover-to-cover readings of the latest flagship VLA, WM, and WAM surveys with original paper figures and offline interactive SVG/HTML diagrams.',
  VLA: 'Code-and-paper deep dives into Vision-Language-Action policies: tokenization, flow matching, real-time chunking, and cross-embodiment training.',
  WM: 'Latent MBRL, JEPA predictive representations, interactive video simulators, and 3D autoregressive view-synthesis world models.',
  WAM: 'Coupling future prediction with motor control across cascaded, joint diffusion, latent-only, and fast test-time WAM architectures.',
};

const esc = s => String(s ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function resolveRepoPath(fromFile, rawRel) {
  const clean = decodeURIComponent(rawRel.split('#')[0].split('?')[0]);
  return pathPosix.normalize(pathPosix.join(pathPosix.dirname(fromFile), clean));
}

function cleanSnippet(s) {
  return s
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]+\]/g, '$1')
    .replace(/[*`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSummary(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  // 1. Prefer an explicit "一句话主旨" or "核心定位" bullet/blockquote
  for (const line of lines.slice(0, 120)) {
    if (/(?:一句话主旨|核心主旨|核心定位|核心贡献)/.test(line)) {
      const cleaned = cleanSnippet(line.replace(/^[-*>\s]+/, '').replace(/^(?:一句话主旨|核心主旨|核心定位|核心贡献)(?:（[^）]*）)?[：:]\s*/, ''));
      if (cleaned.length >= 24) return cleaned.slice(0, 220);
    }
  }
  // 2. Otherwise first prose paragraph after H1 that isn't metadata
  let inFront = false;
  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith('<!--')) { inFront = true; continue; }
    if (inFront) { if (t.includes('-->')) inFront = false; continue; }
    if (!t || t.startsWith('#') || t.startsWith('>') || t.startsWith('|') || t.startsWith('---') || t.startsWith('![') || t.startsWith('- [')) continue;
    const cleaned = cleanSnippet(t);
    if (cleaned.length >= 28) return cleaned.slice(0, 220);
  }
  return '';
}

function extractDate(md, filename) {
  // Prefer explicit YYYY-MM-DD in header metadata (first 35 lines)
  const head = md.split('\n').slice(0, 35).join('\n');
  const full = head.match(/\b(202\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))\b/);
  if (full) return full[1];
  const ym = head.match(/\b(202\d-(?:0[1-9]|1[0-2]))\b/);
  if (ym) return `${ym[1]}-01`;
  // Infer from arXiv ID (YYMM.NNNNN)
  const aid = head.match(/\b(2[0-6])(0[1-9]|1[0-2])\.\d{4,5}/);
  if (aid) return `20${aid[1]}-${aid[2]}-01`;
  const fy = filename.match(/(202\d)/);
  if (fy) return `${fy[1]}-01-01`;
  return '2026-01-01';
}

function diagramLabel(htmlPath) {
  const base = pathPosix.basename(htmlPath, '.html');
  if (/family-tree/i.test(base)) return ['家族树交互图', 'Family tree'];
  if (/timeline|swimlane/i.test(base)) return ['时间泳道图', 'Swimlane'];
  if (/arch|evolution/i.test(base)) return ['架构与演进图', 'Architecture'];
  if (/attention|rollout/i.test(base)) return ['注意力与 Rollout', 'Attention & Rollout'];
  return [base, base];
}

export function scanDeepDives() {
  if (!existsSync('deep-dives')) return { generatedAt: '2026-12-10', counts: { total: 0, byCategory: {} }, items: [] };
  const dirs = readdirSync('deep-dives', { withFileTypes: true })
    .filter(d => d.isDirectory() && d.name !== 'figures' && !d.name.startsWith('.'))
    .map(d => d.name);
  const orderedCats = [
    ...CAT_ORDER.filter(c => dirs.includes(c)),
    ...dirs.filter(c => !CAT_ORDER.includes(c)).sort(),
  ];

  const items = [];
  for (const cat of orderedCats) {
    const catDir = pathPosix.join('deep-dives', cat);
    const mdFiles = readdirSync(catDir)
      .filter(f => f.endsWith('.md') && f !== 'README.md' && f !== 'TEMPLATE.md')
      .sort();
    for (const fname of mdFiles) {
      const relPath = pathPosix.join(catDir, fname);
      const md = readFileSync(relPath, 'utf8');
      const h1 = (md.match(/^#\s+(.+)$/m)?.[1] || fname.replace(/_Deep_Dive\.md$/i, '').replaceAll('_', ' ')).trim();
      const head = md.split('\n').slice(0, 60).join('\n');
      const arxivIds = [...new Set([...head.matchAll(/\b(\d{4}\.\d{4,5}(?:v\d+)?)\b/g)].map(m => m[1]))].slice(0, 3);
      const githubs = [...new Set([...head.matchAll(/https:\/\/github\.com\/([\w.-]+\/[\w.-]+)/g)]
        .map(m => m[1]).filter(r => !r.startsWith('hyfine/')))].slice(0, 2);

      // Collect local images & interactive HTML diagrams
      const images = [];
      for (const m of md.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
        const raw = m[1].replace(/^<|>$/g, '');
        if (/^https?:/i.test(raw)) continue;
        const resolved = resolveRepoPath(relPath, raw);
        if (existsSync(resolved)) images.push(resolved);
      }
      const uniqueImages = [...new Set(images)];
      const pngHero = uniqueImages.find(p => /\.png$/i.test(p));
      const svgHero = uniqueImages.find(p => /\.svg$/i.test(p));
      const heroImage = cat === 'SURVEY' ? (svgHero || pngHero || '') : (pngHero || svgHero || '');

      const diagrams = [];
      for (const m of md.matchAll(/\]\(([^)\s]+\.html(?:[^)\s]*)?)\)/g)) {
        const raw = m[1].replace(/^<|>$/g, '');
        if (/^https?:/i.test(raw)) continue;
        const resolved = resolveRepoPath(relPath, raw);
        if (existsSync(resolved) && !diagrams.some(d => d.path === resolved)) {
          const [zhLbl, enLbl] = diagramLabel(resolved);
          diagrams.push({ path: resolved, zh: zhLbl, en: enLbl });
        }
      }

      const sizeKB = Math.round(statSync(relPath).size / 1024 * 10) / 10;
      const slug = fname.replace(/\.md$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      items.push({
        slug,
        category: cat,
        path: relPath,
        filename: fname,
        title: cleanSnippet(h1),
        date: extractDate(md, fname),
        arxiv: arxivIds,
        github: githubs,
        summary: extractSummary(md),
        heroImage,
        figureCount: uniqueImages.length,
        diagrams,
        sizeKB,
      });
    }
  }

  // Deterministic sort: category order, then date descending, then filename
  items.sort((a, b) => {
    const ca = orderedCats.indexOf(a.category), cb = orderedCats.indexOf(b.category);
    if (ca !== cb) return ca - cb;
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return a.filename.localeCompare(b.filename, 'en');
  });

  const byCategory = Object.fromEntries(orderedCats.map(c => [c, items.filter(x => x.category === c).length]));
  return {
    schemaVersion: 1,
    counts: {
      total: items.length,
      interactiveDiagrams: items.reduce((n, x) => n + x.diagrams.length, 0),
      embeddedFigures: items.reduce((n, x) => n + x.figureCount, 0),
      byCategory,
    },
    categories: orderedCats,
    items,
  };
}

function pageShell({ page, en, title, lead, body, asset, tabNav, local, extraCss = [], extraJs = [] }) {
  const lang = en ? 'en' : 'zh-CN';
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Embodied World Models Atlas</title>
<link rel="stylesheet" href="${asset('assets/atlas.css')}"><link rel="stylesheet" href="${asset('assets/research.css')}">${extraCss.map(c => `<link rel="stylesheet" href="${asset(c)}">`).join('')}
<script defer src="${asset('assets/research.js')}"></script>${extraJs.map(j => `<script defer src="${asset(j)}"></script>`).join('')}
<body><header><div class="bar"><a class="wordmark" href="${local('index', en)}">◉ FIELD ATLAS</a><nav><a href="${ROOT}">GitHub</a><a href="${local(page, !en)}">${en ? '中文' : 'English'}</a></nav></div></header>
<main class="wrap desk">${tabNav(en, page)}<div class="kicker">KNOWLEDGE LIBRARY　/　SCALABLE EDITION</div><h1>${esc(title)}</h1><p class="lead">${lead}</p>${body}
<footer><a href="${local('index', en)}">← ${en ? 'Overview' : '返回图谱首页'}</a> · <a href="${ROOT}/blob/main/deep-dives/TEMPLATE.md">${en ? 'Add a new deep dive (Template)' : '新增精读模板 (TEMPLATE.md)'}</a> · <a href="${ROOT}/blob/main/EVIDENCE.md">${en ? 'Selection & evidence rules' : '检索与证据口径'}</a></footer></main></body></html>\n`;
}

export function renderDeepDivesPage(registry, { en, asset, tabNav, local }) {
  const t = (zh, eng) => en ? eng : zh;
  const readerPage = en ? 'reader.html' : 'reader.zh.html';
  const c = registry.counts;

  const statsHtml = `<div class="dd-stats">
    <div class="dd-stat"><strong>${c.total}</strong><span>${t('篇独立深度精读（中英命名规范）', 'Full paper & code deep dives')}</span></div>
    <div class="dd-stat"><strong>${c.byCategory.SURVEY || 0}</strong><span>${t('篇 2026 旗舰综述（VLA / WM / WAM）', '2026 flagship survey deep dives')}</span></div>
    <div class="dd-stat"><strong>${c.interactiveDiagrams}</strong><span>${t('组离线交互 HTML + SVG 图解', 'Offline interactive HTML/SVG diagrams')}</span></div>
    <div class="dd-stat"><strong>${c.embeddedFigures}</strong><span>${t('张原论文高精度裁剪图表', 'Cropped primary-paper figures')}</span></div>
  </div>`;

  const pillsHtml = `<div class="dd-toolbar" role="region" aria-label="${t('筛选精读文档', 'Filter deep dives')}">
    <div class="dd-pills">
      <button type="button" class="dd-pill" data-dd-cat="ALL" aria-pressed="true">${t('全部', 'All')} (${c.total})</button>
      ${registry.categories.map(cat => `<button type="button" class="dd-pill" data-dd-cat="${cat}" aria-pressed="false">${cat} (${c.byCategory[cat]})</button>`).join('')}
    </div>
    <label class="dd-search"><span class="skip">${t('搜索精读', 'Search deep dives')}</span><input id="dd-search" type="search" placeholder="${t('按模型、arXiv 或关键词搜索…', 'Filter by model, arXiv ID, or topic…')}"></label>
    <output id="dd-count" class="dd-count" aria-live="polite">${c.total} / ${c.total}</output>
  </div>
  <p class="locator">${t('目录架构支持持续追加：放入 <code>deep-dives/&lt;CATEGORY&gt;/*_Deep_Dive.md</code> 后运行 <code>node scripts/build.mjs</code> 即自动入站。', 'Scalable architecture: drop any new <code>deep-dives/&lt;CATEGORY&gt;/*_Deep_Dive.md</code> and run <code>node scripts/build.mjs</code> to index it automatically.')} · <a href="${ROOT}/blob/main/deep-dives/README.md">GitHub <code>deep-dives/</code> ↗</a> · <a href="${ROOT}/blob/main/deep-dives/TEMPLATE.md">TEMPLATE.md ↗</a></p>
  <p id="dd-empty" hidden>${t('没有匹配的精读文章，请清空搜索词或切换分类。', 'No matching deep dives. Clear the query or switch category.')}</p>`;

  const sectionsHtml = registry.categories.map(cat => {
    const list = registry.items.filter(x => x.category === cat);
    const meta = CAT_META[cat] || [cat, cat, ''];
    const desc = en ? (CAT_DESC_EN[cat] || '') : meta[2];
    const cards = list.map(item => {
      const searchBlob = `${item.category} ${item.title} ${item.filename} ${item.arxiv.join(' ')} ${item.github.join(' ')} ${item.summary}`.toLowerCase();
      const media = item.heroImage
        ? `<div class="dd-card-media"><span class="dd-badge cat-${item.category}">${item.category}</span><a href="${readerPage}?doc=${encodeURIComponent(item.path)}"><img src="${esc(item.heroImage)}" alt="${esc(item.title)}" loading="lazy"></a></div>`
        : '';
      const diagLinks = item.diagrams.length
        ? `<div class="dd-diagrams">${item.diagrams.map(d => `<a href="${esc(d.path)}">◆ ${esc(en ? d.en : d.zh)}</a>`).join('')}</div>`
        : '';
      const arxivPill = item.arxiv[0] ? `<a href="https://arxiv.org/abs/${esc(item.arxiv[0])}">arXiv:${esc(item.arxiv[0])} ↗</a>` : '';
      return `<article class="dd-card" data-dd-card data-category="${item.category}" data-search="${esc(searchBlob)}" id="dd-${item.slug}">
        ${media}
        <div class="dd-card-body">
          <div class="dd-meta"><span>${esc(item.date)}</span><span>${item.figureCount} ${t('图', 'figs')}</span><span>${item.sizeKB} KB</span></div>
          <h3><a href="${readerPage}?doc=${encodeURIComponent(item.path)}">${esc(item.title)}</a></h3>
          <p class="dd-summary">${esc(item.summary)}</p>
          ${diagLinks}
          <div class="dd-actions">
            <a class="primary" href="${readerPage}?doc=${encodeURIComponent(item.path)}">${t('在线阅读全文 →', 'Read full deep dive →')}</a>
            <a href="${ROOT}/blob/main/${esc(item.path)}">Markdown ↗</a>
            ${arxivPill}
          </div>
        </div>
      </article>`;
    }).join('\n');

    return `<section data-dd-group="${cat}">
      <div class="dd-section-head"><h2>${esc(en ? meta[1] : meta[0])}</h2><small>${cat} · ${list.length} ${t('篇', 'articles')}</small></div>
      <p>${esc(desc)}</p>
      <div class="dd-grid${cat === 'SURVEY' ? ' survey-grid' : ''}">${cards}</div>
    </section>`;
  }).join('\n');

  return pageShell({
    page: 'deep-dives',
    en,
    title: t('论文与源码深度精读库', 'Paper & Code Deep Dives'),
    lead: t(
      '收录 VLA、World Models、World Action Models 三大方向的 2026 旗舰综述精读、25 篇核心开源/闭源里程碑深度剖析（含 World Labs Atlas 最新 3D 自回归视图合成），支持网页直读、原图对照与离线交互图解。',
      'In-depth Chinese reading guides (with English filenames, original paper figures, and offline interactive SVG/HTML diagrams) covering 3 flagship 2026 surveys and 25 core VLA / WM / WAM papers & codebases—including World Labs Atlas.'
    ),
    body: statsHtml + pillsHtml + sectionsHtml,
    asset, tabNav, local,
    extraCss: ['assets/knowledge.css'],
    extraJs: ['assets/reader.js'],
  });
}

export function renderReaderPage(registry, { en, asset, tabNav, local }) {
  const t = (zh, eng) => en ? eng : zh;
  const readerPage = en ? 'reader.html' : 'reader.zh.html';
  const ddList = en ? 'deep-dives.html' : 'deep-dives.zh.html';
  const switcher = `<label>${t('快速切换精读：', 'Jump to deep dive: ')}<select onchange="if(this.value)location.href='${readerPage}?doc='+encodeURIComponent(this.value)">
    <option value="">— ${t(`全部 ${registry.counts.total} 篇`, `All ${registry.counts.total} deep dives`)} —</option>
    ${registry.categories.map(cat => `<optgroup label="${cat}">${registry.items.filter(x => x.category === cat).map(x => `<option value="${esc(x.path)}">${esc(x.title.slice(0, 60))}</option>`).join('')}</optgroup>`).join('')}
  </select></label>`;

  const body = `<div class="reader-bar">
      <a href="${ddList}">← ${t('返回精读目录', 'Back to Deep Dives')}</a>
      <span id="reader-path" class="locator"></span>
      <span class="spacer"></span>
      ${switcher}
      <a id="reader-source-link" href="${ROOT}/tree/main/deep-dives" target="_blank" rel="noopener">GitHub Markdown ↗</a>
    </div>
    <div class="reader-shell">
      <aside class="reader-toc" aria-label="${t('文章目录', 'Table of contents')}">
        <h2>${t('章节目录 · TOC', 'Contents · TOC')}</h2>
        <ul id="reader-toc-list"><li>${t('正在加载目录…', 'Loading contents…')}</li></ul>
      </aside>
      <article id="reader-mount" class="reader-main md-body">
        <p>${t('正在加载精读正文…', 'Loading deep dive…')}</p>
      </article>
    </div>`;

  return pageShell({
    page: 'reader',
    en,
    title: t('精读阅读器', 'Deep Dive Reader'),
    lead: t('零外部依赖网页端 Markdown 阅读器：自动解析目录、原论文高清图与自绘 SVG 图解。', 'Zero-dependency in-browser Markdown reader with auto-generated TOC, cropped primary figures, and embedded SVG diagrams.'),
    body,
    asset, tabNav, local,
    extraCss: ['assets/knowledge.css'],
    extraJs: ['assets/reader.js'],
  });
}

export function renderOpenReposPage({ en, asset, tabNav, local }) {
  const t = (zh, eng) => en ? eng : zh;
  const regPath = 'data/open-repos-registry.json';
  assert(existsSync(regPath), `Missing ${regPath}; run python3 scripts/sync-from-workspace.py`);
  const reg = JSON.parse(readFileSync(regPath, 'utf8'));
  const readerPage = en ? 'reader.html' : 'reader.zh.html';
  const c = reg.counts;

  const statsHtml = `<div class="dd-stats">
    <div class="dd-stat"><strong>${c.openTotal}</strong><span>${t('个精选开源仓库（按 Star + 新近度排序）', 'Curated open-source repositories')}</span></div>
    <div class="dd-stat"><strong>${c.closedTotal}</strong><span>${t('个高影响力闭源里程碑档案', 'High-impact closed-source landmarks')}</span></div>
    <div class="dd-stat"><strong>VLA ${c.byCategory.VLA.open} / WM ${c.byCategory.WM.open} / WAM ${c.byCategory.WAM.open}</strong><span>${t('三大方向开源覆盖分布', 'Open-source coverage by paradigm')}</span></div>
    <div class="dd-stat"><strong>3 Excel</strong><span>${t('可下载完整排序工作簿', 'Downloadable Excel summaries')}</span></div>
  </div>
  <div class="repo-downloads">
    <a href="open-repos/VLA_OpenSource_Repos_2026.xlsx">⬇ VLA_OpenSource_Repos_2026.xlsx</a>
    <a href="open-repos/WM_OpenSource_Repos_2026.xlsx">⬇ WM_OpenSource_Repos_2026.xlsx</a>
    <a href="open-repos/WAM_OpenSource_Repos_2026.xlsx">⬇ WAM_OpenSource_Repos_2026.xlsx</a>
    <a href="${readerPage}?doc=${encodeURIComponent('open-repos/README.md')}">${t('查看整理说明 README →', 'Read open-repos README →')}</a>
  </div>`;

  const toolbar = `<div class="dd-toolbar">
    <div class="dd-pills">
      <button type="button" class="dd-pill" data-repo-cat="ALL" aria-pressed="true">${t('全部', 'All')} (${c.openTotal})</button>
      <button type="button" class="dd-pill" data-repo-cat="VLA" aria-pressed="false">VLA (${c.byCategory.VLA.open})</button>
      <button type="button" class="dd-pill" data-repo-cat="WM" aria-pressed="false">WM (${c.byCategory.WM.open})</button>
      <button type="button" class="dd-pill" data-repo-cat="WAM" aria-pressed="false">WAM (${c.byCategory.WAM.open})</button>
    </div>
    <label>${t('排序', 'Sort')} <select id="repo-sort">
      <option value="score">${t('综合分（Star + 新近度）', 'Composite score')}</option>
      <option value="stars">${t('GitHub Stars 降序', 'GitHub Stars')}</option>
      <option value="date">${t('发布日期最新', 'Newest first')}</option>
    </select></label>
    <label class="dd-search"><span class="skip">${t('搜索仓库', 'Search repos')}</span><input id="repo-search" type="search" placeholder="${t('按项目、机构、技术关键词过滤…', 'Filter by project, org, or keyword…')}"></label>
    <output id="repo-count" class="dd-count" aria-live="polite">${c.openTotal} / ${c.openTotal}</output>
  </div>`;

  const openRows = reg.openRepos.map(r => {
    const searchBlob = `${r.category} ${r.name} ${r.repo} ${r.org} ${r.summary}`.toLowerCase();
    const ddLink = r.deepDive && existsSync(r.deepDive)
      ? `<a href="${readerPage}?doc=${encodeURIComponent(r.deepDive)}">${t('精读 →', 'Deep dive →')}</a>`
      : '';
    const ghLink = r.github ? `<a href="${esc(r.github)}" target="_blank" rel="noopener">GitHub ↗</a>` : '';
    return `<tr data-repo-row data-category="${r.category}" data-stars="${r.stars}" data-score="${r.score}" data-date="${esc(r.date)}" data-search="${esc(searchBlob)}">
      <td><span class="repo-cat cat-${r.category}">${r.category}</span></td>
      <td><strong>${esc(r.name)}</strong><br><small>${esc(r.repo)}</small></td>
      <td>${esc(r.org)}</td>
      <td class="repo-num"><strong>${r.stars.toLocaleString('en-US')}</strong></td>
      <td class="repo-num">${esc(r.date)}</td>
      <td class="repo-num">${r.score.toFixed(1)}</td>
      <td>${esc(r.summary)}</td>
      <td><div class="repo-links">${ghLink}${ddLink}</div></td>
    </tr>`;
  }).join('\n');

  const closedRows = reg.closedLandmarks.map(r => {
    const searchBlob = `${r.category} ${r.name} ${r.org} ${r.summary}`.toLowerCase();
    const ddLink = r.deepDive && existsSync(r.deepDive)
      ? `<a href="${readerPage}?doc=${encodeURIComponent(r.deepDive)}">${t('精读 →', 'Deep dive →')}</a>`
      : '';
    const dosLink = r.dossier && existsSync(r.dossier)
      ? `<a href="${readerPage}?doc=${encodeURIComponent(r.dossier)}">${t('档案 →', 'Dossier →')}</a>`
      : '';
    const extLink = /^https?:\/\//.test(r.link) ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">${t('官方 ↗', 'Source ↗')}</a>` : '';
    return `<tr data-closed-row data-category="${r.category}" data-search="${esc(searchBlob)}">
      <td><span class="repo-cat cat-${r.category}">${r.category}</span></td>
      <td><strong>${esc(r.name)}</strong><br><small>${esc(r.venue)}</small></td>
      <td>${esc(r.org)}</td>
      <td class="repo-num">${esc(r.date)}</td>
      <td>${esc(r.summary)}</td>
      <td><div class="repo-links">${extLink}${dosLink}${ddLink}</div></td>
    </tr>`;
  }).join('\n');

  const tablesHtml = `<h2>${t('开源代码仓库总览（按 Star 与发布时间综合排序）', 'Open-Source Repositories (Sorted by Stars & Recency)')}</h2>
  <p class="locator">${t('仓库本体保留上游 GitHub 链接，不向本图谱仓库复制第三方代码或权重；已配套源码级精读的项目可直接点击右侧「精读 →」。', 'Links point directly to upstream GitHub repositories (no third-party source trees or weights are vendored here). Jump directly to matching code-and-paper deep dives on the right.')}</p>
  <div class="repo-table-wrap"><table class="repo-table">
    <thead><tr><th>${t('方向', 'Track')}</th><th>${t('项目与仓库', 'Project / Repo')}</th><th>${t('机构', 'Org')}</th><th class="repo-num">Stars</th><th class="repo-num">${t('日期', 'Date')}</th><th class="repo-num">${t('综合分', 'Score')}</th><th>${t('核心定位', 'Highlights')}</th><th>${t('入口', 'Links')}</th></tr></thead>
    <tbody id="repo-tbody">${openRows}</tbody>
  </table></div>
  <h2>${t('高影响力闭源 / 无官方代码里程碑档案', 'High-Impact Closed-Source Landmarks & Dossiers')}</h2>
  <div class="repo-table-wrap"><table class="repo-table">
    <thead><tr><th>${t('方向', 'Track')}</th><th>${t('模型 / 系列', 'Model')}</th><th>${t('机构', 'Org')}</th><th class="repo-num">${t('时间', 'Date')}</th><th>${t('核心贡献与行业影响', 'Contribution & Impact')}</th><th>${t('入口', 'Links')}</th></tr></thead>
    <tbody>${closedRows}</tbody>
  </table></div>`;

  return pageShell({
    page: 'repos',
    en,
    title: t('VLA / WM / WAM 开源仓库与闭源档案库', 'Open-Source Repos & Closed Landmarks'),
    lead: t(
      '汇总截至 2026 年 12 月 VLA、WM、WAM 三大方向最具代表性的 69 个开源仓库（附 GitHub Stars、发布日期与综合排序）及 15 个高影响力闭源里程碑，与深度精读逐一联动。',
      'Curated registry of 69 top open-source repositories (ranked by GitHub stars & recency) and 15 closed-source milestones across VLA, World Models, and World Action Models, linked directly to deep dives and downloadable Excel sheets.'
    ),
    body: statsHtml + toolbar + tablesHtml,
    asset, tabNav, local,
    extraCss: ['assets/knowledge.css'],
    extraJs: ['assets/reader.js'],
  });
}

export function knowledgeOutputs({ asset, tabNav, local }) {
  const registry = scanDeepDives();
  const registryJson = JSON.stringify(registry, null, 2) + '\n';
  return [
    ['data/deep-dives-registry.json', registryJson],
    ['deep-dives.html', renderDeepDivesPage(registry, { en: true, asset, tabNav, local })],
    ['deep-dives.zh.html', renderDeepDivesPage(registry, { en: false, asset, tabNav, local })],
    ['reader.html', renderReaderPage(registry, { en: true, asset, tabNav, local })],
    ['reader.zh.html', renderReaderPage(registry, { en: false, asset, tabNav, local })],
    ['repos.html', renderOpenReposPage({ en: true, asset, tabNav, local })],
    ['repos.zh.html', renderOpenReposPage({ en: false, asset, tabNav, local })],
  ];
}
