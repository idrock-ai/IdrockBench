// Client-drawn SVG charts. Colours are resolved from CSS tokens at draw time,
// so a redraw on theme change picks up the dark palette, and the exported PNG
// carries real colours.

const NS = 'http://www.w3.org/2000/svg';
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const FONT = "'Inter Variable', system-ui, sans-serif";

function el(tag, attrs = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  if (text !== undefined) node.textContent = text;
  return node;
}
function label(x, y, text, opts = {}) {
  return el('text', {
    x, y, 'text-anchor': opts.anchor || 'start', 'font-size': opts.size || 12, 'font-family': FONT,
    'font-weight': opts.weight || 400, fill: opts.fill || css('--ink'),
    ...(opts.halo ? { stroke: css('--card'), 'stroke-width': 4, 'stroke-linejoin': 'round', 'paint-order': 'stroke' } : {}),
  }, text);
}

// One marker per subject, so the series never rely on colour alone.
function marker(shape, cx, cy, fill, stroke) {
  const ring = { fill, stroke, 'stroke-width': 2, 'stroke-linejoin': 'round' };
  if (shape === 'square') return el('rect', { x: cx - 4.5, y: cy - 4.5, width: 9, height: 9, rx: 1.5, ...ring });
  if (shape === 'diamond') return el('polygon', { points: `${cx},${cy - 6} ${cx + 6},${cy} ${cx},${cy + 6} ${cx - 6},${cy}`, ...ring });
  if (shape === 'triangle') return el('polygon', { points: `${cx},${cy - 6} ${cx + 6},${cy + 4.5} ${cx - 6},${cy + 4.5}`, ...ring });
  return el('circle', { cx, cy, r: 5, ...ring });
}
function fitText(node, width) {
  const full = node.textContent;
  let n = full.length;
  while (n > 4 && node.getComputedTextLength() > width) node.textContent = `${full.slice(0, --n).trimEnd()}…`;
}

/* ---------- tooltip ---------- */
let tip;
function showTip(x, y, build) {
  if (!tip) { tip = document.createElement('div'); tip.className = 'ctip'; document.body.append(tip); }
  tip.replaceChildren();
  build(tip);
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  let left = x + 14;
  let top = y + 14;
  if (left + r.width > innerWidth - 8) left = x - r.width - 14;
  if (top + r.height > innerHeight - 8) top = y - r.height - 14;
  tip.style.left = `${Math.max(8, left)}px`;
  tip.style.top = `${Math.max(8, top)}px`;
}
function hideTip() { if (tip) tip.hidden = true; }
const line = (parent, tag, text, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; n.textContent = text; parent.append(n); return n; };

