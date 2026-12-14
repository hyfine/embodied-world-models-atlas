#!/usr/bin/env node
/**
 * Repository-wide data, registry, and documentation consistency validator.
 * Runs in CI with zero network access and zero npm dependencies.
 */
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));

const worksLines = readFileSync('data/works.tsv', 'utf8').trimEnd().split(/\r?\n/).slice(1);
const worksCount = worksLines.length;

const ddReg = JSON.parse(readFileSync('data/deep-dives-registry.json', 'utf8'));
const openReg = JSON.parse(readFileSync('data/open-repos-registry.json', 'utf8'));

// 1. Validate deep-dives-registry.json integrity
assert(ddReg.items.length === ddReg.counts.total, 'deep-dives-registry total count mismatch');
const seenSlugs = new Set();
const ddReadme = readFileSync('deep-dives/README.md', 'utf8');
for (const item of ddReg.items) {
  assert(!seenSlugs.has(item.slug), `Duplicate deep dive slug: ${item.slug}`);
  seenSlugs.add(item.slug);
  assert(existsSync(item.path), `Missing deep dive file: ${item.path}`);
  if (item.heroImage) assert(existsSync(item.heroImage), `Missing heroImage: ${item.heroImage}`);
  for (const d of item.diagrams || []) {
    assert(existsSync(d.path), `Missing interactive diagram: ${d.path}`);
  }
  assert(
    ddReadme.includes(item.filename),
    `deep-dives/README.md does not list ${item.path} (${item.filename})`,
  );
}

// 2. Validate open-repos-registry.json integrity
assert(openReg.openRepos.length === openReg.counts.openTotal, 'open-repos openTotal mismatch');
assert(openReg.closedLandmarks.length === openReg.counts.closedTotal, 'open-repos closedTotal mismatch');
const seenRepos = new Set();
for (const r of openReg.openRepos) {
  assert(r.category && r.name && r.repo, `Incomplete open repo entry: ${JSON.stringify(r)}`);
  const key = r.repo.toLowerCase();
  assert(!seenRepos.has(key), `Duplicate open repo in registry: ${r.repo}`);
  seenRepos.add(key);
  assert(r.github.startsWith('https://github.com/'), `Invalid GitHub URL for ${r.repo}`);
  if (r.deepDive) assert(existsSync(r.deepDive), `Broken deepDive link in openRepos (${r.repo}): ${r.deepDive}`);
}
for (const c of openReg.closedLandmarks) {
  assert(c.category && c.name, `Incomplete closed landmark entry: ${JSON.stringify(c)}`);
  if (c.dossier) assert(existsSync(c.dossier), `Broken dossier link (${c.name}): ${c.dossier}`);
  if (c.deepDive) assert(existsSync(c.deepDive), `Broken deepDive link (${c.name}): ${c.deepDive}`);
}

// 3. Validate README.md and README.zh-CN.md stay synced with live counts
const readmeEn = readFileSync('README.md', 'utf8');
const readmeZh = readFileSync('README.zh-CN.md', 'utf8');
const modelDdCount = ddReg.counts.total - (ddReg.counts.byCategory.SURVEY || 0);

for (const [file, text] of [['README.md', readmeEn], ['README.zh-CN.md', readmeZh]]) {
  assert(text.includes(String(worksCount)), `${file}: missing current works.tsv count (${worksCount})`);
  assert(text.includes(String(ddReg.counts.total)), `${file}: missing current deep dives total (${ddReg.counts.total})`);
  assert(text.includes(String(openReg.counts.openTotal)), `${file}: missing current open repos total (${openReg.counts.openTotal})`);
  assert(text.includes(String(openReg.counts.closedTotal)), `${file}: missing current closed landmarks total (${openReg.counts.closedTotal})`);
  assert(text.includes('atlas-auto-update'), `${file}: missing AI auto-update skill documentation`);
}

// 4. Validate Skill exists and has valid YAML frontmatter
const skillPath = '.github/skills/atlas-auto-update/SKILL.md';
assert(existsSync(skillPath), `Missing repo skill: ${skillPath}`);
const skillText = readFileSync(skillPath, 'utf8');
assert(/^---\n[\s\S]*?name:\s*atlas-auto-update[\s\S]*?description:[\s\S]*?\n---/m.test(skillText), 'Invalid SKILL.md frontmatter');

// 5. Validate CITATION.cff date format
const citation = readFileSync('CITATION.cff', 'utf8');
assert(/date-released:\s*"202\d-\d{2}-\d{2}"/.test(citation), 'Invalid CITATION.cff date-released');

console.log(
  `Validated repository consistency: ${worksCount} catalog works, ${ddReg.counts.total} deep dives ` +
  `(${ddReg.counts.byCategory.SURVEY || 0} surveys + ${modelDdCount} model deep dives), ` +
  `${openReg.counts.openTotal} open repos, ${openReg.counts.closedTotal} closed landmarks, and skill metadata.`,
);
