import { zlibSync } from 'fflate';
import { SHADERS, TEXTURES } from './schema';
/** Draws noise, textures and shaders from numbers alone. The browser and the server run this same code and get the same picture. */
const rnd = (seed: number) => { let a = (seed + 1) * 0x9e3779b1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Smooth noise that repeats after `n` cells, so a tile has no seams. */
const field = (seed: number, n: number) => { const r = rnd(seed), g = Array.from({ length: n * n }, r), at = (x: number, y: number) => g[(((y % n) + n) % n) * n + (((x % n) + n) % n)], s = (v: number) => v * v * (3 - 2 * v); return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j), a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }; };
const KINDS = ['noise', 'grain', ...TEXTURES, ...SHADERS] as const;
export interface Spec { kind: (typeof KINDS)[number]; op: number; size: number; colors: string[]; mono: boolean; seed: number; angle: number }
/** Reads an address. Anything that is not a plain number or color is refused. */
export function readSpec(q: URLSearchParams): Spec | null {
  const n = (k: string, d: number, min: number, max: number) => { const v = q.get(k); if (v === null) return d; return /^\d{1,4}$/.test(v) ? Math.min(max, Math.max(min, +v)) : NaN; }, kind = q.get('k') as Spec['kind'], colors = (q.get('c') ?? '000000').split('-'); const s = { kind, op: n('o', 100, 0, 100) / 100, size: n('z', 1, 1, 400), colors, mono: q.get('m') !== '0', seed: n('s', 1, 0, 999), angle: n('a', 0, 0, 360) };
  return KINDS.includes(kind) && colors.length <= 4 && colors.every((c) => /^[\da-f]{6}$/i.test(c)) && ![s.op, s.size, s.seed, s.angle].some(Number.isNaN) ? s : null;
}
export interface Pixels { w: number; h: number; data: Uint8Array }
export function draw(s: Spec): Pixels {
  const make = (w: number, h: number, f: (x: number, y: number) => [number, number, number, number]): Pixels => { const data = new Uint8Array(w * h * 4); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = f(x, y); for (let k = 0; k < 4; k++) data[i + k] = Math.max(0, Math.min(255, Math.round(c[k]))); } return { w, h, data }; };
  const [r, g, b] = rgb(s.colors[0]), A = s.op * 255, z = Math.min(8, s.size);
  switch (s.kind) {
    case 'noise': case 'grain': { const n = 96, W = n * Math.min(6, z), q = rnd(s.seed), cell = Array.from({ length: n * n }, () => [q(), q(), q(), q()]), grain = s.kind === 'grain'; return make(W, W, (x, y) => { const c = cell[Math.floor((y * n) / W) * n + Math.floor((x * n) / W)]; if (grain) { const v = (c[0] + c[1] + c[2] + c[3]) / 2 - 1, up = v > 0 ? 255 : 0; return s.mono ? [up, up, up, Math.abs(v) * A] : [c[0] * 255, c[1] * 255, c[2] * 255, Math.abs(v) * A]; } return s.mono ? [r, g, b, c[3] * A] : [c[0] * 255, c[1] * 255, c[2] * 255, c[3] * A]; }); }
    case 'paper': { const W = 192, a = field(3, 192), c = field(9, 96), e = field(5, Math.max(6, 48 - z * 5)), n = Math.max(6, 48 - z * 5); return make(W, W, (x, y) => [r, g, b, A * Math.pow(a(x, y) * .34 + c(x / 2, y / 2) * .33 + e((x * n) / W, (y * n) / W) * .33, 2.4) * 1.5]); }
    case 'linen': { const W = 128, a = field(4, 64); return make(W, W, (x, y) => [r, g, b, A * (((x % (z + 1) === 0 ? .5 : 0) + (y % (z + 1) === 0 ? .5 : 0)) * (.35 + a(x / 2, y / 2) * .65))]); }
    case 'weave': { const p = 4 * z; return make(p, p, (x, y) => { const u = x < p / 2 === y < p / 2, d = u ? (x % (p / 2)) / (p / 2) : (y % (p / 2)) / (p / 2); return [r, g, b, A * (.15 + .85 * Math.abs(d - .5) * 2)]; }); }
    case 'dots': { const p = 4 + 4 * z, R = p * .16 + .4; return make(p, p, (x, y) => [r, g, b, A * Math.max(0, Math.min(1, R + .5 - Math.hypot(x + .5 - p / 2, y + .5 - p / 2)))]); }
    case 'lines': { const p = 4 * z; return make(p, p, (x, y) => { const d = (x + y) % p, w = Math.max(1, z * .6); return [r, g, b, A * Math.max(0, Math.min(1, w + .5 - Math.min(d, p - d)))]; }); }
    case 'grid': { const p = 8 * z; return make(p, p, (x, y) => [r, g, b, x === 0 || y === 0 ? A : 0]); }
  }
  const cols = s.colors.map(rgb), W = 320, H = 200, k = s.size / 100, q = rnd(s.seed), c = Math.cos((s.angle * Math.PI) / 180), si = Math.sin((s.angle * Math.PI) / 180), f = field(s.seed, 16), mix = (v: number): number[] => { const u = Math.max(0, Math.min(.9999, v)) * (cols.length - 1), i = Math.floor(u), t = u - i, e = t * t * (3 - 2 * t); return cols[i].map((m, n) => m + ((cols[i + 1] ?? cols[i])[n] - m) * e); }, out = (m: number[]): [number, number, number, number] => [m[0], m[1], m[2], A];
  const pts = cols.concat(cols.length < 4 ? cols : []).map((m) => ({ m, x: q(), y: q(), w: .6 + q() * .8 })), warp = (x: number, y: number) => f(x * 3 * k + f(y * 2 * k + 5, x * 2 * k) * 2, y * 3 * k + f(x * 2 * k, y * 2 * k + 9) * 2);
  return make(W, H, (px, py) => { const X = px / W, Y = py / H, u = (X - .5) * c + (Y - .5) * si + .5, v = -(X - .5) * si + (Y - .5) * c + .5;
    if (s.kind === 'mesh') { let n = 0; const m = [0, 0, 0]; for (const p of pts) { const d = Math.hypot((u - p.x) * 1.4, v - p.y) * k, w = p.w / (d ** 3 + .012); n += w; for (let i = 0; i < 3; i++) m[i] += p.m[i] * w; } return out(m.map((a) => a / n)); }
    if (s.kind === 'waves') return out(mix(.5 + .5 * Math.sin((v * 5 * k + Math.sin(u * 6 * k + s.seed) * .35 + f(u * 3, v * 3) * .5) * Math.PI)));
    if (s.kind === 'marble') return out(mix(.5 + .5 * Math.sin((u * 3 * k + warp(u, v) * 4) * Math.PI)));
    const band = f(u * 6 * k, 1.5) * .7 + f(u * 14 * k, 7.5) * .3; return out(mix(Math.max(0, Math.min(1, 1.25 - Math.abs(v - .35 - band * .3) * 2.2)) * .85 + warp(u, v) * .15)); });
}
let table: Uint32Array | null = null;
const crc = (b: Uint8Array) => { table ??= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }); let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function png({ w, h, data }: Pixels): Uint8Array {
  const raw = new Uint8Array(h * (w * 4 + 1)); for (let y = 0; y < h; y++) { const o = y * (w * 4 + 1); raw[o] = 1; for (let x = 0; x < w * 4; x++) raw[o + 1 + x] = data[y * w * 4 + x] - (x > 3 ? data[y * w * 4 + x - 4] : 0); }
  const part = (name: string, body: Uint8Array) => { const b = new Uint8Array(12 + body.length), v = new DataView(b.buffer); v.setUint32(0, body.length); for (let i = 0; i < 4; i++) b[4 + i] = name.charCodeAt(i); b.set(body, 8); v.setUint32(8 + body.length, crc(b.subarray(4, 8 + body.length))); return b; }, head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, w); v.setUint32(4, h); head.set([8, 6, 0, 0, 0], 8);
  const l = [Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlibSync(raw, { level: 9 })), part('IEND', new Uint8Array())], out = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of l) { out.set(x, at); at += x.length; } return out;
}
export const fxPng = (q: string): Uint8Array | null => { const s = readSpec(new URLSearchParams(q)); return s && png(draw(s)); };
