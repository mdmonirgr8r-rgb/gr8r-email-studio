'use client';
import { fontOf } from '@/lib/email/fonts';
import { motionKey, type Motion } from '@/lib/email/motion';
import { patch, find } from '@/lib/email/ops';
import { undrawn } from '@/lib/email/motion';
import { app, fail, toast } from './app';
import { ed, quiet } from './email';
import { uploadImage } from './email-data';
/** Draws the four animations. The canvas of the editor plays the same frames that end up in the GIF. */
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const m = new Image(); m.crossOrigin = 'anonymous'; m.onload = () => ok(m); m.onerror = () => no(new Error('A picture of the animation could not be read. Upload it here first.')); m.src = src; });
export interface Film { w: number; h: number; delays: number[]; draw: (g: CanvasRenderingContext2D, i: number) => void; photo: boolean }
const PACE = { slow: 1.5, normal: 1, fast: .6 } as const, cover = (g: CanvasRenderingContext2D, m: HTMLImageElement, w: number, h: number) => { const k = Math.max(w / m.naturalWidth, h / m.naturalHeight), a = m.naturalWidth * k, b = m.naturalHeight * k; g.drawImage(m, (w - a) / 2, (h - b) / 2, a, b); };
export async function film(m: Motion): Promise<Film> {
  const p = PACE[m.pace ?? 'normal'];
  if (m.kind === 'slides' || m.kind === 'spin') {
    const l = await Promise.all((m.pics ?? []).map(load)); if (l.length < 2) throw new Error('Choose at least two pictures.'); const w = 480, h = Math.round(w / (m.ratio ?? l[0].naturalWidth / l[0].naturalHeight)), fill = (g: CanvasRenderingContext2D) => { g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); };
    if (m.kind === 'spin') return { w, h, photo: true, delays: l.map(() => Math.round(Math.max(60, (l.length < 8 ? 420 : 1900 / l.length) * p))), draw: (g, i) => { fill(g); cover(g, l[i], w, h); } };
    /* Each picture stands still, then the next one comes in over three frames. */ return { w, h, photo: true, delays: l.flatMap(() => [1900 * p, 90, 90, 90]), draw: (g, i) => { const n = Math.floor(i / 4), t = i % 4; fill(g); cover(g, l[n], w, h); if (t) { g.globalAlpha = t / 4; cover(g, l[(n + 1) % l.length], w, h); g.globalAlpha = 1; } } };
  }
  const text = (m.text ?? '').trim() || 'Your words', size = (m.size ?? 40) * 2, w = 1000, css = `${m.weight ?? 600} ${size}px ${fontOf(m.font ?? 'inter').stack}`, back = m.back ?? '#ffffff', color = m.color ?? '#191919', probe = document.createElement('canvas').getContext('2d')!; await document.fonts.load(css, text).catch(() => []); probe.font = css;
  const clear = (g: CanvasRenderingContext2D, h: number) => { g.globalAlpha = 1; g.fillStyle = back; g.fillRect(0, 0, w, h); g.fillStyle = color; g.font = css; g.textBaseline = 'middle'; };
  /** Lines that fit, and the size at which they do. */
  const wrap = (max: number) => { const out: string[][] = [[]]; for (const x of text.split(/\s+/)) { const l = out.at(-1)!; if (l.length && probe.measureText([...l, x].join(' ')).width > max) out.push([x]); else l.push(x); } return out; };
  if (m.kind === 'marquee') {
    const tw = probe.measureText(text).width, gap = size * 1.4, h = Math.round(size * 2), way = tw + gap, n = Math.min(72, Math.max(18, Math.round(way / 26))), k = Math.min(1, (w - 60) / tw);
    /* The first picture holds the whole line, made small enough to fit. */ return { w, h, photo: false, delays: [1600, ...Array.from({ length: n }, () => Math.round(80 * p))], draw: (g, i) => { clear(g, h); if (!i) { g.save(); g.translate(w / 2, h / 2); g.scale(k, k); g.textAlign = 'center'; g.fillText(text, 0, 0); g.restore(); return; } g.textAlign = 'left'; for (let x = 30 - (way * (i - 1)) / n; x < w; x += way) g.fillText(text, x, h / 2); } };
  }
  const l = wrap(w - 80), step = size * 1.2, h = Math.round(step * l.length + size), all = l.flat().length;
  return { w, h, photo: false, delays: [1400, ...Array.from({ length: all }, (_, i) => Math.round((i === all - 1 ? 2400 : 380) * p))], draw: (g, i) => { clear(g, h); g.textAlign = 'left'; let left = i ? i : all; l.forEach((line, n) => { let x = (w - probe.measureText(line.join(' ')).width) / 2; for (const word of line) { if (left-- <= 0) return; g.fillText(word, x, size / 2 + step * (n + .5)); x += probe.measureText(`${word} `).width; } }); } };
}
const blob = (c: HTMLCanvasElement, type: string) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('This browser could not make the picture.'))), type, .86));
export async function makeGif(m: Motion): Promise<{ gif: Blob; still: Blob; w: number; h: number }> {
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc'), f = await film(m), c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const g = c.getContext('2d', { willReadFrequently: true })!, enc = GIFEncoder(), put = enc.writeFrame as (a: Uint8Array, w: number, h: number, o: object) => void; f.draw(g, 0); const still = await blob(c, f.photo ? 'image/jpeg' : 'image/png'); let pal: number[][] | null = null;
  for (let i = 0; i < f.delays.length; i++) { f.draw(g, i); const px = g.getImageData(0, 0, f.w, f.h).data; if (f.photo || !pal) pal = quantize(px, f.photo ? 96 : 32) as number[][]; put(applyPalette(px, pal as never), f.w, f.h, { palette: f.photo || !i ? pal : undefined, delay: f.delays[i], repeat: 0 }); if (i % 4 === 3) await new Promise((r) => setTimeout(r)); }
  enc.finish(); return { gif: new Blob([enc.bytes() as BlobPart], { type: 'image/gif' }), still, w: f.w, h: f.h };
}
const made = new Map<string, Record<string, unknown>>();
/** Draws every animation that is missing. True when none is missing any more. */
export async function drawMotions(): Promise<boolean> {
  const d = ed.get().doc, l = d ? undrawn(d) : []; if (!l.length) return true; if (!app.get().user) { toast('Sign in to make animations. Mail apps need them as uploaded pictures.', 'bad', { label: 'Sign in', href: '/signin' }); return false; }
  ed.set({ drawing: true }); let ok = true;
  try { for (const b of l) { const m = b.motion!, key = motionKey(m); let p = made.get(key); if (!p) try { const x = await makeGif(m); if (x.gif.size > 3 * 1048576) throw new Error('This animation is over 3 MB. Use fewer pictures or shorter words.'); const s = await uploadImage(x.still, 'still.jpg', 'Animations'), a = await uploadImage(x.gif, `${m.kind}.gif`, 'Animations'); p = { src: a.src, still: s.src, ratio: Math.round((x.w / x.h) * 1000) / 1000, size: a.size }; made.set(key, p); } catch (e) { ok = false; fail(e); continue; } const { size: _, ...pic } = p; quiet((x) => { const now = find(x, b.id)?.block; return now?.type === 'image' && now.motion ? patch(x, b.id, { ...pic, motion: { ...m, key } }) : x; }); } } finally { ed.set({ drawing: false }); }
  return ok;
}
export const sizeOf = (key?: string) => (key ? (made.get(key)?.size as number | undefined) : undefined);
