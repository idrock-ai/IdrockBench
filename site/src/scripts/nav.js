// Navbar behaviour: sticky row 2 state, tasks panel, board pills, search, phone menu.
import { fold } from '../lib/filters.js';

const r1 = document.querySelector('.r1');
const r2 = document.querySelector('[data-r2]');

if (r1 && r2 && 'IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    r2.classList.toggle('stuck', !entry.isIntersecting);
  }).observe(r1);
}

/* Topshiriqlar panel */
const panel = document.getElementById('tasks-panel');
const toggle = document.querySelector('[data-panel-toggle]');
function setPanel(open) {
  if (!panel || !toggle) return;
  panel.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
}
toggle?.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  setPanel(panel.hidden);
});

/* close popovers on outside click and Escape */
document.addEventListener('click', (e) => {
  if (panel && !panel.hidden && !e.target.closest('#tasks-panel, [data-panel-toggle]')) setPanel(false);
  document.querySelectorAll('details.bpill[open]').forEach((d) => {
    if (!d.contains(e.target)) d.open = false;
  });
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (panel && !panel.hidden) { setPanel(false); toggle?.focus(); }
  document.querySelectorAll('details.bpill[open]').forEach((d) => { d.open = false; });
});

/* dialogs */
document.querySelectorAll('dialog.sheet').forEach((dlg) => {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
  });
});
const menu = document.querySelector('[data-menu]');
document.querySelector('[data-menu-open]')?.addEventListener('click', () => menu?.showModal());

/* search */
const dlg = document.querySelector('[data-search]');
const input = dlg?.querySelector('[data-search-input]');
const list = dlg?.querySelector('[data-search-list]');
const empty = dlg?.querySelector('[data-search-empty]');
const index = dlg ? JSON.parse(dlg.querySelector('[data-search-index]').textContent) : [];
let active = 0;

function render() {
  const q = fold(input.value.trim());
  const hits = (q ? index.filter((x) => fold(`${x.name} ${x.sub}`).includes(q)) : index).slice(0, 12);
  active = 0;
  list.replaceChildren(...hits.map((x, i) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = x.href;
    a.setAttribute('role', 'option');
    a.setAttribute('aria-selected', String(i === 0));
    const name = document.createElement('span');
    name.textContent = x.name;
    const sub = document.createElement('small');
    sub.textContent = x.sub;
    a.append(name, sub);
    li.append(a);
    return li;
  }));
  empty.hidden = hits.length > 0;
}
function move(step) {
  const links = [...list.querySelectorAll('a')];
  if (!links.length) return;
  active = (active + step + links.length) % links.length;
  links.forEach((a, i) => a.setAttribute('aria-selected', String(i === active)));
  links[active].scrollIntoView({ block: 'nearest' });
}
function openSearch() {
  if (!dlg || dlg.open) return;
  input.value = '';
  render();
  dlg.showModal();
  input.focus();
}
document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
input?.addEventListener('input', render);
input?.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
  if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
  if (e.key === 'Enter') {
    const a = list.querySelectorAll('a')[active];
    if (a) { e.preventDefault(); location.href = a.href; }
  }
});
document.addEventListener('keydown', (e) => {
  const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
  if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
    e.preventDefault();
    openSearch();
  }
});