/* ---------- size vs overall index ---------- */
function drawSize(fig, data) {
  const svg = fig.querySelector('svg');
  const W = fig.clientWidth;
  const H = fig.clientHeight;
  if (!W || !H) return null;
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const narrow = W < 460;
  const L = 30; const R = narrow ? 84 : 104; const T = 10; const B = 26;
  const ps = data.points.map((p) => p.p);
  const lo = Math.log(Math.min(...ps) * 0.7);
  const hi = Math.log(Math.max(...ps) * 1.25);
  const top = Math.ceil(Math.max(...data.points.map((p) => p.c)) / 10) * 10 + (narrow ? 0 : 0);
  const x = (v) => L + ((Math.log(v) - lo) / (hi - lo)) * (W - L - R);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const rule = css('--rule'); const mut = css('--mut'); const bg = css('--card');

  for (let t = 0; t <= top; t += 10) {
    svg.append(el('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), stroke: rule, 'stroke-width': 1 }));
    svg.append(label(L - 8, y(t) + 4, String(t), { anchor: 'end', fill: mut, size: 11.5 }));
  }
  const ticks = (narrow ? [1, 4, 16] : [0.5, 1, 2, 4, 8, 16, 32]).filter((t) => Math.log(t) >= lo && Math.log(t) <= hi);
  for (const t of ticks) svg.append(label(x(t), H - B + 18, `${String(t).replace('.', data.lang === 'uz' ? ',' : '.')}B`, { anchor: 'middle', fill: mut, size: 11.5 }));

  const placed = [];
  const free = (yy) => placed.every((p) => Math.abs(p - yy) >= 14);
  const pts = data.points.map((p) => ({ ...p, X: x(p.p), Y: y(p.c) }));

  for (const f of data.families) {
    const colour = css(f.colour);
    const fp = pts.filter((p) => p.fam === f.name).sort((a, b) => a.p - b.p);
    if (!fp.length) continue;
    svg.append(el('polyline', { points: fp.map((p) => `${p.X.toFixed(1)},${p.Y.toFixed(1)}`).join(' '), fill: 'none', stroke: colour, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    for (const p of fp) svg.append(el('circle', { cx: p.X, cy: p.Y, r: 5, fill: colour, stroke: bg, 'stroke-width': 2 }));
    const end = fp[fp.length - 1];
    let ly = end.Y + 4;
    while (!free(ly)) ly += 14;
    placed.push(ly);
    svg.append(label(end.X + 9, ly, f.name, { weight: 600, halo: true }));
  }
  for (const p of pts.filter((q) => !q.fam)) {
    svg.append(el('circle', { cx: p.X, cy: p.Y, r: 4.5, fill: bg, stroke: mut, 'stroke-width': 2 }));
  }
  for (const p of pts.filter((q) => q.top || !q.fam).sort((a, b) => a.Y - b.Y)) {
    let ly = p.Y - 8;
    while (!free(ly)) ly += 14;
    placed.push(ly);
    svg.append(label(p.X - 8, ly, p.name, { anchor: 'end', halo: true, size: 11.5 }));
  }

  const ring = el('circle', { r: 8, fill: 'none', stroke: css('--ink'), 'stroke-width': 1.5, visibility: 'hidden' });
  svg.append(ring);
  const nearest = (mx, my) => {
    let best = null; let d = 28;
    for (const p of pts) { const dd = Math.hypot(p.X - mx, p.Y - my); if (dd < d) { d = dd; best = p; } }
    return best;
  };
  const point = (e) => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  svg.onpointermove = (e) => {
    const p = nearest(...point(e));
    if (!p) { ring.setAttribute('visibility', 'hidden'); hideTip(); svg.style.cursor = ''; return; }
    ring.setAttribute('cx', p.X); ring.setAttribute('cy', p.Y); ring.setAttribute('visibility', 'visible');
    svg.style.cursor = 'pointer';
    showTip(e.clientX, e.clientY, (t) => { line(t, 'b', p.tip); line(t, 'div', p.name); line(t, 'small', p.sub); });
  };
  svg.onpointerleave = () => { ring.setAttribute('visibility', 'hidden'); hideTip(); };
  svg.onclick = (e) => { const p = nearest(...point(e)); if (p) location.href = p.href; };

  return [
    ...data.families.map((f) => ({ label: f.name, colour: css(f.colour) })),
    { label: data.other, colour: mut, hollow: true },
  ];
}

/* ---------- DTM by subject ---------- */
function drawSubjects(fig, data) {
  const svg = fig.querySelector('svg');
  const W = fig.clientWidth;
  const H = fig.clientHeight;
  if (!W || !H) return null;
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const rowH = 24; const T = 4; const B = 26;
  const labelW = Math.min(184, Math.round(W * 0.38));
  const L = labelW + 8; const R = 10;
  const vals = data.rows.flatMap((r) => Object.values(r.s).map((c) => c.v)).concat(data.chance);
  const lo = Math.floor(Math.min(...vals) / 10) * 10;
  const hi = Math.ceil(Math.max(...vals) / 10) * 10;
  const x = (v) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const rule = css('--rule'); const mut = css('--mut'); const bg = css('--card');
  const colours = Object.fromEntries(data.subjects.map((s) => [s.id, css(s.colour)]));
  const bottom = T + data.rows.length * rowH;

  for (let t = lo; t <= hi; t += 10) {
    svg.append(el('line', { x1: x(t), x2: x(t), y1: T, y2: bottom, stroke: rule, 'stroke-width': 1 }));
    svg.append(label(x(t), bottom + 16, `${t}%`, { anchor: 'middle', fill: mut, size: 11.5 }));
  }
  svg.append(el('line', { x1: x(data.chance), x2: x(data.chance), y1: T, y2: bottom, stroke: css('--ink'), 'stroke-width': 1, opacity: 0.45 }));

  data.rows.forEach((r, i) => {
    const cy = T + i * rowH + rowH / 2;
    const name = label(0, cy + 4, r.name, { size: 12 });
    svg.append(name);
    fitText(name, labelW);
    const xs = Object.values(r.s).map((c) => x(c.v));
    svg.append(el('line', { x1: Math.min(...xs), x2: Math.max(...xs), y1: cy, y2: cy, stroke: mut, 'stroke-width': 1, opacity: 0.45 }));
    for (const s of data.subjects) {
      const c = r.s[s.id];
      if (!c) continue;
      svg.append(marker(s.shape, x(c.v), cy, colours[s.id], bg));
    }
  });

  const band = el('rect', { x: 0, width: W, height: rowH, fill: css('--soft'), visibility: 'hidden' });
  svg.prepend(band);
  svg.onpointermove = (e) => {
    const rect = svg.getBoundingClientRect();
    const i = Math.floor((e.clientY - rect.top - T) / rowH);
    const r = data.rows[i];
    if (!r) { band.setAttribute('visibility', 'hidden'); hideTip(); svg.style.cursor = ''; return; }
    band.setAttribute('y', T + i * rowH); band.setAttribute('visibility', 'visible');
    svg.style.cursor = 'pointer';
    showTip(e.clientX, e.clientY, (t) => {
      line(t, 'div', r.name).style.fontWeight = '600';
      for (const s of data.subjects) {
        const c = r.s[s.id];
        if (!c) continue;
        const row = line(t, 'div', '', 'row');
        const key = document.createElement('i'); key.className = `mk ${s.shape}`; key.style.setProperty('--k', colours[s.id]);
        const v = document.createElement('b'); v.textContent = c.f; v.style.display = 'inline'; v.style.fontSize = '13px';
        const n = document.createElement('small'); n.textContent = s.label;
        row.append(key, v, n);
      }
    });
  };
  svg.onpointerleave = () => { band.setAttribute('visibility', 'hidden'); hideTip(); };
  svg.onclick = (e) => {
    const rect = svg.getBoundingClientRect();
    const r = data.rows[Math.floor((e.clientY - rect.top - T) / rowH)];
    if (r) location.href = r.href;
  };

  return [
    ...data.subjects.map((s) => ({ label: s.label, colour: colours[s.id], shape: s.shape })),
    { label: data.chanceLabel, colour: css('--mut'), line: true },
  ];
}

const DRAW = { size: drawSize, subjects: drawSubjects };
const figs = [...document.querySelectorAll('[data-chart]')].map((fig) => ({
  fig,
  kind: fig.dataset.chart,
  data: JSON.parse(fig.querySelector('script[type="application/json"]').textContent),
  legend: null,
}));
function drawAll() { for (const f of figs) f.legend = DRAW[f.kind]?.(f.fig, f.data) ?? f.legend; }
if (figs.length) {
  const ro = new ResizeObserver(() => drawAll());
  figs.forEach((f) => ro.observe(f.fig));
  addEventListener('themechange', () => requestAnimationFrame(drawAll));
}

/* ---------- card tools ---------- */
for (const card of document.querySelectorAll('[data-chart-card]')) {
  const body = card.querySelector('.ccb');
  const tableBox = card.querySelector('.chart-table');
  const tableBtn = card.querySelector('[data-chart-table]');
  tableBtn?.addEventListener('click', () => {
    const on = tableBox.hidden;
    tableBox.hidden = !on;
    body.classList.toggle('tabled', on);
    tableBtn.setAttribute('aria-pressed', String(on));
    if (!on) requestAnimationFrame(drawAll);
  });
  card.querySelector('[data-chart-png]')?.addEventListener('click', () => exportPng(card));
}

async function exportPng(card) {
  const f = figs.find((x) => card.contains(x.fig));
  if (!f) return;
  if (card.querySelector('.ccb').classList.contains('tabled')) card.querySelector('[data-chart-table]').click();
  f.legend = DRAW[f.kind](f.fig, f.data);
  const svg = f.fig.querySelector('svg').cloneNode(true);
  svg.setAttribute('xmlns', NS);
  const W = f.fig.clientWidth; const H = f.fig.clientHeight;
  svg.setAttribute('width', W); svg.setAttribute('height', H);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  const img = new Image();
  await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = url; });
  const pad = 20; const head = 62; const leg = 24; const foot = 30; const s = 2;
  const canvas = document.createElement('canvas');
  canvas.width = (W + pad * 2) * s; canvas.height = (H + head + leg + foot) * s;
  const ctx = canvas.getContext('2d');
  ctx.scale(s, s);
  ctx.fillStyle = css('--card'); ctx.fillRect(0, 0, W + pad * 2, H + head + leg + foot);
  ctx.fillStyle = css('--ink'); ctx.font = `600 16px ${FONT}`;
  ctx.fillText(card.querySelector('h3').textContent, pad, 28);
  ctx.fillStyle = css('--mut'); ctx.font = `12.5px ${FONT}`;
  ctx.fillText(card.querySelector('.cch p')?.textContent ?? '', pad, 48);
  let lx = pad;
  for (const item of f.legend || []) {
    ctx.beginPath();
    if (item.line) { ctx.fillStyle = item.colour; ctx.fillRect(lx, head + 6, 2, 10); }
    else if (item.shape && item.shape !== 'circle') {
      const [cx, cy] = [lx + 5, head + 11];
      if (item.shape === 'square') ctx.rect(cx - 4.5, cy - 4.5, 9, 9);
      else if (item.shape === 'diamond') { ctx.moveTo(cx, cy - 5.5); ctx.lineTo(cx + 5.5, cy); ctx.lineTo(cx, cy + 5.5); ctx.lineTo(cx - 5.5, cy); }
      else { ctx.moveTo(cx, cy - 5.5); ctx.lineTo(cx + 5.5, cy + 4); ctx.lineTo(cx - 5.5, cy + 4); }
      ctx.closePath(); ctx.fillStyle = item.colour; ctx.fill();
    } else {
      ctx.arc(lx + 5, head + 11, 4.5, 0, Math.PI * 2);
      if (item.hollow) { ctx.strokeStyle = item.colour; ctx.lineWidth = 2; ctx.stroke(); } else { ctx.fillStyle = item.colour; ctx.fill(); }
    }
    ctx.fillStyle = css('--mut'); ctx.font = `12px ${FONT}`;
    ctx.fillText(item.label, lx + 14, head + 15);
    lx += 14 + ctx.measureText(item.label).width + 16;
  }
  ctx.drawImage(img, pad, head + leg, W, H);
  URL.revokeObjectURL(url);
  ctx.fillStyle = css('--mut'); ctx.font = `11.5px ${FONT}`;
  ctx.fillText(`${card.dataset.source} · ${card.dataset.count}`, pad, head + leg + H + 20);
  const a = document.createElement('a');
  a.download = `idrock-eval-${card.id}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}
