import { inflateSync } from 'node:zlib';
import * as gifenc from 'gifenc';
import { contrast, luma, mixHex } from './schema';
import atlas from './digits.json';
import letters from './letters.json';
/** Draws the clock as a GIF without a browser: digits come from a small alpha atlas made from Geist. */
/* Node loads the CommonJS build and the bundler the ES one. */ const { GIFEncoder } = ((gifenc as unknown as { default?: typeof gifenc }).default?.GIFEncoder ? (gifenc as unknown as { default: typeof gifenc }).default : gifenc);
const W = 960, H = 220, N = 16; type Glyph = { w: number; h: number; d: string }; const G = atlas as unknown as Record<string, Glyph>, cache = new Map<string, Uint8Array>();
const alpha = (k: string) => { let a = cache.get(k); if (!a) { a = new Uint8Array(inflateSync(Buffer.from(G[k].d, 'base64'))); cache.set(k, a); } return a; };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const stamp = (f: Uint8Array, k: string, cx: number, y: number, dim = 1) => { const g = G[k], a = alpha(k), x0 = Math.round(cx - g.w / 2); for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const v = Math.round((a[j * g.w + i] / 255) * dim * (N - 1)); if (v) f[(y + j) * W + x0 + i] = v; } };
/** The first design. Emails that are already out ask for it, so it stays as it was. */
function plainGif(to: number, now: number, fg: string, bg: string, frames = 60): Uint8Array {
  const pal = [...Array.from({ length: N }, (_, i) => rgb(mixHex(bg, fg, i / (N - 1)))), rgb(bg)], gif = GIFEncoder(), cols = [132, 364, 596, 828]; let last: Uint8Array | null = null; const secs = Math.max(0, Math.floor((to - now) / 1000)), n = Math.max(1, Math.min(frames, secs + 1));
  for (let f = 0; f < n; f++) {
    const s = secs - f, v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60], px = new Uint8Array(W * H);
    v.forEach((x, i) => { const t = String(Math.min(999, x)).padStart(2, '0'); [...t].forEach((c, k) => stamp(px, c, cols[i] + (k - (t.length - 1) / 2) * G['0'].w, 44)); stamp(px, ['days', 'hours', 'minutes', 'seconds'][i], cols[i], 158, .72); if (i < 3) stamp(px, ':', cols[i] + 116, 44, .45); });
    const out = last ? px.map((p, i) => (p === last![i] ? N : p)) : px; (gif.writeFrame as (i: Uint8Array, w: number, h: number, o: object) => void)(out, W, H, { ...(last ? {} : { palette: pal, repeat: -1 }), delay: 1000, transparent: !!last, transparentIndex: N, dispose: 1 }); last = px;
  }
  gif.finish(); return gif.bytes();
}

