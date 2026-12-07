// Light by default; a choice is kept in localStorage.theme. The inline script
// in Base.astro applies it before first paint.
const root = document.documentElement;

function apply(theme) {
  root.dataset.theme = theme;
  try { localStorage.setItem('theme', theme); } catch { /* private mode */ }
  sync();
}

function sync() {
  const theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
  document.querySelectorAll('[data-theme-set]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.themeSet === theme));
  });
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(theme === 'dark'));
  });
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim() || '#ffffff');
  window.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
}

document.addEventListener('click', (e) => {
  const toggle = e.target.closest('[data-theme-toggle]');
  if (toggle) apply(root.dataset.theme === 'dark' ? 'light' : 'dark');
  const set = e.target.closest('[data-theme-set]');
  if (set) apply(set.dataset.themeSet);
});

sync();
