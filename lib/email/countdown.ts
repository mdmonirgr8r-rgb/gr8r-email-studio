import { inflateSync } from 'node:zlib';
import * as gifenc from 'gifenc';
import { mixHex } from './schema';
import atlas from './digits.json';
/** Draws the clock as a GIF without a browser: digits come from a small alpha atlas made from Geist. */
/* Node loads the CommonJS build and the bundler the ES one. */ const { GIFEncoder } = ((gifenc as unknown as { default?: typeof gifenc }).default?.GIFEncoder ? (gifenc as unknown as { default: typeof gifenc }).default : gifenc);
const W = 960, H = 220, N = 16; type Glyph = { w: number; h: number; d: string }; const G = atlas as unknown as Record<string, Glyph>, cache = new Map<string, Uint8Array>();
const alpha = (k: string) => { let a = cache.get(k); if (!a) { a = new Uint8Array(inflateSync(Buffer.from(G[k].d, 'base64'))); cache.set(k, a); } return a; };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const stamp = (f: Uint8Array, k: string, cx: number, y: number, dim = 1) => { const g = G[k], a = alpha(k), x0 = Math.round(cx - g.w / 2); for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const v = Math.round((a[j * g.w + i] / 255) * dim * (N - 1)); if (v) f[(y + j) * W + x0 + i] = v; } };
export function countdownGif(to: number, now: number, fg: string, bg: string, frames = 60): Uint8Array {
  const pal = [...Array.from({ length: N }, (_, i) => rgb(mixHex(bg, fg, i / (N - 1)))), rgb(bg)], gif = GIFEncoder(), cols = [132, 364, 596, 828]; let last: Uint8Array | null = null; const secs = Math.max(0, Math.floor((to - now) / 1000)), n = Math.max(1, Math.min(frames, secs + 1));
  for (let f = 0; f < n; f++) {
    const s = secs - f, v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60], px = new Uint8Array(W * H);
    v.forEach((x, i) => { const t = String(Math.min(999, x)).padStart(2, '0'); [...t].forEach((c, k) => stamp(px, c, cols[i] + (k - (t.length - 1) / 2) * G['0'].w, 44)); stamp(px, ['days', 'hours', 'minutes', 'seconds'][i], cols[i], 158, .72); if (i < 3) stamp(px, ':', cols[i] + 116, 44, .45); });
    const out = last ? px.map((p, i) => (p === last![i] ? N : p)) : px; (gif.writeFrame as (i: Uint8Array, w: number, h: number, o: object) => void)(out, W, H, { ...(last ? {} : { palette: pal, repeat: -1 }), delay: 1000, transparent: !!last, transparentIndex: N, dispose: 1 }); last = px;
  }
  gif.finish(); return gif.bytes();
}
