const MINUS = '−';
const NBSP = ' ';

const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const missing = (v) => v === null || v === undefined || Number.isNaN(v);

/** Decimal number in the reader's language: 52,3 (uz) or 52.3 (en). */
export function fmt(value, lang, digits = 1) {
  if (missing(value)) return '—';
  const text = Math.abs(value).toFixed(digits);
  const local = lang === 'uz' ? text.replace('.', ',') : text;
  return value < 0 && Number(text) !== 0 ? MINUS + local : local;
}

/** A difference with its sign: +6,7 or −19,9. */
export function signed(value, lang, digits = 1) {
  const body = fmt(value, lang, digits);
  return value > 0 && Number(Math.abs(value).toFixed(digits)) !== 0 ? '+' + body : body;
}

/** Whole number with thousands grouped: 2 062 (uz) or 2,062 (en). */
export function fmtInt(n, lang) {
  if (missing(n)) return '—';
  const sep = lang === 'uz' ? NBSP : ',';
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/** Calendar date from an ISO string: 2026-yil 2-sentabr or 2 September 2026. */
export function fmtDate(iso, lang) {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return lang === 'uz'
    ? `${y}-yil ${d}-${UZ_MONTHS[m - 1]}`
    : `${d} ${EN_MONTHS[m - 1]} ${y}`;
}

/** Quantisation as its bit width, upper case, without the suffix: "Q4_K_M" → "Q4". */
export function fmtQuant(q) {
  return q ? String(q).split('_')[0].toUpperCase() : '';
}
