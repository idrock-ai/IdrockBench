const finite = (v) => typeof v === 'number' && Number.isFinite(v);

/** The highest-scoring published cell in a task column, or null. */
export function bestOf(models, taskId) {
  let best = null;
  for (const m of models) {
    const cell = m.scores?.[taskId];
    if (cell && finite(cell.score) && (!best || cell.score > best.score)) best = cell;
  }
  return best;
}

/** A cell is shaded when its 95% interval reaches the best cell's interval. */
export function isTop(cell, best) {
  if (!cell || !best || !finite(cell.ci_high) || !finite(best.ci_low)) return false;
  return cell.ci_high >= best.ci_low;
}

/** Whether two 95% intervals overlap. */
export function overlaps(a, b) {
  return a.ci_low <= b.ci_high && b.ci_low <= a.ci_high;
}

const round2 = (x) => Math.round(x * 100) / 100;

/** A score rescaled so the task's chance level is 0 and a perfect score is 100. */
export function normalise(score, chancePct) {
  const chance = chancePct / 100;
  if (chance >= 1) return 0;
  return round2(Math.max(0, (score / 100 - chance) / (1 - chance)) * 100);
}

/**
 * The overall index: the mean of a model's normalised scores over the index
 * tasks it has. `chance` maps each index task id to its chance level in %.
 */
export function overallIndex(scores, chance) {
  // Whole hundredths, an exact half rounded up: the same integers as report._composite.
  const hundredths = Object.entries(chance)
    .filter(([id]) => finite(scores?.[id]?.score))
    .map(([id, c]) => Math.round(normalise(scores[id].score, c) * 100));
  const n = hundredths.length;
  if (!n) return null;
  const total = hundredths.reduce((s, v) => s + v, 0);
  return Math.floor((2 * total + n) / (2 * n)) / 100;
}

/**
 * Models sorted by overall index with rank and label. Only equal values share
 * a rank ("=2"); the next rank skips. Models without an index come last, "—".
 */
export function rankByIndex(models) {
  const ranked = models.filter((m) => finite(m.composite))
    .sort((a, b) => b.composite - a.composite || a.name.localeCompare(b.name));
  const rest = models.filter((m) => !finite(m.composite))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [
    ...ranked.map((m) => {
      const rank = 1 + ranked.filter((o) => o.composite > m.composite).length;
      const shared = ranked.some((o) => o !== m && o.composite === m.composite);
      return { ...m, rank, rankLabel: shared ? `=${rank}` : String(rank) };
    }),
    ...rest.map((m) => ({ ...m, rank: null, rankLabel: '—' })),
  ];
}

/** [rank, count] of a model within one task column, or null when it has no cell. */
export function taskRank(models, model, taskId) {
  const cell = model.scores?.[taskId];
  if (!cell || !finite(cell.score)) return null;
  const scored = models.map((m) => m.scores?.[taskId]?.score).filter(finite);
  return [1 + scored.filter((s) => s > cell.score).length, scored.length];
}

/** Median of the finite numbers given, or null when there are none. */
export function median(numbers) {
  const xs = numbers.filter(finite).sort((a, b) => a - b);
  if (!xs.length) return null;
  const mid = xs.length >> 1;
  return xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2;
}