export interface Clock { look?: string; fg: string; bg: string; box?: string; end?: string; say?: string }
/* The other designs draw with three ramps: ground to digits, box to digits, ground to box. */
const HOLE = 40, SMALL = 110, L = letters as Record<string, { w: number; d: string }>, ink = new Map<string, Uint8Array>(), glyph = (c: string) => { let a = ink.get(c); if (!a) { a = new Uint8Array(inflateSync(Buffer.from(L[c].d, 'base64'))); ink.set(c, a); } return a; };
/** Digits can be light on a dark box. The words below stand on the ground, so they need a color that can be read there. */
export const wordColor = (fg: string, bg: string) => (contrast(fg, bg) >= 3 ? fg : luma(bg) > .3 ? '#191919' : '#ffffff');
const ramps = (c: Clock) => { const box = c.box ?? mixHex(c.bg, c.fg, .1), r = (a: string, b: string, n: number) => Array.from({ length: n }, (_, i) => rgb(mixHex(a, b, i / (n - 1)))); return [...r(c.bg, c.look === 'boxes' || c.look === 'flip' ? wordColor(c.fg, c.bg) : c.fg, 16), ...r(box, c.fg, 16), ...r(c.bg, box, 8), rgb(c.bg)]; };
const put = (f: Uint8Array, h: number, w: number, gh: number, a: Uint8Array, cx: number, y: number, base: number, k = 1, dim = 1) => { const W2 = Math.round(w * k), H2 = Math.round(gh * k), x0 = Math.round(cx - W2 / 2); for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { const X = x0 + i, Y = Math.round(y) + j; if (X < 0 || Y < 0 || X >= W || Y >= h) continue; const u = (i + .5) / k - .5, v = (j + .5) / k - .5, i0 = Math.max(0, Math.floor(u)), j0 = Math.max(0, Math.floor(v)), i1 = Math.min(w - 1, i0 + 1), j1 = Math.min(gh - 1, j0 + 1), p = Math.max(0, u - i0), q = Math.max(0, v - j0), z = (a[j0 * w + i0] * (1 - p) + a[j0 * w + i1] * p) * (1 - q) + (a[j1 * w + i0] * (1 - p) + a[j1 * w + i1] * p) * q, n = Math.round((z / 255) * dim * 15); if (n) f[Y * W + X] = base + n; } };
const round = (f: Uint8Array, x: number, y: number, w: number, h: number, r: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = Math.max(r - i - .5, i + .5 - (w - r), 0), dy = Math.max(r - j - .5, j + .5 - (h - r), 0), a = Math.max(0, Math.min(1, r + .5 - Math.hypot(dx, dy))); if (a >= 1) f[(y + j) * W + x + i] = 16; else if (a > 0) f[(y + j) * W + x + i] = 32 + Math.round(a * 7); } };
/** The characters that can be drawn. Others are left out, and the editor says so. */
export const canSay = (s: string) => [...s].filter((c) => c === ' ' || L[c]).join('');
/** What stands there when the time is up: one or two lines, as large as fits. */
function endFrame(c: Clock, h: number): Uint8Array {
  const f = new Uint8Array(W * h), say = canSay(c.say ?? '').trim().slice(0, 60) || 'This offer has ended', wide = (s: string) => [...s].reduce((n, x) => n + (x === ' ' ? 15 : L[x].w), 0), w = say.split(/\s+/); let lines = [say]; if (h > SMALL && wide(say) > 700 && w.length > 1) { let best = 1, d = Infinity; for (let i = 1; i < w.length; i++) { const x = Math.abs(wide(w.slice(0, i).join(' ')) - wide(w.slice(i).join(' '))); if (x < d) { d = x; best = i; } } lines = [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }
  const k = Math.min(1.15, (W - 60) / Math.max(...lines.map(wide)), (h - 20) / (72 * lines.length)), step = 72 * k; lines.forEach((l, n) => { let x = (W - wide(l) * k) / 2; for (const ch of l) { const gw = ch === ' ' ? 15 : L[ch].w; if (ch !== ' ') put(f, h, gw, 72, glyph(ch), x + (gw * k) / 2, (h - step * lines.length) / 2 + n * step, 0, k); x += gw * k; } }); return f;
}
const sets = new WeakMap<Clock, Map<string, Uint8Array>>();
function face(c: Clock, h: number, secs: number): Uint8Array {
  const v = [Math.floor(secs / 86400), Math.floor(secs / 3600) % 24, Math.floor(secs / 60) % 60, secs % 60], D = G['0'].w, word = (i: number, x: number, y: number) => { const k = ['days', 'hours', 'minutes', 'seconds'][i]; put(f, h, G[k].w, G[k].h, alpha(k), x, y, 0, 1, .72); };
  /* Boxes and words are the same in every picture, so they are drawn once. */ const boxed = c.look === 'boxes' || c.look === 'flip', id = String(v[0]).length > 2 ? 'wide' : 'two', seen = sets.get(c) ?? new Map<string, Uint8Array>(); sets.set(c, seen); const first = !seen.has(id); let f = first ? new Uint8Array(W * h) : seen.get(id)!.slice();
  const digits = (base: boolean) => v.forEach((n, i) => { const t = [...String(Math.min(999, n)).padStart(2, '0')], cx = [120, 360, 600, 840][i];
    if (c.look === 'boxes') { if (base) { round(f, cx - 104, 6, 208, 146, 18); word(i, cx, 168); return; } const k = t.length > 2 ? .86 : 1; t.forEach((d, j) => put(f, h, D, 100, alpha(d), cx + (j - (t.length - 1) / 2) * D * k, 30 + 50 * (1 - k), 16, k)); }
    else if (c.look === 'flip') { const bw = t.length > 2 ? 68 : 98, gap = t.length > 2 ? 4 : 6, all = t.length * bw + (t.length - 1) * gap; t.forEach((d, j) => { const x = Math.round(cx - all / 2 + j * (bw + gap)); if (base) { round(f, x, 6, bw, 146, 12); return; } put(f, h, D, 100, alpha(d), x + bw / 2, 30, 16, t.length > 2 ? .9 : 1); for (let q = 0; q < bw; q++) for (const y of [78, 79]) f[y * W + x + q] = 0; }); if (base) word(i, cx, 168); }
    else if (!base) { const at = [180, 380, 580, 780][i]; t.forEach((d, j) => put(f, h, D, 100, alpha(d), at + (j - (t.length - 1) / 2) * D * .8, 14, 0, .8)); if (i < 3) put(f, h, G[':'].w, 100, alpha(':'), at + 100, 12, 0, .8, .45); } });
  if (first && boxed) { digits(true); seen.set(id, f); f = f.slice(); } digits(false); return f;
}
/** One minute of a countdown, or what comes after it. */
export function countdownGif(to: number, now: number, fg: string, bg: string, frames = 60, more: Omit<Clock, 'fg' | 'bg'> = {}): Uint8Array {
  const c: Clock = { ...more, fg, bg }, styled = ['boxes', 'flip', 'line'].includes(c.look ?? ''), secs = Math.max(0, Math.floor((to - now) / 1000)), last0 = c.end === 'text' || c.end === 'hide'; if (!styled && !last0) return plainGif(to, now, fg, bg, frames);
  const gif = GIFEncoder(), h = c.look === 'line' ? SMALL : H, write = gif.writeFrame as (i: Uint8Array, w: number, h: number, o: object) => void, pal = ramps(c), after = () => (c.end === 'text' ? endFrame(c, h) : new Uint8Array(W * h).fill(HOLE));
  /* Nothing is left of it but a line of two clear pixels, because a mail app keeps the width. */ if (!secs && c.end === 'hide') { write(new Uint8Array(W * 2).fill(HOLE), W, 2, { palette: pal, repeat: -1, transparent: true, transparentIndex: HOLE }); gif.finish(); return gif.bytes(); }
  const n = Math.max(1, Math.min(frames, secs + 1)); let last: Uint8Array | null = null;
  for (let i = 0; i < n; i++) { const s = secs - i, px = s <= 0 && last0 ? (c.end === 'text' ? after() : face(c, h, 0)) : styled ? face(c, h, s) : plainFace(s), out = last ? px.map((p, k) => (p === last![k] ? HOLE : p)) : px; write(out, W, h, { ...(last ? {} : { palette: pal, repeat: -1 }), delay: 1000, transparent: !!last, transparentIndex: HOLE, dispose: 1 }); last = px; }
  gif.finish(); return gif.bytes();
}
/** The first design again, for a clock that says something at the end. */
function plainFace(secs: number): Uint8Array { const px = new Uint8Array(W * H), cols = [132, 364, 596, 828]; [Math.floor(secs / 86400), Math.floor(secs / 3600) % 24, Math.floor(secs / 60) % 60, secs % 60].forEach((x, i) => { const t = String(Math.min(999, x)).padStart(2, '0'), w = ['days', 'hours', 'minutes', 'seconds'][i]; [...t].forEach((c, k) => stamp(px, c, cols[i] + (k - (t.length - 1) / 2) * G['0'].w, 44)); stamp(px, w, cols[i], 158, .72); if (i < 3) stamp(px, ':', cols[i] + 116, 44, .45); }); return px; }
