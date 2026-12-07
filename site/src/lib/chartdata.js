/**
 * Plain data for the client-drawn charts, built at page build time.
 * Colour follows the family, never the rank: Uzbek-made families take the
 * second series colour (turquoise family); the others take the remaining
 * series colours in alphabetical order of family name.
 */
export function familyColours(models) {
  const counts = new Map();
  for (const m of models) if (m.family) counts.set(m.family, (counts.get(m.family) || 0) + 1);
  const multi = [...counts].filter(([, n]) => n > 1).map(([f]) => f).sort();
  const uz = new Set(models.filter((m) => m.origin === 'uz' && m.family).map((m) => m.family));
  const rest = ['--c1', '--c3', '--c4'];
  const out = {};
  let i = 0;
  for (const f of multi) {
    if (uz.has(f)) out[f] = '--c2';
    else out[f] = rest[i++] ?? '--mut';
  }
  return out;
}

export const SUBJECTS = [
  { id: 'matematika', colour: '--c1', shape: 'circle' },
  { id: 'tarix', colour: '--c2', shape: 'square' },
  { id: 'ona_tili', colour: '--c3', shape: 'diamond' },
  { id: 'fizika', colour: '--c4', shape: 'triangle' },
];

/** Points for the size chart: models with both a parameter count and an overall index. */
export function scatterPoints(models) {
  const colours = familyColours(models);
  return models
    .filter((m) => m.paramsB != null && m.composite != null)
    .map((m) => ({ slug: m.slug, name: m.name, p: m.paramsB, c: m.composite, fam: colours[m.family] ? m.family : null, top: m.rank === 1 }));
}
