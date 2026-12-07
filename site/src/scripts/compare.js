// Compare page: reads ?m=slug,slug, renders the comparison table, keeps the URL in step.
import { compareRows, pickSlugs, MAX_COMPARE } from '../lib/compare.js';
import { fmt, signed } from '../lib/format.js';

function h(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v; else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return n;
}
const pct = (v) => `${Math.max(0, Math.min(100, v)).toFixed(1)}%`;

function init(data) {
  const { lang, s } = data;
  const out = document.querySelector('[data-cmp-out]');
  const chips = document.querySelector('[data-cmp-chips]');
  const add = document.querySelector('[data-cmp-add]');
  const max = document.querySelector('[data-cmp-max]');
  const params = new URLSearchParams(location.search);
  let slugs = pickSlugs(data.models, (params.get('m') || '').split(',').filter(Boolean));

  function strip(c, chance) {
    const st = h('span', { class: 'st', 'aria-hidden': 'true' });
    if (c.ci_low != null) st.append(h('i', { style: `left:${pct(c.ci_low)};width:${pct(Math.max(c.ci_high - c.ci_low, 1))}` }));
    if (chance > 0) st.append(h('u', { style: `left:${pct(chance)}` }));
    st.append(h('b', { style: `left:${pct(c.score)}` }));
    return st;
  }
  function scoreCell(c, chance) {
    if (c.score == null) return h('td', { class: 'n' }, h('span', { class: 'wh' }, '—'));
    const cls = ['cell', c.provisional ? 'p' : '', c.low ? 'c' : ''].filter(Boolean).join(' ');
    return h('td', { class: `n${c.best ? ' top' : ''}` }, h('span', { class: cls }, h('span', { class: 'v' }, fmt(c.score, lang)), strip(c, chance)));
  }
  function diffCell(row, n) {
    if (n !== 2) return null;
    if (row.diff == null) return h('td', { class: 'n dl' }, '—');
    return h('td', { class: 'n dl' }, h('b', {}, signed(row.diff, lang)));
  }

  function render() {
    const res = compareRows(data.models, data.tasks, slugs);
    const n = res.models.length;
    const head = h('tr', {}, h('th', { scope: 'col' }, s.task),
      res.models.map((m) => h('th', { class: 'n', scope: 'col' }, h('a', { href: m.href }, m.name), h('small', {}, `${m.org} · #${m.rankLabel}`))),
      n === 2 ? h('th', { class: 'n', scope: 'col' }, s.diff) : null);
    const body = h('tbody');
    body.append(h('tr', { class: 'tot' }, h('th', { scope: 'row' }, s.overall),
      res.overall.cells.map((c) => h('td', { class: 'n' }, h('b', {}, fmt(c.score, lang, 2)),
        c.partial ? h('small', { class: 'pt', title: s.partialTitle.replace('#u', c.partial.used).replace('#t', c.partial.total) }, `${c.partial.used}/${c.partial.total}`) : null)),
      n === 2 ? h('td', { class: 'n dl' }, res.overall.diff == null ? '—' : h('b', {}, signed(res.overall.diff, lang, 2))) : null));
    for (const row of res.rows) {
      const task = data.tasks.find((x) => x.id === row.id);
      body.append(h('tr', {}, h('th', { scope: 'row' }, h('a', { href: task.href }, task.name)),
        row.cells.map((c) => scoreCell(c, task.chance)), diffCell(row, n)));
    }
    if (res.subjects.length) {
      body.append(h('tr', { class: 'grp-row' }, h('th', { colspan: n + 1 + (n === 2 ? 1 : 0), scope: 'colgroup' }, s.subjects)));
      for (const row of res.subjects) {
        body.append(h('tr', { class: 'sub' }, h('th', { scope: 'row' }, data.subjects[row.id]),
          row.cells.map((c) => scoreCell(c, 25)), diffCell(row, n)));
      }
    }
    out.replaceChildren(h('table', { class: 'cmp' }, h('thead', {}, head), body));

    chips.replaceChildren(...res.models.map((m) => h('span', { class: 'chip on' }, m.name,
      n > 1 ? h('button', { type: 'button', class: 'chip-x', 'data-remove': m.slug, 'aria-label': s.remove.replace('#', m.name) }, '×') : null)));
    add.replaceChildren(add.options[0] ?? h('option', { value: '' }));
    for (const m of data.models) if (!slugs.includes(m.slug)) add.append(h('option', { value: m.slug }, m.name));
    add.value = '';
    add.disabled = n >= MAX_COMPARE;
    max.hidden = n < MAX_COMPARE;

    const qs = new URLSearchParams(location.search);
    qs.set('m', slugs.join(','));
    history.replaceState(null, '', `${location.pathname}?${qs}`);
  }

  add.addEventListener('change', () => {
    if (add.value && slugs.length < MAX_COMPARE) slugs = [...slugs, add.value];
    render();
  });
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (!b) return;
    slugs = slugs.filter((x) => x !== b.dataset.remove);
    render();
  });
  render();
}

const dataEl = document.querySelector('[data-cmp-data]');
if (dataEl) init(JSON.parse(dataEl.textContent));
