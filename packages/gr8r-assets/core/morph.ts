import { flatten, type Pt } from './path';
import type { Glyph } from './types';
const area = (p: Pt[]) => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0) / 2;
function resample(p: Pt[], n: number): Pt[] {
  const q = [...p, p[0]], len = [0];
  for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const out: Pt[] = []; let j = 1;
  for (let i = 0; i < n; i++) { const t = (len[len.length - 1] * i) / n; while (j < len.length - 1 && len[j] < t) j++; const k = (t - len[j - 1]) / (len[j] - len[j - 1] || 1); out.push([q[j - 1][0] + k * (q[j][0] - q[j - 1][0]), q[j - 1][1] + k * (q[j][1] - q[j - 1][1])]); }
  return out;
}
const outline = (g: Glyph) => flatten([g.shape.b, g.shape.s && !g.shape.x ? g.shape.s : ''].filter(Boolean).join('')).map((p) => p.pts).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
export const canMorph = (g: Glyph) => !!g.shape.b && !g.shape.k;
/** Point-matched silhouettes for two icons. Extra subpaths grow from, or shrink to, their own centre. */
export function morphPaths(a: Glyph, b: Glyph, n = 72): [string, string] {
  if (!canMorph(a) || !canMorph(b)) throw new Error('Morphing needs two icons with closed shapes.');
  const A = outline(a), B = outline(b), da: string[] = [], db: string[] = [];
  const mid = (p: Pt[]): Pt => [p.reduce((s, v) => s + v[0], 0) / p.length, p.reduce((s, v) => s + v[1], 0) / p.length];
  const str = (p: Pt[]) => 'M' + p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + 'Z';
  for (let i = 0; i < Math.max(A.length, B.length); i++) {
    let p = A[i] && resample(A[i], n), q = B[i] && resample(B[i], n);
    p ??= Array(n).fill(mid(q)); q ??= Array(n).fill(mid(p));
    if (area(p) * area(q) < 0) q = [...q].reverse();
    let best = 0, cost = 1e9;
    for (let s = 0; s < n; s++) { let c = 0; for (let k = 0; k < n && c < cost; k += 2) { const u = q[(k + s) % n]; c += (p[k][0] - u[0]) ** 2 + (p[k][1] - u[1]) ** 2; } if (c < cost) { cost = c; best = s; } }
    q = q.map((_, k) => q[(k + best) % n]);
    da.push(str(p)); db.push(str(q));
  }
  return [da.join(''), db.join('')];
}
export function morphSvg(a: Glyph, b: Glyph, o: { color: string; duration: number; size: number; style: 'line' | 'fill' }): string {
  const [p, q] = morphPaths(a, b), paint = o.style === 'fill' ? `fill="${o.color}" fill-rule="evenodd"` : `fill="none" stroke="${o.color}" stroke-width="1.5" stroke-linejoin="round"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.size}" height="${o.size}" viewBox="0 0 24 24" role="img" aria-label="${a.name} to ${b.name}"><path id="Morph-Shape" ${paint} d="${p}"><animate attributeName="d" dur="${o.duration * 2}ms" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.15;0.5;0.65;1" keySplines=".77 0 .175 1;.77 0 .175 1;.77 0 .175 1;.77 0 .175 1" values="${p};${p};${q};${q};${p}"/></path></svg>`;
}
