// Pure comparison logic, shared by the build (default view) and the browser (?m=).

export const MAX_COMPARE = 4;
const SUBJECTS = ['matematika', 'tarix', 'ona_tili', 'fizika'];

/** Valid, distinct slugs in the order given, at most four; ranks 1 and 2 when none are valid. */
export function pickSlugs(models, slugs) {
  const known = new Set(models.map((m) => m.slug));
  const out = [];
  for (const s of slugs || []) {
    if (known.has(s) && !out.includes(s)) out.push(s);
    if (out.length === MAX_COMPARE) break;
  }
  if (out.length) return out;
  return models.filter((m) => m.rank != null).sort((a, b) => a.rank - b.rank).slice(0, 2).map((m) => m.slug);
}

/** Whom a model page compares with: the first ranked model that is not this one. */
export function partnerOf(models, slug) {
  const ranked = models.filter((m) => m.rank != null).sort((a, b) => a.rank - b.rank);
  return ranked.find((m) => m.slug !== slug)?.slug ?? null;
}

const clears = (cell, others) => others.length > 0 && others.every((o) => cell.ci_low != null && o.ci_high != null && cell.ci_low > o.ci_high);

/** Mark the cell whose interval clears every other present cell; difference for exactly two. */
function finish(cells) {
  const present = cells.filter((c) => c.score != null);
  for (const c of cells) {
    c.best = c.score != null && present.length > 1 && clears(c, present.filter((o) => o !== c));
  }
  const diff = cells.length === 2 && cells.every((c) => c.score != null) ? cells[1].score - cells[0].score : null;
  return { cells, diff };
}

const cellOf = (c) => ({
  score: c?.score ?? null,
  ci_low: c?.ci_low ?? null,
  ci_high: c?.ci_high ?? null,
  provisional: Boolean(c?.provisional),
  low: Boolean(c?.at_or_below_chance),
});

/** Rows for the compare table: overall, one per task, DTM subjects when any model has them. */
export function compareRows(models, tasks, slugs) {
  const picked = pickSlugs(models, slugs).map((s) => models.find((m) => m.slug === s));
  const partialOf = (m) => {
    const used = tasks.filter((x) => m.scores[x.id]).length;
    return m.composite != null && used < tasks.length ? { used, total: tasks.length } : null;
  };
  const overallCells = picked.map((m) => ({ score: m.composite ?? null, partial: partialOf(m) }));
  const overall = {
    cells: overallCells,
    diff: picked.length === 2 && overallCells.every((c) => c.score != null) ? overallCells[1].score - overallCells[0].score : null,
  };
  const rows = tasks.map((x) => ({
    id: x.id,
    ...finish(picked.map((m) => cellOf(m.scores[x.id]))),
  }));
  const subjects = SUBJECTS
    .filter((s) => picked.some((m) => m.scores.dtm?.breakdown?.[s]))
    .map((s) => ({ id: s, ...finish(picked.map((m) => cellOf(m.scores.dtm?.breakdown?.[s]))) }));
  return { models: picked, overall, rows, subjects };
}
