// The old one-page site linked to sections by anchor; send those links on.
// Kept free of the dictionaries so the home page script stays small.
import { R } from './routes.js';

const LEGACY = { '#methodology': R.method, '#about': R.method, '#benchmarks': R.tasks };

/** The page an old home-page anchor now lives on, or null to stay. */
export function legacyTarget(hash, lang) {
  const to = LEGACY[hash];
  if (!to) return null;
  return lang === 'en' ? `/en${to}` : to;
}
