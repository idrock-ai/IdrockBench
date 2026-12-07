import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { TASKS } from './tasks.js';
import { overallIndex, rankByIndex } from './stats.js';

const SITE = process.cwd();
const DEFAULTS = {
  resultsPath: resolve(SITE, 'results.json'),
  configsDir: resolve(SITE, '../configs/models'),
  runsDir: resolve(SITE, '../runs'),
};

/** Lower-case URL slug: "Qwen3.6 27B" → "qwen3-6-27b". */
export function slugify(name) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Model configs keyed by display name: {slug, paramsB, family, origin}. */
function readConfigs(dir) {
  const byName = new Map();
  if (!existsSync(dir)) return byName;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort()) {
    const data = parseYaml(readFileSync(join(dir, file), 'utf8')) || {};
    const name = data.name || data.model;
    if (!name) continue;
    byName.set(name, {
      slug: file.replace(/\.yaml$/, ''),
      paramsB: typeof data.params_b === 'number' ? data.params_b : null,
      family: data.family || null,
      origin: data.origin || null,
    });
  }
  return byName;
}

/** Every run manifest under runsDir, once per (model, run id). */
function readManifests(dir) {
  if (!existsSync(dir)) return [];
  const seen = new Set();
  const out = [];
  const files = readdirSync(dir, { recursive: true })
    .map(String).filter((f) => f.endsWith('manifest.json')).sort();
  for (const file of files) {
    let manifest;
    try { manifest = JSON.parse(readFileSync(join(dir, file), 'utf8')); } catch { continue; }
    const key = `${manifest.model}\u0000${manifest.run_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(manifest);
  }
  return out;
}

const round2 = (x) => Math.round(x * 100) / 100;
const mean = (xs) => (xs.some((v) => typeof v !== 'number') ? null : xs.reduce((s, v) => s + v, 0) / xs.length);

/**
 * Per-subject scores for a published cell, read from the run manifests that
 * produced it (same model, dataset hash and task version), averaged over
 * replicates. Mirrors report.subject_breakdown until results.json carries them.
 */
function subjectsFromManifests(manifests, modelName, taskId, cell) {
  const entries = manifests
    .filter((m) => m.model === modelName)
    .map((m) => m.tasks?.[taskId])
    .filter((e) => e && e.metrics?.primary != null
      && (e.dataset_sha256 || '').slice(0, 12) === cell.dataset_sha256
      && e.task_version === cell.task_version);
  const collected = {};
  for (const e of entries) {
    for (const [name, c] of Object.entries(e.breakdown?.subject || {})) {
      if (c.accuracy != null) (collected[name] ||= []).push(c);
    }
  }
  const out = {};
  for (const [name, cells] of Object.entries(collected)) {
    const ciLow = mean(cells.map((c) => c.ci_low));
    const ciHigh = mean(cells.map((c) => c.ci_high));
    const n = mean(cells.map((c) => c.n));
    out[name] = {
      score: round2(mean(cells.map((c) => c.accuracy))),
      ci_low: ciLow == null ? null : round2(ciLow),
      ci_high: ciHigh == null ? null : round2(ciHigh),
      n: n == null ? null : Math.round(n),
    };
  }
  return Object.keys(out).length ? out : null;
}

const cache = new Map();

/** The text leaderboard from results.json, joined with model configs. */
export function loadBoard(options = {}) {
  const opts = { ...DEFAULTS, ...options };
  const key = JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);

  const raw = JSON.parse(readFileSync(opts.resultsPath, 'utf8'));
  const configs = readConfigs(opts.configsDir);
  const manifests = readManifests(opts.runsDir);

  // The overall index covers every published text task, so it is computed
  // here rather than read from results.json, whose suite may list fewer.
  const chance = Object.fromEntries(raw.tasks.map((t) => [t.id, t.chance]));
  const models = rankByIndex(raw.models.map((m) => {
    const cfg = configs.get(m.model);
    const scores = {};
    for (const [taskId, cell] of Object.entries(m.scores || {})) {
      scores[taskId] = { ...cell };
      if (!cell.breakdown) {
        const subjects = subjectsFromManifests(manifests, m.model, taskId, cell);
        if (subjects) scores[taskId].breakdown = subjects;
      }
    }
    return {
      slug: cfg?.slug ?? slugify(m.model),
      name: m.model,
      org: m.organization,
      license: m.license,
      openWeights: m.openWeights,
      weightsUrl: m.weightsUrl || '',
      quant: m.quantization || '',
      paramsB: cfg?.paramsB ?? null,
      family: cfg?.family ?? null,
      origin: cfg?.origin ?? null,
      composite: overallIndex(scores, chance),
      complete: m.complete,
      missing: m.missing || [],
      withheld: m.withheld || {},
      scores,
      runId: m.runId,
      runDate: m.runDate,
      harnessVersion: m.harnessVersion,
      harnessCommit: m.harnessCommit,
      temperature: m.temperature,
    };
  }));

  const published = new Map(raw.tasks.map((t) => [t.id, t]));
  const itemsOf = (id) => Math.max(0, ...raw.models.map((m) =>
    m.scores?.[id]?.n_items ?? m.withheld?.[id]?.n_items ?? 0));
  const tasks = TASKS.filter((t) => published.has(t.id)).map((t) => ({
    ...t,
    items: itemsOf(t.id) || t.items,
    chance: published.get(t.id).chance,
    version: published.get(t.id).version,
  }));

  const board = {
    suite: raw.suite,
    generatedAt: raw.generatedAt,
    notes: raw.notes || {},
    tasks,
    models,
  };
  cache.set(key, board);
  return board;
}
