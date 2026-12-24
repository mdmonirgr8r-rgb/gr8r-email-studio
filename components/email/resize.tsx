'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ed, edit, pageAt, set } from '@/lib/client/email';
import { createStore } from '@/lib/client/store';
import { patch } from '@/lib/email/ops';
import type { Block, Section } from '@/lib/email/schema';
/** Lines across the canvas while something is resized or moved, and the size next to the pointer. Positions are in the window. */
const guide = createStore({ lines: [] as number[], label: '', x: 0, y: 0 });
const clear = () => guide.set({ lines: [], label: '' });
const page = () => document.getElementById('em-page')!.getBoundingClientRect(), view = () => document.getElementById('em-scroll')!.getBoundingClientRect();
/** Edges that a picture can line up with: the middle of the page, the columns, and everything else that has a visible edge. */
function edges(not: Element) {
  const p = page(), out = new Set([p.left, p.right, p.left + p.width / 2]);
  document.querySelectorAll('#em-page [data-kind="column"], #em-page [data-kind="section"]').forEach((e) => { const r = e.getBoundingClientRect(); out.add(r.left); out.add(r.right); });
  document.querySelectorAll('#em-page [data-kind="block"] img, #em-page [data-kind="block"] .rich').forEach((e) => { if (not.contains(e)) return; const r = e.getBoundingClientRect(); if (r.width) { out.add(r.left); out.add(r.right); } });
  return [...out];
}
/** Follows one pointer to the end. Escape puts everything back. The email changes once, on release, so it is one undo step. */
function follow(e: React.PointerEvent, move: (dx: number, dy: number, m: PointerEvent) => void, end: (ok: boolean) => void) {
  e.preventDefault(); e.stopPropagation(); const x = e.clientX, y = e.clientY, id = e.pointerId; let moved = false;
  const mv = (m: PointerEvent) => { if (m.pointerId !== id) return; if (!moved && Math.hypot(m.clientX - x, m.clientY - y) < 3) return; moved = true; move(m.clientX - x, m.clientY - y, m); };
  const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }, stop = (ok: boolean) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', no); removeEventListener('keydown', esc, true); clear(); if (moved) { addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 50); } end(ok && moved); };
  const up = (m: PointerEvent) => m.pointerId === id && stop(true), no = () => stop(false), esc = (k: KeyboardEvent) => { if (k.key === 'Escape') { k.stopPropagation(); stop(false); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', no); addEventListener('keydown', esc, true);
}
/** What can be pulled to a size on the canvas. Everything else keeps its size from its words and its padding. */
const pulls = (b: Block, mobile: boolean) => (b.type === 'spacer' ? 'h' : !mobile && ((b.type === 'image' && b.src) || (b.type === 'logo' && b.src)) ? 'w' : '');
const MAX = { image: 800, logo: 400, spacer: 240 } as const;
export function Resize({ b, mobile }: { b: Block; mobile: boolean }) {
  const kind = pulls(b, mobile), z = ed.use((s) => s.zoom), host = useRef<HTMLSpanElement>(null), [r, setR] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const target = () => { const n = host.current?.parentElement; return kind === 'w' ? n?.querySelector<HTMLElement>('img') : (n?.firstElementChild?.firstElementChild as HTMLElement | null | undefined); };
  useLayoutEffect(() => {
    if (!kind) return; const el = target(), node = host.current?.parentElement; if (!el || !node) return;
    const see = () => { const a = node.getBoundingClientRect(), t = el.getBoundingClientRect(), k = ed.get().zoom; setR({ x: (t.left - a.left) / k, y: (t.top - a.top) / k, w: t.width / k, h: t.height / k }); };
    see(); const o = new ResizeObserver(see); o.observe(el); o.observe(node); return () => o.disconnect();
  }, [b, kind, z]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => clear, []);
  if (!kind) return null;
  const align = 'align' in b && b.align ? b.align : b.type === 'logo' ? 'left' : 'center';
  const wide = (side: 1 | -1) => (e: React.PointerEvent) => {
    if (e.button) return; const el = target()!, was = el.style.width, k = ed.get().zoom, from = el.getBoundingClientRect(), room = el.parentElement!.getBoundingClientRect().width / k, max = Math.min(MAX[b.type as 'image' | 'logo'], Math.round(room)), both = align === 'center' ? 2 : 1, w0 = from.width / k, l = edges(host.current!.parentElement!); let w = w0;
    follow(e, (dx, _dy, m) => {
      w = Math.min(max, Math.max(16, w0 + (side * dx * both) / k)); const at = (v: number) => (align === 'center' ? from.left + from.width / 2 + (side * v * k) / 2 : side > 0 ? from.left + v * k : from.right - v * k), to = (x: number) => (align === 'center' ? (side * (x - from.left - from.width / 2) * 2) / k : side > 0 ? (x - from.left) / k : (from.right - x) / k);
      const near = m.altKey ? undefined : l.filter((x) => Math.abs(x - at(w)) < 6 && to(x) >= 16 && to(x) <= max + 1).sort((x, y) => Math.abs(x - at(w)) - Math.abs(y - at(w)))[0], part = [.25, .5, .75, 1].map((p) => p * room).find((v) => !m.altKey && v <= max + 1 && Math.abs(v - w) * k < 5);
      if (near !== undefined) w = to(near); else if (part) w = part; w = Math.min(max, Math.round(w)); el.style.width = `${w}px`; const now = el.getBoundingClientRect(), pc = Math.round((w / room) * 100);
      guide.set({ lines: near !== undefined ? [align === 'center' ? now.left : near, ...(align === 'center' ? [now.right] : [])] : [], label: `${w} px, ${pc}%`, x: m.clientX, y: m.clientY });
    }, (ok) => { el.style.width = was; if (ok) set(b.id, { w: b.type === 'image' && w >= Math.round(room) ? undefined : w }); });
  };
  const tall = (e: React.PointerEvent) => { if (e.button || b.type !== 'spacer') return; const el = target()!, was = el.style.height, k = ed.get().zoom; let h = b.h; follow(e, (_dx, dy, m) => { h = Math.round(Math.min(MAX.spacer, Math.max(1, b.h + dy / k))); if (!m.altKey && Math.abs(h - Math.round(h / 8) * 8) <= 2 && h > 4) h = Math.round(h / 8) * 8; el.style.height = `${h}px`; guide.set({ lines: [], label: `${h} px`, x: m.clientX, y: m.clientY }); }, (ok) => { el.style.height = was; if (ok) set(b.id, { h }); }); };
  const eat = (e: React.MouseEvent) => e.stopPropagation();
  return <span ref={host} aria-hidden>{r && r.w > 0 && (kind === 'w' ? ([1, -1] as const).filter((s) => align === 'center' || (align === 'left' ? s > 0 : s < 0)).flatMap((s) => { const x = s > 0 ? r.x + r.w : r.x; return [<i key={`s${s}`} className="em-pull" data-pull="side" title="Drag to resize. Hold Alt to ignore the guides." style={{ left: x, top: r.y + r.h / 2, scale: `${1 / z}` }} onPointerDown={wide(s)} onClick={eat} />, <i key={`c${s}`} className="em-pull" data-pull={s > 0 ? 'se' : 'sw'} style={{ left: x, top: r.y + r.h, scale: `${1 / z}` }} onPointerDown={wide(s)} onClick={eat} />]; }) : <i className="em-pull" data-pull="down" title="Drag to change the height" style={{ left: r.x + r.w / 2, top: r.y + r.h, scale: `${1 / z}` }} onPointerDown={tall} onClick={eat} />)}</span>;
}
/** The line between two columns of the selected section. Pulling it gives one side what the other loses. */
export function ColumnPull({ s, i }: { s: Section; i: number }) {
  const z = ed.use((x) => x.zoom), a = s.cols[i], b = s.cols[i + 1];
  const pull = (e: React.PointerEvent) => {
    if (e.button) return; const L = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-col]')!, R = L.nextElementSibling as HTMLElement, row = L.parentElement!.getBoundingClientRect(), sum = a.w + b.w, left = L.getBoundingClientRect().left, was = [L.style.width, R.style.width]; let w = a.w;
    follow(e, (dx, _dy, m) => { w = Math.min(sum - 10, Math.max(10, a.w + (dx / row.width) * 100)); const snap = [25, 100 / 3, 50, 200 / 3, 75, sum / 2].find((v) => !m.altKey && v >= 10 && v <= sum - 10 && Math.abs(v - w) < 1.4); w = Math.round((snap ?? w) * 100) / 100; L.style.width = `${w}%`; R.style.width = `${sum - w}%`; guide.set({ lines: snap ? [left + (w / 100) * row.width] : [], label: `${Math.round(w)}% and ${Math.round(sum - w)}%`, x: m.clientX, y: m.clientY }); },
      (ok) => { [L.style.width, R.style.width] = was; if (ok) edit((d) => patch(patch(d, a.id, { w }), b.id, { w: Math.round((sum - w) * 100) / 100 })); });
  };
  return <i aria-hidden className="em-split" title="Drag to change the columns" style={{ '--z': 1 / z } as never} onPointerDown={pull} onClick={(e) => e.stopPropagation()} />;
}
/** Drawn over the canvas, outside its zoom, so the lines stay thin. While a block moves they mark the column it will land in. */
export function Guides() {
  const g = guide.use((s) => s), drop = ed.use((s) => (s.drag ? s.drop : null)); if (!g.label && !drop) return null;
  const v = view(), p = drop ? (pageAt(drop.x + drop.w / 2)?.getBoundingClientRect() ?? page()) : page(), mid = p.left + p.width / 2, lines = drop ? [drop.x, drop.x + drop.w, ...(Math.abs(drop.x + drop.w / 2 - mid) < 1 ? [mid] : [])] : g.lines;
  return <div aria-hidden className="em-guides" style={{ left: v.left, top: v.top, width: v.width, height: v.height }}>{lines.map((x, i) => <i key={i} style={{ left: x - v.left }} />)}{g.label && !drop && <b style={{ left: Math.min(g.x - v.left + 14, v.width - 110), top: g.y - v.top + 16 }}>{g.label}</b>}</div>;
}
