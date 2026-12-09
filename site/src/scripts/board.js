// Leaderboard behaviour: filters, sort, row details, phone list, compare tray.
// Ranks never change; sorting only reorders rows.

import { matchesFilters } from '../lib/filters.js';

const MAX_PICK = 4;

const root = document.querySelector('[data-board]');
if (root) init(root);

function init(root) {
  const table = root.querySelector('table.lb');
  const tbody = table.tBodies[0];
  const rows = [...tbody.querySelectorAll('tr[data-slug]')];
  const details = new Map(rows.map((r) => [r.dataset.slug, tbody.querySelector(`tr[data-exp="${r.dataset.slug}"]`)]));
  const plist = root.querySelector('.plist');
  const items = [...plist.querySelectorAll('li[data-slug]')];
  const empty = root.querySelector('[data-empty]');
  const bar = document.querySelector('[data-filters]');
  const names = new Map(rows.map((r) => [r.dataset.slug, r.dataset.name]));

  const params = new URLSearchParams(location.search);
  const state = {
    q: params.get('q') || '',
    size: ['small', 'large'].includes(params.get('size')) ? params.get('size') : '',
    family: params.get('family') || '',
    uz: params.get('uz') === '1',
    sort: params.get('sort') || 'overall',
    metric: 'overall',
  };
  if (!table.querySelector(`[data-sort="${CSS.escape(state.sort)}"]`)) state.sort = 'overall';
  state.metric = state.sort;
  const picked = new Set();

  /* ---- controls ---- */
  const q = bar?.querySelector('[data-f-q]');
  const fam = bar?.querySelector('[data-f-family]');
  const uz = bar?.querySelector('[data-f-uz]');
  if (q) q.value = state.q;
  if (fam && [...fam.options].some((o) => o.value === state.family)) fam.value = state.family; else state.family = '';
  if (uz) uz.checked = state.uz;
  bar?.querySelectorAll('[data-f-size]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.fSize === state.size));
    b.addEventListener('click', () => { state.size = b.dataset.fSize; syncSize(); apply(); });
  });
  function syncSize() {
    bar.querySelectorAll('[data-f-size]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.fSize === state.size)));
  }
  q?.addEventListener('input', () => { state.q = q.value.trim(); apply(); });
  fam?.addEventListener('change', () => { state.family = fam.value; apply(); });
  uz?.addEventListener('change', () => { state.uz = uz.checked; apply(); });

  table.querySelectorAll('[data-sort]').forEach((b) => b.addEventListener('click', () => {
    state.sort = b.dataset.sort;
    state.metric = state.sort;
    apply();
  }));
  root.querySelectorAll('[data-metric]').forEach((b) => b.addEventListener('click', () => {
    state.metric = b.dataset.metric;
    state.sort = state.metric;
    apply();
  }));

  /* ---- filter and sort ---- */
  const matches = (d) => matchesFilters(d, state);
  const rowValue = (r) => Number(r.querySelector(`td[data-task="${state.sort}"]`)?.dataset.v ?? -1);
  const byRank = (a, b) => (Number(a.dataset.rank) || 1e9) - (Number(b.dataset.rank) || 1e9);

  function apply() {
    let shown = 0;
    for (const r of rows) {
      const ok = matches(r.dataset);
      r.hidden = !ok;
      if (!ok) setOpen(r, false);
      if (ok) shown += 1;
    }
    for (const li of items) li.hidden = !matches(li.dataset);
    empty.hidden = shown > 0;

    const sorted = rows.slice().sort((a, b) => rowValue(b) - rowValue(a) || byRank(a, b));
    for (const r of sorted) tbody.append(r, details.get(r.dataset.slug));
    table.querySelectorAll('thead th').forEach((th) => {
      const b = th.querySelector('[data-sort]');
      if (!b) return;
      if (b.dataset.sort === state.sort) th.setAttribute('aria-sort', 'descending');
      else th.removeAttribute('aria-sort');
    });

    const m = state.metric;
    const vOf = (li) => Number(li.getAttribute(`data-v-${m}`));
    const max = Math.max(1, ...items.map(vOf));
    items.slice().sort((a, b) => vOf(b) - vOf(a) || byRank(a, b)).forEach((li) => plist.append(li));
    const FLAG = { p: 'warn', c: 'muted' };
    for (const li of items) {
      const pv = li.querySelector('.pv');
      pv.textContent = li.getAttribute(`data-f-${m}`);
      pv.className = ['pv', FLAG[li.getAttribute(`data-k-${m}`)]].filter(Boolean).join(' ');
      const mark = li.getAttribute(`data-x-${m}`);
      if (mark) {
        const small = document.createElement('small');
        small.textContent = mark;
        pv.append(small);
      }
      const v = vOf(li);
      li.querySelector('.pn i').style.width = `${v > 0 ? (v / max) * 100 : 0}%`;
    }
    root.querySelectorAll('[data-metric]').forEach((b) => {
      const on = b.dataset.metric === m;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });

    const next = new URLSearchParams();
    if (state.q) next.set('q', state.q);
    if (state.size) next.set('size', state.size);
    if (state.family) next.set('family', state.family);
    if (state.uz) next.set('uz', '1');
    if (state.sort !== 'overall') next.set('sort', state.sort);
    const qs = next.toString();
    history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  }

  /* ---- row details ---- */
  function setOpen(r, open) {
    const d = details.get(r.dataset.slug);
    if (!d) return;
    d.hidden = !open;
    r.classList.toggle('open', open);
    r.querySelector('.xp')?.setAttribute('aria-expanded', String(open));
  }
  tbody.addEventListener('click', (e) => {
    const r = e.target.closest('tr[data-slug]');
    if (!r) return;
    if (e.target.closest('a, input, label')) return;
    if (e.target.closest('button') && !e.target.closest('.xp')) return;
    setOpen(r, details.get(r.dataset.slug).hidden);
  });

  /* ---- selection and tray ---- */
  const tray = root.querySelector('[data-tray]');
  const go = tray.querySelector('[data-tray-go]');
  function syncPicks() {
    for (const box of root.querySelectorAll('[data-pick]')) {
      box.checked = picked.has(box.dataset.pick);
      box.disabled = !box.checked && picked.size >= MAX_PICK;
      box.closest('tr').classList.toggle('picked', box.checked);
    }
    for (const li of items) li.classList.toggle('picked', picked.has(li.dataset.slug));
    document.querySelectorAll('[data-psheet] [data-pick-toggle]').forEach((b) => {
      b.setAttribute('aria-pressed', String(picked.has(b.dataset.pickToggle)));
    });
    tray.hidden = picked.size === 0;
    const count = tray.querySelector('[data-tray-count]');
    count.textContent = (picked.size === 1 ? count.dataset.tplOne : count.dataset.tpl).replace('#', String(picked.size));
    tray.querySelector('[data-tray-names]').textContent = [...picked].map((s) => names.get(s)).join(', ');
    tray.querySelector('[data-tray-max]').hidden = picked.size < MAX_PICK;
    go.href = `${go.dataset.base}?m=${[...picked].join(',')}`;
  }
  function toggle(slug, on = !picked.has(slug)) {
    if (on && picked.size >= MAX_PICK) return;
    if (on) picked.add(slug); else picked.delete(slug);
    syncPicks();
  }
  root.addEventListener('change', (e) => {
    const box = e.target.closest('[data-pick]');
    if (box) toggle(box.dataset.pick, box.checked);
  });
  tray.querySelector('[data-tray-clear]').addEventListener('click', () => { picked.clear(); syncPicks(); });

  /* ---- phone sheet ---- */
  const sheet = root.querySelector('[data-psheet]');
  const body = sheet.querySelector('[data-psheet-body]');
  plist.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sheet]');
    if (!btn) return;
    const tpl = root.querySelector(`template[data-sheet-for="${CSS.escape(btn.dataset.sheet)}"]`);
    body.replaceChildren(tpl.content.cloneNode(true));
    syncPicks();
    sheet.showModal();
  });
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) { sheet.close(); return; }
    const pick = e.target.closest('[data-pick-toggle]');
    if (pick) toggle(pick.dataset.pickToggle);
  });

  apply();
  syncPicks();
}
