'use client';
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { active, around, blurCss, glassOf, layersOf, shadowCss, spill, targetOf, turnOf } from '@/lib/email/effects';
import { rgba, round } from '@/lib/email/look';
import type { Block, BlockOf, Theme } from '@/lib/email/schema';
import { layerData } from '@/lib/client/fx';
const JUST = { left: 'flex-start', center: 'center', right: 'flex-end' } as const;
/**
 * A block that is turned, blurred or grained. It takes exactly the room that its picture takes in the email, so nothing overlaps there that does not overlap here.
 * The inner block gets narrower until the turned shape fits its column.
 */
export function Pictured({ b, t, room, children }: { b: Block; t: Theme; room: number; children: ReactNode }) {
  const kind = targetOf(b), fx = active(b, kind), turn = useMemo(() => turnOf(b, fx), [b]), out = spill(fx), box = useRef<HTMLDivElement>(null), [h, setH] = useState(0), [own, setOwn] = useState(0); // eslint-disable-line react-hooks/exhaustive-deps
  const pull = kind === 'button' && !(b as BlockOf<'button'>).full, want = kind === 'image' ? Math.min((b as BlockOf<'image'>).w ?? room, room) : pull && own ? own : room, free = Math.max(20, Math.min(room, want + out * 2) - out * 2);
  let w = Math.min(want, free); if (turn && h) for (let i = 0; i < 4; i++) { const a = around(turn, w, kind === 'image' ? (h / (box.current?.offsetWidth || w)) * w : h); if (a.r - a.l <= free + .5) break; w = Math.max(16, w * (free / (a.r - a.l))); }
  useLayoutEffect(() => { const el = box.current; if (!el) return; const see = () => { setH(el.offsetHeight); if (pull) { const x = el.querySelector<HTMLElement>('span'); if (x) setOwn(Math.ceil(x.offsetWidth)); } }; see(); const o = new ResizeObserver(see); o.observe(el); return () => o.disconnect(); }, [pull, b]);
  const a = turn ? around(turn, w, h) : { l: -w / 2, r: w / 2, t: -h / 2, b: h / 2 }, W = Math.ceil(a.r - a.l) + out * 2, H = Math.ceil(a.b - a.t) + out * 2, top = kind === 'image' ? layersOf(t, fx) : [], glass = kind === 'image' ? glassOf(fx) : null, inner = kind === 'image' ? shadowCss(t, fx.filter((e) => e.t === 'inner')) : undefined, img = b as BlockOf<'image'>;
  const place: CSSProperties = { position: 'absolute', left: out - a.l - w / 2, top: out - a.t - h / 2, width: w, transform: turn?.css, transformOrigin: '50% 50%', filter: blurCss(fx) };
  return <div style={{ display: 'flex', justifyContent: JUST[b.align ?? (kind === 'image' && b.type === 'image' ? 'center' : 'left')] }}><div data-picture={b.id} style={{ position: 'relative', width: W, height: H || undefined, flex: 'none' }}><div ref={box} style={place}>{glass ? <div style={{ overflow: 'hidden', borderRadius: round(img.radius, img.corners) }}><div style={{ filter: `blur(${Math.round(glass.r / 3)}px)` }}>{children}</div></div> : children}{glass && <span aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: round(img.radius, img.corners), background: rgba(t, glass.tint, glass.op), boxShadow: glass.edge ? `inset 0 0 0 1px rgba(255,255,255,${glass.edge})` : undefined }} />}{(top.length > 0 || inner) && <span aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: round(img.radius, img.corners), boxShadow: inner, backgroundImage: top.map((l) => `url(${layerData(l.q)})`).join(',') || undefined, backgroundSize: top.map((l) => (l.cover ? '100% 100%' : 'auto')).join(',') || undefined }} />}</div></div></div>;
}
