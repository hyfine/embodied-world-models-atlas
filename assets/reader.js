/* Offline, zero-dependency filter & Markdown reader for Deep Dives and Open Repos */
(() => {
  // 1. Deep Dives catalog filtering
  const ddCards = [...document.querySelectorAll('[data-dd-card]')];
  if (ddCards.length) {
    const pills = [...document.querySelectorAll('[data-dd-cat]')];
    const search = document.querySelector('#dd-search');
    const countEl = document.querySelector('#dd-count');
    const emptyEl = document.querySelector('#dd-empty');
    let activeCat = 'ALL';

    const applyFilter = () => {
      const q = (search?.value || '').trim().toLowerCase();
      let shown = 0;
      for (const card of ddCards) {
        const catOk = activeCat === 'ALL' || card.dataset.category === activeCat;
        const textOk = !q || (card.dataset.search || '').includes(q);
        const visible = catOk && textOk;
        card.hidden = !visible;
        if (visible) shown++;
      }
      for (const sec of document.querySelectorAll('[data-dd-group]')) {
        const anyVis = [...sec.querySelectorAll('[data-dd-card]')].some(c => !c.hidden);
        sec.hidden = !anyVis;
      }
      if (countEl) countEl.textContent = `${shown} / ${ddCards.length}`;
      if (emptyEl) emptyEl.hidden = shown > 0;
    };

    for (const pill of pills) {
      pill.addEventListener('click', () => {
        activeCat = pill.dataset.ddCat;
        for (const p of pills) p.setAttribute('aria-pressed', String(p === pill));
        applyFilter();
      });
    }
    search?.addEventListener('input', applyFilter);
    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement !== search && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
        e.preventDefault();
        search?.focus();
      }
    });
    applyFilter();
  }

  // 2. Open Repos table filtering & sorting
  const repoRows = [...document.querySelectorAll('[data-repo-row]')];
  if (repoRows.length) {
    const pills = [...document.querySelectorAll('[data-repo-cat]')];
    const search = document.querySelector('#repo-search');
    const sortSel = document.querySelector('#repo-sort');
    const countEl = document.querySelector('#repo-count');
    const emptyEl = document.querySelector('#repo-empty');
    const tbody = document.querySelector('#repo-tbody');
    let activeCat = 'ALL';

    const refreshRepos = () => {
      const q = (search?.value || '').trim().toLowerCase();
      const mode = sortSel?.value || 'score';
      const sorted = [...repoRows].sort((a, b) => {
        if (mode === 'stars') return Number(b.dataset.stars) - Number(a.dataset.stars);
        if (mode === 'date') return (b.dataset.date || '').localeCompare(a.dataset.date || '');
        return Number(b.dataset.score) - Number(a.dataset.score);
      });
      let shown = 0;
      for (const tr of sorted) {
        tbody?.appendChild(tr);
        const catOk = activeCat === 'ALL' || tr.dataset.category === activeCat;
        const textOk = !q || (tr.dataset.search || '').includes(q);
        tr.hidden = !(catOk && textOk);
        if (!tr.hidden) shown++;
      }
      for (const tr of document.querySelectorAll('[data-closed-row]')) {
        const catOk = activeCat === 'ALL' || tr.dataset.category === activeCat;
        const textOk = !q || (tr.dataset.search || '').includes(q);
        tr.hidden = !(catOk && textOk);
      }
      if (countEl) countEl.textContent = `${shown} / ${repoRows.length}`;
      if (emptyEl) emptyEl.hidden = shown > 0;
    };

    for (const pill of pills) {
      pill.addEventListener('click', () => {
        activeCat = pill.dataset.repoCat;
        for (const p of pills) p.setAttribute('aria-pressed', String(p === pill));
        refreshRepos();
      });
    }
    search?.addEventListener('input', refreshRepos);
    sortSel?.addEventListener('change', refreshRepos);
    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement !== search && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
        e.preventDefault();
        search?.focus();
      }
    });
    refreshRepos();
  }

  // 3. In-browser Markdown Reader (reader.html / reader.zh.html)
  const mount = document.querySelector('#reader-mount');
  if (!mount) return;

  const esc = s => String(s)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  const slugify = (s, seen) => {
    let base = s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-') || 'sec';
    let id = base, n = 2;
    while (seen.has(id)) id = `${base}-${n++}`;
    seen.add(id);
    return id;
  };

  const resolveRel = (url, baseDir) => {
    if (!url || /^[a-z]+:/i.test(url) || url.startsWith('#') || url.startsWith('/')) return url;
    const parts = (baseDir ? baseDir.split('/') : []).concat(url.split('/'));
    const out = [];
    for (const p of parts) {
      if (!p || p === '.') continue;
      if (p === '..') out.pop();
      else out.push(p);
    }
    return out.join('/');
  };

  function parseMarkdown(md, docPath, readerPage) {
    const baseDir = docPath.includes('/') ? docPath.slice(0, docPath.lastIndexOf('/')) : '';
    const refDefs = new Map();
    const cleanedLines = [];
    for (const line of md.replace(/\r\n/g, '\n').split('\n')) {
      const m = line.match(/^\[([^\]]+)\]:\s*<?([^\s>]+)>?/);
      if (m) refDefs.set(m[1].toLowerCase(), m[2]);
      else cleanedLines.push(line);
    }

    const rewriteHref = rawUrl => {
      const url = rawUrl.trim();
      if (/^[a-z]+:/i.test(url) || url.startsWith('#')) return url;
      const [p, frag] = url.split('#');
      const resolved = resolveRel(p, baseDir);
      if (resolved.endsWith('.md')) {
        return `${readerPage}?doc=${encodeURIComponent(resolved)}${frag ? '#' + frag : ''}`;
      }
      return resolved + (frag ? '#' + frag : '');
    };

    const inline = raw => {
      let s = esc(raw);
      // Inline code first (protect content)
      const codes = [];
      s = s.replace(/`([^`]+)`/g, (_, c) => {
        codes.push(`<code>${c}</code>`);
        return `\u0001CODE${codes.length - 1}\u0002`;
      });
      // Images ![alt](url)
      s = s.replace(/!\[([^\]]*)\]\((?:&lt;)?([^\s)]+?)(?:&gt;)?(?:\s+&quot;[^&]*&quot;)?\)/g, (_, alt, u) => {
        const src = resolveRel(u, baseDir);
        return `<img src="${esc(src)}" alt="${alt}" loading="lazy">`;
      });
      // Inline links [text](url)
      s = s.replace(/\[([^\]]+)\]\((?:&lt;)?([^\s)]+?)(?:&gt;)?(?:\s+&quot;[^&]*&quot;)?\)/g, (_, txt, u) => {
        const href = rewriteHref(u);
        const ext = /^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : '';
        return `<a href="${esc(href)}"${ext}>${txt}</a>`;
      });
      // Reference links [text][id]
      s = s.replace(/\[([^\]]+)\]\[([^\]]+)\]/g, (full, txt, id) => {
        const u = refDefs.get(id.toLowerCase());
        if (!u) return full;
        const href = rewriteHref(u);
        const ext = /^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : '';
        return `<a href="${esc(href)}"${ext}>${txt}</a>`;
      });
      // Bold, italic, strikethrough, inline math
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
      s = s.replace(/(^|[^\\$])\$([^\s$][^$\n]*?[^\s$\\]|[^\s$\\])\$(?!\d)/g, '$1<span class="md-math-inline">$2</span>');
      // Restore inline code
      s = s.replace(/\u0001CODE(\d+)\u0002/g, (_, idx) => codes[Number(idx)]);
      // Allow safe <br>
      s = s.replaceAll('&lt;br&gt;', '<br>').replaceAll('&lt;br/&gt;', '<br>');
      return s;
    };

    const out = [];
    const toc = [];
    const seenIds = new Set();
    let i = 0;
    const lines = cleanedLines;
    while (i < lines.length) {
      const line = lines[i];
      // HTML comment
      if (line.trim().startsWith('<!--')) {
        while (i < lines.length && !lines[i].includes('-->')) i++;
        i++; continue;
      }
      // Blank
      if (!line.trim()) { i++; continue; }
      // Fenced code
      const fence = line.match(/^```(.*)$/);
      if (fence) {
        const lang = fence[1].trim().split(/\s+/)[0] || '';
        const buf = []; i++;
        while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
        i++;
        const langAttr = lang ? ` data-lang="${esc(lang)}"` : '';
        out.push(`<div class="md-code-wrap"${langAttr}><button type="button" class="md-copy" aria-label="Copy code">${lang ? `${esc(lang)} · ` : ''}Copy</button><pre><code>${esc(buf.join('\n'))}</code></pre></div>`);
        continue;
      }
      // Display math $$...$$
      if (line.trim().startsWith('$$')) {
        if (line.trim().length > 4 && line.trim().endsWith('$$')) {
          out.push(`<div class="md-math-block">${esc(line.trim().slice(2, -2).trim())}</div>`);
          i++; continue;
        }
        const buf = []; i++;
        while (i < lines.length && !lines[i].trim().startsWith('$$')) buf.push(lines[i++]);
        i++;
        out.push(`<div class="md-math-block">${esc(buf.join('\n'))}</div>`);
        continue;
      }
      // Horizontal rule
      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
      // Heading (H1–H5)
      const hm = line.match(/^(#{1,5})\s+(.+)$/);
      if (hm) {
        const lvl = hm[1].length;
        const txt = hm[2].trim();
        const id = slugify(txt, seenIds);
        if (lvl === 2 || lvl === 3) toc.push({ lvl, id, text: txt.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '') });
        out.push(`<h${lvl} id="${id}">${inline(txt)}</h${lvl}>`);
        i++; continue;
      }
      // Blockquote
      if (line.startsWith('>')) {
        const buf = [];
        while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
        out.push(`<blockquote>${buf.map(b => b.trim() ? `<p>${inline(b)}</p>` : '').join('')}</blockquote>`);
        continue;
      }
      // Markdown Table
      if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
        const splitRow = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const head = splitRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(splitRow(lines[i++]));
        out.push(`<div class="md-table-wrap"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }
      // Unordered / ordered list
      if (/^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
        const ordered = /^\s*\d+\.\s+/.test(line);
        const tag = ordered ? 'ol' : 'ul';
        const items = [];
        while (i < lines.length && (ordered ? /^\s*\d+\.\s+/.test(lines[i]) : /^\s*[-*+]\s+/.test(lines[i]))) {
          items.push(lines[i++].replace(ordered ? /^\s*\d+\.\s+/ : /^\s*[-*+]\s+/, ''));
        }
        out.push(`<${tag}>${items.map(it => `<li>${inline(it)}</li>`).join('')}</${tag}>`);
        continue;
      }
      // Paragraph
      const pbuf = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,5}\s|```|\$\$|>|\s*[-*+]\s|\s*\d+\.\s|\s*([-*_])\1{2,}\s*$)/.test(lines[i])) {
        if (lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) break;
        pbuf.push(lines[i++]);
      }
      out.push(`<p>${inline(pbuf.join(' '))}</p>`);
    }
    return { html: out.join('\n'), toc };
  }

  const DEFAULT_DOC = 'deep-dives/SURVEY/VLA_Survey_LifeCycle_2026_Deep_Dive.md';
  const ALLOWED_DOC = /^(?:deep-dives|open-repos|docs)\/[A-Za-z0-9._/-]+\.md$/;
  const params = new URLSearchParams(location.search);
  const rawDoc = (params.get('doc') || DEFAULT_DOC).trim().replace(/^\/+/, '');
  const isSafe = ALLOWED_DOC.test(rawDoc) && !rawDoc.includes('..') && !rawDoc.includes('//');
  const safeDoc = isSafe ? rawDoc : DEFAULT_DOC;
  const isZh = document.documentElement.lang.startsWith('zh');
  const readerPage = isZh ? 'reader.zh.html' : 'reader.html';
  const ghRoot = 'https://github.com/hyfine/embodied-world-models-atlas/blob/main/';
  const srcLink = document.querySelector('#reader-source-link');
  const pathBadge = document.querySelector('#reader-path');
  if (srcLink) srcLink.href = ghRoot + safeDoc;
  if (pathBadge) pathBadge.textContent = safeDoc;

  // Sync switcher & build Prev/Next pager
  const switcher = document.querySelector('#reader-switcher');
  const pager = document.querySelector('#reader-pager');
  if (switcher) {
    const opts = [...switcher.querySelectorAll('option[value]')].filter(o => o.value);
    const idx = opts.findIndex(o => o.value === safeDoc);
    if (idx >= 0) {
      switcher.value = safeDoc;
      if (pager) {
        const prev = idx > 0 ? opts[idx - 1] : null;
        const next = idx < opts.length - 1 ? opts[idx + 1] : null;
        pager.innerHTML = `${prev ? `<a href="${readerPage}?doc=${encodeURIComponent(prev.value)}">← ${esc(prev.textContent)}</a>` : '<span></span>'}${next ? `<a href="${readerPage}?doc=${encodeURIComponent(next.value)}">${esc(next.textContent)} →</a>` : ''}`;
        pager.hidden = false;
      }
    }
  }

  fetch(safeDoc)
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then(md => {
      const { html, toc } = parseMarkdown(md, safeDoc, readerPage);
      mount.innerHTML = html;
      for (const btn of mount.querySelectorAll('.md-copy')) {
        btn.addEventListener('click', () => {
          const code = btn.parentElement?.querySelector('code')?.textContent || '';
          navigator.clipboard?.writeText(code).then(() => {
            const orig = btn.textContent;
            btn.textContent = isZh ? '已复制 ✓' : 'Copied ✓';
            setTimeout(() => { btn.textContent = orig; }, 1400);
          }).catch(() => {});
        });
      }
      const h1 = mount.querySelector('h1');
      if (h1) document.title = `${h1.textContent} · Embodied World Models Atlas`;
      const tocEl = document.querySelector('#reader-toc-list');
      if (tocEl) {
        tocEl.innerHTML = toc.map(t => `<li class="lvl-${t.lvl}"><a href="#${t.id}">${esc(t.text)}</a></li>`).join('');
      }
    })
    .catch(err => {
      mount.innerHTML = `<div class="research-callout"><b>${isZh ? '本地 file:// 浏览器限制或文件未找到' : 'Unable to fetch Markdown directly'}</b><p>${esc(err.message)} — ${isZh ? '如果在本地直接双击 HTML 打开，浏览器安全策略会阻止 fetch 读取同目录 Markdown；请通过 GitHub Pages、本地 HTTP 服务（如 <code>python3 -m http.server</code>）或直接前往 GitHub 阅读原文。' : 'When opened over file://, browser CORS blocks local fetch. Open via GitHub Pages, a local HTTP server, or view the Markdown directly on GitHub.'}</p><p><a href="${esc(ghRoot + safeDoc)}" target="_blank" rel="noopener">GitHub Markdown ↗</a></p></div>`;
    });
})();
