/** Path helpers used to author glyphs on the 24-unit grid. All return SVG path data. */
const n = (v: number) => String(Math.round(v * 100) / 100);
export const c = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0Z`;
export const e = (x: number, y: number, rx: number, ry: number) =>
  `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 1 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 1 ${n(-2 * rx)} 0Z`;
export const r = (x: number, y: number, w: number, h: number, q = 2) => {
  q = Math.min(q, w / 2, h / 2);
  return `M${n(x + q)} ${n(y)}h${n(w - 2 * q)}a${n(q)} ${n(q)} 0 0 1 ${n(q)} ${n(q)}v${n(h - 2 * q)}a${n(q)} ${n(q)} 0 0 1 ${n(-q)} ${n(q)}h${n(-(w - 2 * q))}a${n(q)} ${n(q)} 0 0 1 ${n(-q)} ${n(-q)}v${n(-(h - 2 * q))}a${n(q)} ${n(q)} 0 0 1 ${n(q)} ${n(-q)}Z`;
};
const polar = (cx: number, cy: number, rad: number, a: number) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
/** Regular polygon. */
export const ng = (k: number, R: number, rot = -90, cx = 12, cy = 12) =>
  'M' + Array.from({ length: k }, (_, i) => polar(cx, cy, R, ((rot + (360 / k) * i) * Math.PI) / 180).map(n).join(' ')).join('L') + 'Z';
/** Star with k points. */
export const st = (k: number, R: number, q: number, cx = 12, cy = 12, rot = -90) =>
  'M' + Array.from({ length: k * 2 }, (_, i) => polar(cx, cy, i % 2 ? q : R, ((rot + (180 / k) * i) * Math.PI) / 180).map(n).join(' ')).join('L') + 'Z';
/** Gear outline with k teeth. */
export const gear = (k: number, R: number, q: number, cx = 12, cy = 12) => {
  const s = 360 / k;
  const pts: string[] = [];
  for (let i = 0; i < k; i++) {
    const a = -90 + s * i;
    for (const [rad, off] of [[q, -0.33], [R, -0.2], [R, 0.2], [q, 0.33]] as const)
      pts.push(polar(cx, cy, rad, ((a + off * s) * Math.PI) / 180).map(n).join(' '));
  }
  return 'M' + pts.join('L') + 'Z';
};
/** Radial ticks: k strokes from radius q to R. */
export const rays = (k: number, q: number, R: number, cx = 12, cy = 12, rot = -90) =>
  Array.from({ length: k }, (_, i) => {
    const a = ((rot + (360 / k) * i) * Math.PI) / 180;
    return `M${polar(cx, cy, q, a).map(n).join(' ')}L${polar(cx, cy, R, a).map(n).join(' ')}`;
  }).join('');
/** Scalloped flower / seal outline. */
export const seal = (k: number, R: number, cx = 12, cy = 12) => {
  const pts = Array.from({ length: k }, (_, i) => polar(cx, cy, R, ((-90 + (360 / k) * i) * Math.PI) / 180));
  const chord = 2 * R * Math.sin(Math.PI / k);
  const q = n(chord * 0.56);
  return `M${pts[0].map(n).join(' ')}` + pts.map((_, i) => `A${q} ${q} 0 0 1 ${pts[(i + 1) % k].map(n).join(' ')}`).join('') + 'Z';
};
/** Heart centred at x,y with half-width w. */
export const heart = (x = 12, y = 12.4, k = 1) => {
  const p = (dx: number, dy: number) => `${n(x + dx * k)} ${n(y + dy * k)}`;
  return `M${p(0, 8)}C${p(-5, 4.6)} ${p(-9, 1.4)} ${p(-9, -3)}C${p(-9, -5.8)} ${p(-7, -7.8)} ${p(-4.5, -7.8)}C${p(-2.6, -7.8)} ${p(-1, -6.8)} ${p(0, -5.2)}C${p(1, -6.8)} ${p(2.6, -7.8)} ${p(4.5, -7.8)}C${p(7, -7.8)} ${p(9, -5.8)} ${p(9, -3)}C${p(9, 1.4)} ${p(5, 4.6)} ${p(0, 8)}Z`;
};
/** Moves path data. Only absolute commands carry a position, so relative ones pass through. */
export const shift = (d: string, dx: number, dy: number) => d.replace(/([A-Za-z])([^A-Za-z]*)/g, (all, k: string, rest: string) => {
  const step = ({ M: 2, L: 2, T: 2, C: 6, S: 4, Q: 4, H: 1, V: 1, A: 7 } as Record<string, number>)[k]; if (!step) return all;
  const v = (k === 'A' ? rest.match(/-?(?:\d*\.\d+|\d+\.?)/g) : rest.match(/-?(?:\d*\.\d+|\d+\.?)/g))!.map(Number);
  return k + v.map((x, i) => n(k === 'H' ? x + dx : k === 'V' ? x + dy : k === 'A' ? (i % 7 === 5 ? x + dx : i % 7 === 6 ? x + dy : x) : x + (i % 2 ? dy : dx))).join(' ');
});
/** Scales path data around 0,0 and moves it to x,y. Used to set small symbols inside frames. */
export const place = (d: string, x: number, y: number, s = 1) => d.replace(/([A-Za-z])([^A-Za-z]*)/g, (all, k: string, rest: string) => {
  const v = (rest.match(/-?(?:\d*\.\d+|\d+\.?)/g) ?? []).map(Number), up = k === k.toUpperCase(), K = k.toUpperCase(); if (K === 'Z') return k;
  return k + v.map((w, i) => n(K === 'H' ? w * s + (up ? x : 0) : K === 'V' ? w * s + (up ? y : 0) : K === 'A' ? (i % 7 < 2 ? w * s : i % 7 < 5 ? w : w * s + (up ? (i % 7 === 5 ? x : y) : 0)) : w * s + (up ? (i % 2 ? y : x) : 0))).join(' ');
});
