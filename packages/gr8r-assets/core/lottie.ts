import type { Glyph } from './types';
import { splitSubs, toCubics } from './path';
import { HEX } from './color';
import { originOf, resolveTracks, valueAt, type Motion, type Part, type Prop } from './motion';
import { layerName, type StyleId } from './render';
const FR = 60;
const rgba = (h: string) => [1, 3, 5].map((i) => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).concat(1);
export const LOTTIE_STYLES: StyleId[] = ['line', 'outline', 'outline-duo', 'fill', 'fill-duo', 'duotone', 'color'];
/** Whether a Lottie file can be authored faithfully. Masks, blurs and rasters are out of scope, so they are refused, not faked. */
export function lottieSupport(g: Pick<Glyph, 'shape'>, style: StyleId): string | null {
  if (!LOTTIE_STYLES.includes(style)) return `Lottie export covers ${LOTTIE_STYLES.length} vector styles. ${style} relies on blur, dots or pixels that Lottie players render differently.`;
  if (g.shape.k) return 'Badge icons use a cut-out mask, which this Lottie writer does not produce. Pick the base icon instead.';
  return null;
}
const sh = (d: string) => toCubics(d).map((s, i) => {
  const v = [s.start], ins: number[][] = [[0, 0]], out: number[][] = []; let p = s.start;
  for (const [a, b, e] of s.curves) { out.push([a[0] - p[0], a[1] - p[1]]); ins.push([b[0] - e[0], b[1] - e[1]]); v.push(e); p = e; }
  out.push([0, 0]);
  if (s.closed && v.length > 1) { v.pop(); ins[0] = ins.pop()!; out.pop(); }
  const r = (q: number[]) => q.map((n) => +n.toFixed(3));
  return { ty: 'sh', ind: i, ks: { a: 0, k: { i: ins.map(r), o: out.map(r), v: v.map(r), c: s.closed } } };
});
/** Lottie has no alternate playback, so the return pass is sampled into linear keyframes. */
const bakeAlternate = (mo: Motion): Motion => mo.direction !== 'alternate' ? mo : { ...mo, direction: 'normal', duration: mo.duration * 2, easing: 'linear', tracks: mo.tracks.map((t) => ({ ...t, keys: Array.from({ length: 41 }, (_, i): [number, number] => { const p = i / 20; return [i / 40, valueAt(t.keys, p <= 1 ? p : 2 - p, mo.easing)]; }) })) };
export function toLottie(g: Glyph, motion: Motion, o: { style: StyleId; color: string; color2: string; stroke: number; size?: number }) {
  const mo = bakeAlternate(motion), why = lottieSupport(g, o.style); if (why) throw new Error(why);
  const c1 = HEX.test(o.color) ? o.color : '#171717', c2 = HEX.test(o.color2) ? o.color2 : c1, q = g.shape;
  const has = new Set<string>([...(['b', 's', 'd', 'o', 'f', 'g'] as const).flatMap((k) => (q[k] ? splitSubs(q[k]!).map((_, i) => `${k}${i}`) : [])), ...(q.b || q.o ? ['body' as Part] : []), ...(q.s ? ['secondary' as Part] : []), ...(q.d || q.f || q.g || (q.b && q.o) ? ['detail' as Part] : [])]);
  const tracks = resolveTracks(mo, has), end = Math.max(1, Math.round((mo.duration / 1000) * FR)), start = Math.round((mo.delay / 1000) * FR);
  const bz = /cubic-bezier\(([^)]+)\)/.exec(mo.easing)?.[1].split(',').map(Number) ?? [0, 0, 1, 1];
  const prop = (part: string, names: Prop[], map: (g: (p: Prop, d: number) => number) => number | number[]) => {
    const own = tracks.filter((t) => (t.part === part || t.part === 'all') && names.includes(t.prop));
    const at = (time: number) => map((p, d) => { const ks = own.filter((t) => t.prop === p); return ks.length ? ks.reduce((a, t) => (p.startsWith('scale') || p === 'opacity' ? a * valueAt(t.keys, time, 'linear') : a + valueAt(t.keys, time, 'linear')), p.startsWith('scale') || p === 'opacity' ? 1 : 0) : d; });
    if (!own.length) return { a: 0, k: at(0) };
    const rev = mo.direction === 'reverse';
    const times = [...new Set(own.flatMap((t) => t.keys.map((k) => k[0])))].sort((a, b) => a - b);
    const arr = (v: number | number[]) => (Array.isArray(v) ? v : [v]);
    const n = arr(at(0)).length, dim = (v: number) => Array(n).fill(v);
    const seq = rev ? times.map((t) => 1 - t).reverse() : times;
    const ks = seq.map((t, i) => ({ t: start + Math.round(t * end), s: arr(at(rev ? 1 - t : t)), ...(i < seq.length - 1 ? { o: { x: dim(bz[0]), y: dim(bz[1]) }, i: { x: dim(bz[2]), y: dim(bz[3]) } } : {}) }));
    return { a: 1, k: ks };
  };
  const ks = (part: string, og = originOf(tracks, part, mo)) => ({
    o: prop(part, ['opacity'], (v) => v('opacity', 1) * 100), r: prop(part, ['rotate'], (v) => v('rotate', 0)),
    p: prop(part, ['x', 'y'], (v) => [og[0] + v('x', 0), og[1] + v('y', 0), 0]), a: { a: 0, k: [...og, 0] },
    s: prop(part, ['scale', 'scaleX', 'scaleY'], (v) => [v('scale', 1) * v('scaleX', 1) * 100, v('scale', 1) * v('scaleY', 1) * 100, 100]),
  });
  const tr = { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } };
  const cap = o.style === 'outline' ? 1 : 2, join = o.style === 'outline' ? 1 : 2, draw = (part: string) => tracks.some((t) => t.prop === 'draw' && (t.part === 'all' || t.part === part));
  const st = (col: string, w: number, op = 100) => ({ ty: 'st', c: { a: 0, k: rgba(col) }, o: { a: 0, k: op }, w: { a: 0, k: w }, lc: cap, lj: join, ml: 4 });
  const fl = (col: string, op = 100) => ({ ty: 'fl', c: { a: 0, k: rgba(col) }, o: { a: 0, k: op }, r: 2 });
  const tm = (part: string) => ({ ty: 'tm', s: { a: 0, k: 0 }, e: prop(part, ['draw'], (v) => v('draw', 1) * 100), o: { a: 0, k: 0 }, m: 1 });
  const layers: { nm: string; part: string; shapes: unknown[] }[] = [];
  /** Pieces that move alone get their own layer, so the player can animate them separately. */
  const push = (nm: string, part: Part, d: string | undefined, paint: unknown[], trim = false) => {
    if (!d) return; const k = (['b', 's', 'd', 'o', 'f', 'g'] as const).find((x) => q[x] === d), put = (n: string, at: string, x: string) => layers.push({ nm: layerName(g.id, n, !!g.base), part: at, shapes: [{ ty: 'gr', nm: n, it: [...sh(x), ...(trim && draw(at) ? [tm(at)] : []), ...paint, tr] }] });
    if (k && tracks.some((t) => t.part[0] === k && /^\w\d+$/.test(t.part))) splitSubs(d).forEach((x, n) => put(`${nm}-${n + 1}`, tracks.some((t) => t.part === `${k}${n}`) ? `${k}${n}` : part, x)); else put(nm, part, d);
  };
  const w = o.stroke, line = ['line', 'outline', 'outline-duo', 'duotone'].includes(o.style), two = c2 === c1 ? 42 : 100, only = !q.b;
  if (o.style === 'duotone') push('Tint', 'body', q.b, [fl(c2, 24)]);
  if (line) {
    if (q.x && q.s) push('Main-Shape', 'body', q.b, [st(c1, w)], true);
    else push('Main-Shape', 'body', q.b, [st(c1, w)], true);
    push('Secondary-Shape', 'secondary', q.s, [...(q.x ? [fl('#ffffff')] : []), st(o.style === 'outline-duo' ? c2 : c1, w, o.style === 'outline-duo' ? two : 100)], true);
    push('Details', 'detail', q.d, [st(o.style === 'outline-duo' ? c2 : c1, w, o.style === 'outline-duo' ? two : 100)], true);
  } else {
    const low = o.style === 'fill-duo' && c1 === c2 ? 35 : 100, mainCol = o.style === 'fill-duo' ? c2 : c1, sec = o.style === 'color' ? c2 : c1;
    push('Main-Shape', 'body', q.b, [fl(mainCol, low)]);
    push('Secondary-Shape', 'secondary', q.s, [fl(sec), ...(o.style === 'fill' ? [st('#ffffff', 1.2)] : [])]);
    push('Details', 'detail', q.d, [st(o.style === 'fill-duo' && !q.s ? c1 : '#ffffff', w)], true);
  }
  push('Dots', 'detail', q.f, [fl(line || (o.style === 'fill-duo' && !q.s) ? c1 : '#ffffff')]);
  push(only ? 'Main-Shape' : 'Accent', only ? 'body' : 'detail', q.o, [st(c1, line ? w : w * (only ? 1.9 : 1.3))], true);
  push('Marks', 'detail', q.g, [fl(c1)]);
  const size = o.size ?? 240, k = size / 24, op = start + end;
  return {
    v: '5.9.0', fr: FR, ip: 0, op, w: size, h: size, nm: `Gr8r Elements ${g.name}`, ddd: 0, assets: [], markers: [],
    layers: [{ ddd: 0, ind: 1, ty: 3, nm: 'Scale', sr: 1, ks: { o: { a: 0, k: 100 }, r: { a: 0, k: 0 }, p: { a: 0, k: [0, 0, 0] }, a: { a: 0, k: [0, 0, 0] }, s: { a: 0, k: [k * 100, k * 100, 100] } }, ip: 0, op, st: 0 } as object]
      .concat([...layers].reverse().map((l, i) => ({ ddd: 0, ind: i + 2, ty: 4, nm: l.nm, parent: 1, sr: 1, ks: ks(l.part), shapes: l.shapes, ip: 0, op, st: 0 }))),
  };
}
