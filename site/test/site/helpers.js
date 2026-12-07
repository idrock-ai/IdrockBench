import { readFileSync, existsSync } from 'node:fs';

export const DIST = new URL('../../dist/', import.meta.url);

/** HTML of a built page, by site path ("/", "/en/matn/dtm/"). */
export function page(path) {
  const file = new URL(`.${path.endsWith('/') ? path : `${path}/`}index.html`, DIST);
  if (!existsSync(file)) throw new Error(`not built: ${path}`);
  return readFileSync(file, 'utf8');
}

/** The first element region that starts with `open` and ends with the matching `close`. */
export function region(html, open, close) {
  const start = html.indexOf(open);
  if (start < 0) return '';
  const end = html.indexOf(close, start);
  return html.slice(start, end < 0 ? undefined : end + close.length);
}

/** Rows carrying data-slug in an HTML fragment: [{slug, attrs, body}]. */
export function slugRows(html, tag = 'tr') {
  const re = new RegExp(`<${tag}\\b([^>]*\\bdata-slug="([^"]+)"[^>]*)>([\\s\\S]*?)</${tag}>`, 'g');
  return [...html.matchAll(re)].map((m) => ({ attrs: m[1], slug: m[2], body: m[3] }));
}

/** Text with tags stripped and whitespace collapsed. */
export const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
