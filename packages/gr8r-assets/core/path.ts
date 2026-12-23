/** Small SVG path toolkit: parse, normalise to cubics, flatten. No dependencies, runs anywhere. */
export type Pt = [number, number];
export interface Sub { start: Pt; curves: [Pt, Pt, Pt][]; closed: boolean }
const ARGS: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

function tokens(d: string): [string, number[]][] {
  const out: [string, number[]][] = [];
  const re = /([a-zA-Z])([^a-zA-Z]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const cmd = m[1], low = cmd.toLowerCase(), need = ARGS[low];
    if (need === undefined) throw new Error(`Bad path command ${cmd}`);
    const s = m[2];
    const nums: number[] = [];
    let i = 0;
    while (i < s.length) {
      if (/[\s,]/.test(s[i])) { i++; continue; }
      // Arc flags may be written without separators.
      if (low === 'a' && (nums.length % 7 === 3 || nums.length % 7 === 4)) { nums.push(+s[i]); i++; continue; }
      const n = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(s.slice(i));
      if (!n) throw new Error(`Bad number in path: ${s.slice(i, i + 12)}`);
      nums.push(+n[0]); i += n[0].length;
    }
    if (!need) { out.push([cmd, []]); continue; }
    if (!nums.length || nums.length % need) throw new Error(`Bad arity for ${cmd}`);
    for (let k = 0; k < nums.length; k += need) out.push([k && low === 'm' ? (cmd === 'm' ? 'l' : 'L') : cmd, nums.slice(k, k + need)]);
  }
  return out;
}
function arc(x1: number, y1: number, rx: number, ry: number, phi: number, fa: number, fs: number, x2: number, y2: number): [Pt, Pt, Pt][] {
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[[x1, y1], [x2, y2], [x2, y2]]];
  rx = Math.abs(rx); ry = Math.abs(ry); phi = (phi * Math.PI) / 180;
  const cp = Math.cos(phi), sp = Math.sin(phi), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = cp * dx + sp * dy, yp = -sp * dx + cp * dy;
  const l = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const q = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const k = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, q / (rx * rx * yp * yp + ry * ry * xp * xp)));
  const cxp = (k * rx * yp) / ry, cyp = (-k * ry * xp) / rx;
  const cx = cp * cxp - sp * cyp + (x1 + x2) / 2, cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
  const t1 = Math.atan2((yp - cyp) / ry, (xp - cxp) / rx);
  let dt = Math.atan2((-yp - cyp) / ry, (-xp - cxp) / rx) - t1;
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  if (fs && dt < 0) dt += 2 * Math.PI;
  const n = Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-6) || 1, h = dt / n, al = (4 / 3) * Math.tan(h / 4);
  const at = (t: number): Pt => [cx + rx * Math.cos(t) * cp - ry * Math.sin(t) * sp, cy + rx * Math.cos(t) * sp + ry * Math.sin(t) * cp];
  const dv = (t: number): Pt => [-rx * Math.sin(t) * cp - ry * Math.cos(t) * sp, -rx * Math.sin(t) * sp + ry * Math.cos(t) * cp];
  const out: [Pt, Pt, Pt][] = [];
  for (let i = 0; i < n; i++) {
    const a = t1 + i * h, b = a + h, p = at(a), e = at(b), da = dv(a), db = dv(b);
    out.push([[p[0] + al * da[0], p[1] + al * da[1]], [e[0] - al * db[0], e[1] - al * db[1]], e]);
  }
  return out;
}
/** Convert any path data into absolute cubic subpaths. */
export function toCubics(d: string): Sub[] {
  const subs: Sub[] = [];
  let x = 0, y = 0, sub: Sub | null = null, pc: Pt | null = null, pq: Pt | null = null;
  const open = () => { if (!sub) { sub = { start: [x, y], curves: [], closed: false }; subs.push(sub); } return sub; };
  for (const [cmd, a] of tokens(d)) {
    const rel = cmd === cmd.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    let nc: Pt | null = null, nq: Pt | null = null;
    const line = (nx: number, ny: number) => { open().curves.push([[x, y], [nx, ny], [nx, ny]]); x = nx; y = ny; };
    switch (cmd.toLowerCase()) {
      case 'm': x = ox + a[0]; y = oy + a[1]; sub = null; open(); break;
      case 'l': line(ox + a[0], oy + a[1]); break;
      case 'h': line(ox + a[0], y); break;
      case 'v': line(x, oy + a[0]); break;
      case 'c': case 's': {
        const s = cmd.toLowerCase() === 's';
        const c1: Pt = s ? (pc ? [2 * x - pc[0], 2 * y - pc[1]] : [x, y]) : [ox + a[0], oy + a[1]];
        const k = s ? 0 : 2, c2: Pt = [ox + a[k], oy + a[k + 1]], e: Pt = [ox + a[k + 2], oy + a[k + 3]];
        open().curves.push([c1, c2, e]); [x, y] = e; nc = c2; break;
      }
      case 'q': case 't': {
        const t = cmd.toLowerCase() === 't';
        const q: Pt = t ? (pq ? [2 * x - pq[0], 2 * y - pq[1]] : [x, y]) : [ox + a[0], oy + a[1]];
        const k = t ? 0 : 2, e: Pt = [ox + a[k], oy + a[k + 1]];
        open().curves.push([[x + (2 / 3) * (q[0] - x), y + (2 / 3) * (q[1] - y)], [e[0] + (2 / 3) * (q[0] - e[0]), e[1] + (2 / 3) * (q[1] - e[1])], e]);
        [x, y] = e; nq = q; break;
      }
      case 'a': { const ex = ox + a[5], ey = oy + a[6]; open().curves.push(...arc(x, y, a[0], a[1], a[2], a[3], a[4], ex, ey)); x = ex; y = ey; break; }
      case 'z': if (sub) { const s: Sub = sub; if (Math.hypot(x - s.start[0], y - s.start[1]) > 1e-3) s.curves.push([[x, y], s.start, s.start]); s.closed = true; [x, y] = s.start; sub = null; } break;
    }
    pc = nc; pq = nq;
  }
  return subs.filter((s) => s.curves.length);
}
export interface Poly { pts: Pt[]; closed: boolean }
export function flatten(d: string, step = 8): Poly[] {
  return toCubics(d).map((s) => {
    const pts: Pt[] = [s.start]; let p = s.start;
    for (const [a, b, e] of s.curves) {
      const straight = a[0] === p[0] && a[1] === p[1] && b[0] === e[0] && b[1] === e[1];
      const n = straight ? 1 : step;
      for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * u * p[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t * t * t * e[0], u * u * u * p[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * e[1]]); }
      p = e;
    }
    return { pts, closed: s.closed };
  });
}
/** Even-odd point-in-shape test. */
export function inside(polys: Poly[], x: number, y: number) {
  let hit = false;
  for (const { pts } of polys) for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
export function distance(polys: Poly[], x: number, y: number) {
  let best = 1e9;
  for (const { pts } of polys) for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * vx, y - ay - t * vy));
  }
  return best;
}
export const splitSubs = (d: string) => { const abs = d.split(/(?=M)/).filter(Boolean); return abs; };
/** Strip redundant zeros so authored data ships compact. */
export const tidy = (d: string) => d.replace(/(\.\d*?)0+(?=\D|$)/g, '$1').replace(/\.(?=\D|$)/g, '').replace(/(^|[^\d.])0+(?=\.\d)/g, '$1');

