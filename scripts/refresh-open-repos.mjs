#!/usr/bin/env node
/**
 * Refresh live GitHub Stars, pushed date, license, and deterministic composite scores
 * for every repository in data/open-repos-registry.json using `gh api`.
 *
 * Composite score formula (transparent & reproducible):
 *   score = round(25 * log10(stars + 1) + max(0, 30 - 0.8 * ageMonths), 1)
 *   where ageMonths is months between repo release `date` (YYYY-MM) and reference month.
 *
 * Usage:
 *   node scripts/refresh-open-repos.mjs [--dry-run] [--concurrency 6]
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';

const execFileAsync = promisify(execFile);
process.chdir(fileURLToPath(new URL('../', import.meta.url)));

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const concIdx = args.indexOf('--concurrency');
const concurrency = concIdx >= 0 ? Math.max(1, Number(args[concIdx + 1]) || 6) : 6;

const REG_PATH = 'data/open-repos-registry.json';
const CAT_ORDER = ['VLA', 'WM', 'WAM'];

export function computeScore(stars, dateStr, refDate = new Date()) {
  const starPart = 25 * Math.log10(Math.max(0, Number(stars) || 0) + 1);
  const m = String(dateStr || '').match(/^(\d{4})-(\d{2})/);
  let ageMonths = 12;
  if (m) {
    const refY = refDate.getUTCFullYear();
    const refM = refDate.getUTCMonth() + 1;
    ageMonths = Math.max(0, (refY - Number(m[1])) * 12 + (refM - Number(m[2])));
  }
  const recencyPart = Math.max(0, 30 - 0.8 * ageMonths);
  return Math.round((starPart + recencyPart) * 10) / 10;
}

async function fetchRepoMeta(slug) {
  try {
    const {stdout} = await execFileAsync('gh', ['api', `repos/${slug}`], {
      encoding: 'utf8',
      timeout: 25_000,
    });
    const d = JSON.parse(stdout);
    return {
      ok: true,
      stars: Number(d.stargazers_count ?? 0),
      updated: String(d.pushed_at || '').slice(0, 10),
      license: d.license?.spdx_id || 'N/A',
      archived: Boolean(d.archived),
      fullName: d.full_name || slug,
    };
  } catch (err) {
    return {ok: false, reason: String(err.stderr || err.message).trim().slice(0, 120)};
  }
}

async function runPool(items, worker, limit) {
  const results = new Array(items.length);
  let next = 0;
  const runners = Array.from({length: Math.min(limit, items.length)}, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await worker(items[i], i);
    }
  });
  await Promise.all(runners);
  return results;
}

async function main() {
  const reg = JSON.parse(readFileSync(REG_PATH, 'utf8'));
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  let updatedCount = 0;
  let failed = [];

  await runPool(
    reg.openRepos,
    async item => {
      if (!item.repo || !item.repo.includes('/')) return;
      const meta = await fetchRepoMeta(item.repo);
      if (meta.ok) {
        item.stars = meta.stars;
        if (meta.updated) item.updated = meta.updated;
        if (meta.license) item.license = meta.license;
        item.github = `https://github.com/${meta.fullName}`;
        item.repo = meta.fullName;
        if (meta.archived) item.archived = true;
        else delete item.archived;
        updatedCount++;
      } else {
        failed.push(`${item.repo}: ${meta.reason}`);
      }
      item.score = computeScore(item.stars, item.date, today);
    },
    concurrency,
  );

  // Re-sort deterministically by category order, then score desc, then stars desc, then repo asc
  const grouped = [];
  for (const cat of CAT_ORDER) {
    const subset = reg.openRepos
      .filter(r => r.category === cat)
      .sort((a, b) => b.score - a.score || b.stars - a.stars || a.repo.localeCompare(b.repo, 'en'));
    subset.forEach((r, idx) => { r.rank = idx + 1; });
    grouped.push(...subset);
  }
  const others = reg.openRepos.filter(r => !CAT_ORDER.includes(r.category));
  reg.openRepos = [...grouped, ...others];

  reg.updatedAt = todayStr;
  reg.scoringFormula = 'round(25 * log10(stars + 1) + max(0, 30 - 0.8 * ageMonths), 1)';
  reg.counts = {
    openTotal: reg.openRepos.length,
    closedTotal: reg.closedLandmarks.length,
    byCategory: Object.fromEntries(
      CAT_ORDER.map(cat => [
        cat,
        {
          open: reg.openRepos.filter(x => x.category === cat).length,
          closed: reg.closedLandmarks.filter(x => x.category === cat).length,
        },
      ]),
    ),
  };

  if (dryRun) {
    console.log(`[dry-run] Would refresh ${updatedCount}/${reg.openRepos.length} repos (${failed.length} failed).`);
  } else {
    writeFileSync(REG_PATH, JSON.stringify(reg, null, 2) + '\n');
    console.log(`Refreshed ${updatedCount}/${reg.openRepos.length} open repos (${reg.counts.closedTotal} closed landmarks) as of ${todayStr}.`);
  }
  if (failed.length) {
    console.warn(`Warnings (${failed.length}):\n` + failed.map(f => `  - ${f}`).join('\n'));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
