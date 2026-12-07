import uz from '../i18n/uz.js';
import en from '../i18n/en.js';

export const LANGS = ['uz', 'en'];
export const DEFAULT_LANG = 'uz';

const DICTS = { uz, en };

/**
 * Translated string for `key`, with {name} placeholders filled from `vars`.
 * A value may be plural forms ({ one, other }); the form follows `vars.count`,
 * or `vars.n` when no count is given.
 */
export function t(lang, key, vars = {}) {
  let value = DICTS[lang]?.[key];
  if (value === undefined) throw new Error(`Missing translation ${lang}.${key}`);
  if (typeof value === 'object') {
    const n = Number(vars.count ?? vars.n);
    value = value[new Intl.PluralRules(lang).select(n)] ?? value.other;
  }
  return String(value).replace(/\{(\w+)\}/g, (match, name) =>
    vars[name] === undefined ? match : String(vars[name]));
}

/** Site path for a language: Uzbek at the root, English under /en. */
export function path(lang, p = '/') {
  if (lang === DEFAULT_LANG) return p;
  return p === '/' ? `/${lang}/` : `/${lang}${p}`;
}

/** The same page in another language. */
export function swapLang(current, toLang) {
  let bare = current;
  for (const l of LANGS) {
    if (l === DEFAULT_LANG) continue;
    if (bare === `/${l}`) bare = '/';
    else if (bare.startsWith(`/${l}/`)) bare = bare.slice(l.length + 1);
  }
  return path(toLang, bare);
}
