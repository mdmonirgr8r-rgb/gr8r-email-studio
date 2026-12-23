'use client';
import { createRoot } from 'react-dom/client';
import { BlockPicture } from '@/components/email/canvas';
import { pictureKey } from '@/lib/email/effects';
import { waiting } from '@/lib/email/compat';
import { patch, find } from '@/lib/email/ops';
import type { Block, EmailDoc } from '@/lib/email/schema';
import { app, fail, toast } from './app';
import { ed, quiet } from './email';
import { uploadImage } from './email-data';
/** Draws one block of the canvas into a PNG: the same markup, the same styles, the same fonts. Used for effects that mail apps cannot show. */
const asData = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const files = new Map<string, Promise<string>>();
const inline = (url: string) => { let p = files.get(url); if (!p) { p = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then(asData); p.catch(() => files.delete(url)); files.set(url, p); } return p; };
/** The font files that the text really uses. Without them the picture would fall back to another font. */
async function fontCss(root: HTMLElement): Promise<string> {
  const want = new Set<string>(); for (const e of [root, ...root.querySelectorAll<HTMLElement>('*')]) for (const f of getComputedStyle(e).fontFamily.split(',')) want.add(f.trim().replace(/['"]/g, '')); const clean = (s: string) => s.trim().replace(/['"]/g, ''), ready = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${clean(f.family)}|${f.style}|${f.unicodeRange.replace(/\s/g, '').toLowerCase()}`)), out: string[] = [];
  for (const s of document.styleSheets) { let rules: CSSRuleList; try { rules = s.cssRules; } catch { continue; } for (const r of rules) { if (!(r instanceof CSSFontFaceRule)) continue; const y = r.style, fam = clean(y.getPropertyValue('font-family')), range = (y.getPropertyValue('unicode-range') || 'U+0-10FFFF').replace(/\s/g, '').toLowerCase(); if (!want.has(fam) || (range !== 'u+0-10ffff' && !ready.has(`${fam}|${y.getPropertyValue('font-style') || 'normal'}|${range}`))) continue; const url = /url\(["']?([^"')]+)["']?\)/.exec(y.getPropertyValue('src'))?.[1]; if (!url) continue; try { out.push(`@font-face{font-family:'${fam}';font-weight:${y.getPropertyValue('font-weight') || 400};font-style:${y.getPropertyValue('font-style') || 'normal'};src:url(${await inline(new URL(url, s.href ?? location.href).href)})}`); } catch { /* the next best font of the stack is used */ } } }
  return out.join('');
}
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
export async function drawBlock(doc: EmailDoc, b: Block, room: number): Promise<{ blob: Blob; w: number; h: number }> {
  const host = document.createElement('div'); host.setAttribute('aria-hidden', 'true'); host.inert = true; host.style.cssText = `position:fixed;left:-20000px;top:0;width:${room}px;color-scheme:light`; document.body.append(host); const root = createRoot(host);
  try {
    root.render(<BlockPicture doc={doc} b={b} room={room} />); await frame(); await frame(); await Promise.all([...host.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => { throw new Error('The picture in this block could not be read.'); }); })); await document.fonts.ready; await frame(); await frame(); await new Promise((r) => setTimeout(r, 80));
    const el = host.querySelector<HTMLElement>('[data-picture]') ?? (host.firstElementChild as HTMLElement), w = Math.ceil(el.offsetWidth), h = Math.ceil(el.offsetHeight); if (!w || !h) throw new Error('There is nothing to draw.');
    const copy = el.cloneNode(true) as HTMLElement, from = [el, ...el.querySelectorAll<HTMLElement>('*')], to = [copy, ...copy.querySelectorAll<HTMLElement>('*')];
    from.forEach((n, i) => { const c = getComputedStyle(n); let s = ''; for (const k of c) { const v = c.getPropertyValue(k); if (v && !/^(transition|animation|cursor|-webkit-user|user-select)/.test(k)) s += `${k}:${v};`; } to[i].setAttribute('style', s); to[i].removeAttribute('class'); to[i].removeAttribute('contenteditable'); }); copy.style.margin = '0';
    await Promise.all(to.filter((n): n is HTMLImageElement => n instanceof HTMLImageElement).map(async (n) => { try { n.src = await inline(new URL(n.getAttribute('src')!, location.href).href); } catch { throw new Error('The picture is on another site that does not allow this. Upload it here first.'); } n.removeAttribute('loading'); }));
    const xml = new XMLSerializer().serializeToString(copy), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><style>${await fontCss(el)}</style><foreignObject width="${w}" height="${h}">${xml}</foreignObject></svg>`, img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await img.decode();
    const k = Math.min(2, 1600 / w), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d')!; g.drawImage(img, 0, 0, c.width, c.height); await new Promise((r) => setTimeout(r, 60)); /* Fonts inside an SVG can be a moment late in Chrome. */ g.clearRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png')); if (!blob) throw new Error('This browser could not make the picture.'); return { blob, w, h };
  } finally { root.unmount(); host.remove(); }
}
type Flat = NonNullable<Block['flat']>; const have = new Map<string, Flat>();
/** Makes every picture that the email still needs. True when nothing is missing any more. The effects stay editable, the picture is only what leaves. */
export async function drawPictures(): Promise<boolean> {
  const d = ed.get().doc; if (!d) return true; const l = waiting(d); if (!l.length) return true; if (!app.get().user) { toast('Sign in to send effects such as rotation and blur. Mail apps need them as uploaded pictures.', 'bad', { label: 'Sign in', href: '/signin' }); return false; }
  ed.set({ drawing: true }); let ok = true;
  try { for (const { b, room } of l) { const key = pictureKey(d.theme, b, room); let f = have.get(key); if (!f) try { const p = await drawBlock(d, b, room), a = await uploadImage(p.blob, `effect-${b.type}.png`, 'Effects'); f = { src: a.src, w: Math.min(1600, p.w), h: Math.min(4000, p.h), key }; have.set(key, f); } catch (e) { ok = false; fail(e); continue; } const flat = f; quiet((x) => (find(x, b.id)?.block ? patch(x, b.id, { flat }) : x)); } } finally { ed.set({ drawing: false }); }
  return ok;
}
