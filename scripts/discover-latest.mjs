#!/usr/bin/env node
/**
 * Discover latest Embodied AI / VLA / World Model / World Action Model papers (arXiv)
 * and high-signal open-source repositories (GitHub), deduplicated against the Atlas.
 *
 * Pure Node.js (20+), zero npm dependencies. Uses arXiv Atom API + optional `gh` CLI.
 *
 * Usage:
 *   node scripts/discover-latest.mjs [--days 30] [--min-stars 50] [--json]
 */
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));

const args = process.argv.slice(2);
const flagVal = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const days = Number(flagVal('--days', '45'));
const minStars = Number(flagVal('--min-stars', '50'));
const asJson = args.includes('--json');

const cutoffDate = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);

function loadExisting() {
  const works = readFileSync('data/works.tsv', 'utf8');
  const openReg = JSON.parse(readFileSync('data/open-repos-registry.json', 'utf8'));
  const ddReg = JSON.parse(readFileSync('data/deep-dives-registry.json', 'utf8'));

  const arxivIds = new Set();
  const repoSlugs = new Set();

  const collectArxiv = text => {
    for (const m of String(text).matchAll(/\b(\d{4}\.\d{4,5})(?:v\d+)?\b/g)) {
      arxivIds.add(m[1]);
    }
  };
  collectArxiv(works);
  for (const line of works.trimEnd().split(/\r?\n/).slice(1)) {
    const cols = line.split('\t');
    if (cols[6]) repoSlugs.add(cols[6].toLowerCase().split('/').slice(0, 2).join('/'));
  }
  for (const r of openReg.openRepos || []) {
    if (r.repo) repoSlugs.add(r.repo.toLowerCase());
    if (r.paper) collectArxiv(r.paper);
  }
  for (const r of openReg.closedLandmarks || []) {
    if (r.link) collectArxiv(r.link);
  }
  for (const d of ddReg.items || []) {
    for (const a of d.arxiv || []) collectArxiv(a);
    for (const g of d.github || []) repoSlugs.add(g.toLowerCase());
  }
  return {arxivIds, repoSlugs};
}

function parseAtomEntries(xml) {
  const entries = [];
  for (const block of xml.split('<entry>').slice(1)) {
    const pick = tag => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
      return m ? m[1].replace(/\s+/g, ' ').trim() : '';
    };
    const idUrl = pick('id');
    const aid = idUrl.split('/abs/').pop()?.trim() || '';
    const baseAid = aid.replace(/v\d+$/, '');
    const published = pick('published').slice(0, 10);
    const title = pick('title');
    const summary = pick('summary');
    const authors = [...block.matchAll(/<author>\s*<name>([^<]+)<\/name>/g)].map(m => m[1].trim());
    if (aid && title) {
      entries.push({arxivId: aid, baseId: baseAid, published, title, authors: authors.slice(0, 4), summary: summary.slice(0, 260)});
    }
  }
  return entries;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchArxiv(track, query, maxResults = 20) {
  const params = new URLSearchParams({
    search_query: query,
    sortBy: 'submittedDate',
    sortOrder: 'descending',
    max_results: String(maxResults),
  });
  const url = `https://export.arxiv.org/api/query?${params}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(url, {
      headers: {'User-Agent': 'embodied-world-models-atlas/1.0'},
      signal: AbortSignal.timeout(25_000),
    });
    if (res.ok) {
      const xml = await res.text();
      return parseAtomEntries(xml).map(e => ({track, ...e}));
    }
    if ((res.status === 429 || res.status === 503) && attempt === 0) {
      await sleep(3000);
      continue;
    }
    throw new Error(`arXiv HTTP ${res.status} for ${track}`);
  }
  return [];
}

function searchGithub(track, query, extraArgs = []) {
  try {
    const out = execFileSync(
      'gh',
      ['search', 'repos', query, '--sort', 'stars', '--limit', '15', ...extraArgs,
        '--json', 'fullName,stargazersCount,pushedAt,createdAt,description,url,license'],
      {encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'pipe']},
    );
    return JSON.parse(out).map(r => ({
      track,
      repo: r.fullName,
      stars: r.stargazersCount,
      created: (r.createdAt || '').slice(0, 10),
      updated: (r.pushedAt || '').slice(0, 10),
      license: r.license?.key || 'N/A',
      description: (r.description || '').trim(),
      url: r.url,
    }));
  } catch (err) {
    return [{track, error: err.message.split('\n')[0]}];
  }
}

async function main() {
  const {arxivIds, repoSlugs} = loadExisting();
  const arxivQueries = [
    ['WAM', 'all:"world action model" OR all:"world-action model"'],
    ['VLA', 'all:"vision-language-action" AND (cat:cs.RO OR cat:cs.CV)'],
    ['WM', 'all:"world model" AND cat:cs.RO'],
  ];

  const paperMap = new Map();
  const paperErrors = [];
  for (const [idx, [track, q]] of arxivQueries.entries()) {
    if (idx > 0) await sleep(1200);
    try {
      const items = await fetchArxiv(track, q, 18);
      for (const item of items) {
        if (item.published < cutoffDate) continue;
        if (arxivIds.has(item.baseId) || paperMap.has(item.baseId)) continue;
        paperMap.set(item.baseId, item);
      }
    } catch (err) {
      paperErrors.push(`${track}: ${err.message}`);
    }
  }

  const createdSince = new Date(Date.now() - Math.max(days, 120) * 86400_000).toISOString().slice(0, 10);
  const ghQueries = [
    ['WAM', 'world action model', []],
    ['VLA', 'vision-language-action', ['--created', `>=${createdSince}`]],
    ['WM', 'world model robotics', ['--created', `>=${createdSince}`]],
  ];

  const repoMap = new Map();
  const repoErrors = [];
  for (const [track, q, extra] of ghQueries) {
    for (const item of searchGithub(track, q, extra)) {
      if (item.error) { repoErrors.push(`${track}: ${item.error}`); continue; }
      if (item.stars < minStars) continue;
      const key = item.repo.toLowerCase();
      if (repoSlugs.has(key) || repoMap.has(key)) continue;
      repoMap.set(key, item);
    }
  }

  const papers = [...paperMap.values()].sort((a, b) => b.published.localeCompare(a.published));
  const repos = [...repoMap.values()].sort((a, b) => b.stars - a.stars);
  const payload = {
    generatedAt: new Date().toISOString().slice(0, 10),
    cutoffDate,
    minStars,
    newPapersCount: papers.length,
    newReposCount: repos.length,
    papers,
    repos,
    errors: [...paperErrors, ...repoErrors],
  };

  if (asJson) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  console.log(`# Atlas Discovery Report (${payload.generatedAt}, papers >= ${cutoffDate}, repos >= ${minStars}★)\n`);
  console.log(`## New Candidate Papers (${papers.length})\n`);
  for (const p of papers) {
    console.log(`- [${p.track}] **${p.published}** \`arXiv:${p.arxivId}\` — ${p.title} (${p.authors.join(', ')})`);
  }
  console.log(`\n## New Candidate Open-Source Repos (${repos.length})\n`);
  for (const r of repos) {
    console.log(`- [${r.track}] ★${r.stars} \`${r.repo}\` (created ${r.created}, pushed ${r.updated}) — ${r.description}`);
  }
  if (payload.errors.length) {
    console.log(`\n## Warnings\n${payload.errors.map(e => `- ${e}`).join('\n')}`);
  }
}

main();