const P2 = (v: number) => String(Math.round(v * 100) / 100);
const emit = (start: Pt, cs: [Pt, Pt, Pt][]) => {
  let p = start, d = `M${P2(p[0])} ${P2(p[1])}`;
  for (const [a, b, e] of cs) { const line = a[0] === p[0] && a[1] === p[1] && b[0] === e[0] && b[1] === e[1]; d += line ? `L${P2(e[0])} ${P2(e[1])}` : `C${[a, b, e].flat().map(P2).join(' ')}`; p = e; }
  return d;
};
/** Cut a path's outline into two halves of roughly equal length, as real geometry. */
export function halves(d: string): [string, string] {
  let a = '', b = '';
  for (const s of toCubics(d)) {
    const cs = s.curves, mid = (u: Pt, v: Pt): Pt => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    let list = cs;
    if (cs.length === 1) { const p = s.start, [q, r, e] = cs[0]; const straight = q[0] === p[0] && q[1] === p[1] && r[0] === e[0] && r[1] === e[1]; const pq = mid(p, q), qr = mid(q, r), re = mid(r, e), x = mid(pq, qr), y = mid(qr, re), m = straight ? mid(p, e) : mid(x, y); list = straight ? [[p, m, m], [m, e, e]] : [[pq, x, m], [y, re, e]]; }
    const len = list.map((c, i) => { const p = i ? list[i - 1][2] : s.start; return Math.hypot(c[2][0] - p[0], c[2][1] - p[1]); });
    const total = len.reduce((x, y) => x + y, 0); let cut = 1, run = len[0];
    while (cut < list.length - 1 && run + len[cut] / 2 < total / 2) run += len[cut++];
    a += emit(s.start, list.slice(0, cut)); b += emit(list[cut - 1][2], list.slice(cut));
  }
  return [a, b];
}
