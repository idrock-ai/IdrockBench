/**
 * The idrock mark: 36 tapered rays around a four-pointed opening, as one SVG
 * path in a -50..50 box. Rays on the axes start further out than the diagonals.
 */
export function logoPath() {
  const R = 49;
  const parts = [];
  for (let i = 0; i < 36; i += 1) {
    const a = (i * Math.PI) / 18;
    const inner = R * (0.24 + 0.17 * Math.abs(Math.cos(2 * a)) ** 3);
    const w = 2.6;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const px = -s;
    const py = c;
    const tip = [c * inner, s * inner];
    const end = [c * (R - w), s * (R - w)];
    const f = (n) => n.toFixed(2);
    parts.push(
      `M${f(tip[0])} ${f(tip[1])}`
      + `L${f(end[0] + px * w)} ${f(end[1] + py * w)}`
      + `A${w} ${w} 0 0 1 ${f(end[0] - px * w)} ${f(end[1] - py * w)}Z`,
    );
  }
  return parts.join('');
}
