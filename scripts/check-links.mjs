import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {resolve, dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));
process.chdir(repoRoot);

function walk(dir, recursive = false) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const ent of readdirSync(dir, {withFileTypes: true})) {
    if (ent.name.startsWith('.')) continue;
    const p = join(dir, ent.name);
    if (ent.isDirectory()) {
      if (recursive) out.push(...walk(p, true));
    } else if (/\.(?:md|html)$/.test(ent.name) && ent.name !== 'TEMPLATE.md') {
      out.push(p);
    }
  }
  return out;
}

const files = [
  ...walk('.', false),
  ...walk('docs', false),
  ...walk('deep-dives', true),
  ...walk('open-repos', true),
];

let total = 0;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const isMd = file.endsWith('.md');
  const urls = [];
  if (isMd) {
    // Strip fenced code blocks before scanning markdown links
    const stripped = text.replace(/^```[\s\S]*?^```/gm, '');
    for (const [, u] of stripped.matchAll(/\]\(<?([^\s)>]+)/g)) urls.push(u);
    for (const [, u] of stripped.matchAll(/^\[[^\]]+\]:\s*<?([^\s>]+)/gm)) urls.push(u);
  } else {
    for (const [, u] of text.matchAll(/(?:href|src)="([^"]+)"/g)) urls.push(u);
  }
  for (const rawUrl of urls) {
    const url = rawUrl.replace(/>$/, '');
    if (!url || /^[a-z]+:/i.test(url) || url.startsWith('data:') || url.includes('${')) continue;
    const [resource, anchor] = url.split('#');
    const [rawPath] = resource.split('?');
    let path = rawPath;
    try { path = decodeURIComponent(rawPath); } catch {}
    const target = path ? resolve(dirname(file), path) : resolve(file);
    assert(target.startsWith(resolve(repoRoot)), `${file}: link escapes repository root: ${url}`);
    assert(existsSync(target), `${file}: missing ${url}`);
    // Check explicit HTML id anchors only for core root/docs HTML & root Markdown files (not GitHub auto-slugged headings inside deep-dives)
    if (anchor && !file.startsWith('deep-dives/') && !file.startsWith('open-repos/') && target.endsWith('.html')) {
      assert(readFileSync(target, 'utf8').includes(`id="${anchor}"`), `${file}: missing anchor ${url}`);
    }
    total++;
  }
}
console.log(`Verified ${total} local links and anchors across ${files.length} files.`);
