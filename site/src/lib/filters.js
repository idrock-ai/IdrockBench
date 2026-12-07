// Board filters and search folding, shared by the leaderboard and site search.

const DIGRAPH = { ş: 'sh', ç: 'ch' };

/** Lower-case, spell the reform letters out, drop accents and every apostrophe-like mark. */
export function fold(s) {
  return String(s)
    .toLowerCase()
    .replace(/[şç]/g, (c) => DIGRAPH[c])
    .normalize('NFKD')
    .replace(/[̀-ͯʻʼ'‘’`]/g, '');
}

/**
 * Whether a model row passes the toolbar filters. `d` holds the row's data-*
 * strings (params is '' when the size is unknown); `state` is { q, size, family, uz }.
 */
export function matchesFilters(d, state) {
  if (state.q && !fold(`${d.name} ${d.org} ${d.family}`).includes(fold(state.q))) return false;
  const p = d.params === '' || d.params == null ? null : Number(d.params);
  if (state.size === 'small' && !(p !== null && p <= 10)) return false;
  if (state.size === 'large' && !(p !== null && p > 10)) return false;
  if (state.family && d.family !== state.family) return false;
  if (state.uz && d.origin !== 'uz') return false;
  return true;
}
