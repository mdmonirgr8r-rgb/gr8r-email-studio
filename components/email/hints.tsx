'use client';
import { useEffect, useRef, useState } from 'react';
import { local as prefs, toast } from '@/lib/client/app';
import { ed } from '@/lib/client/email';
import { HINTS } from '@/lib/email/first-use';
import { allBlocks } from '@/lib/email/ops';
import type { EmailDoc } from '@/lib/email/schema';
import { I } from '../ui';
const say = (d: EmailDoc) => allBlocks(d).map((b) => `${b.id}${'html' in b ? b.html : 'label' in b ? b.label : 'text' in b ? b.text : ''}`), seen = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0; };
/** Where each hint points. The first place that is on the screen counts, so it works in both frames and on a phone. */
const AT = ['#em-page [data-kind="block"]:has(.rich)', '.em-rail button:first-child[aria-pressed], .em-rail nav button, nav[aria-label="Editor panels"] button', '[role="radio"][aria-label="Mobile"], [role="radio"][aria-label="Phone"]', 'header button[aria-label="Preview"], header button[title^="Preview"], header button[aria-label="More actions"]'];
const target = (n: number) => { const l = [...document.querySelectorAll<HTMLElement>(AT[n])].filter(seen); return n === 1 ? l.find((e) => /^(Add|Blocks)$/.test(e.textContent ?? '')) : n === 3 ? l.find((e) => !/More/.test(e.getAttribute('aria-label') ?? '')) ?? l[0] : l[0]; };
/** Four hints for the first email. They never take the focus, and each one goes when its thing is done. */
export function Hints({ dialog }: { dialog: string }) {
  const n = prefs.use((s) => s.hint), doc = ed.use((s) => s.doc)!, view = ed.use((s) => s.view), drag = ed.use((s) => !!s.drag), from = useRef<{ n: number; words: Set<string>; count: number } | null>(null), [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null), on = n >= 0 && n < HINTS.length;
  if (on && from.current?.n !== n) from.current = { n, words: new Set(say(doc)), count: allBlocks(doc).length };
  useEffect(() => { if (!on || !from.current) return; const f = from.current, l = say(doc), done = n === 0 ? l.length <= f.count && l.some((x) => !f.words.has(x)) : n === 1 ? l.length > f.count : n === 2 ? view === 'm' : dialog === 'preview'; if (!done) return; const t = setTimeout(() => { prefs.set({ hint: n + 1 }); if (n === HINTS.length - 1) toast('That is all you need. The rest is under More actions.', 'plain'); }, n === 0 ? 900 : 0); return () => clearTimeout(t); }, [on, n, doc, view, dialog]);
  useEffect(() => { if (!on) return; const look = () => { const r = target(n)?.getBoundingClientRect(); setBox((b) => { const v = r ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null; return JSON.stringify(b) === JSON.stringify(v) ? b : v; }); }; look(); const t = setInterval(look, 200); return () => clearInterval(t); }, [on, n]);
  if (!on || (dialog && n !== 3) || drag) return null;
  return <>{box && !dialog && <span aria-hidden className="em-hint-ring" style={{ left: box.x - 4, top: box.y - 4, width: box.w + 8, height: box.h + 8 }} />}{!dialog && <section aria-label={`Hint ${n + 1} of ${HINTS.length}`} className="em-hint pop-in"><div aria-live="polite"><p className="text-xs text-[#b9b9bf]">{n + 1} of {HINTS.length}</p><p className="mt-1 text-sm font-semibold">{HINTS[n][0]}</p><p className="mt-1 text-sm leading-5 text-[#dcdce0]">{HINTS[n][1]}</p></div><div className="mt-3 flex items-center justify-between"><span aria-hidden className="flex gap-1">{HINTS.map((_, i) => <i key={i} className={`h-1.5 w-1.5 rounded-full ${i === n ? 'bg-white' : i < n ? 'bg-[#8d8f96]' : 'bg-[#4a4b52]'}`} />)}</span><button className="flex h-7 items-center gap-1 rounded px-2 text-xs font-medium text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white" onClick={() => prefs.set({ hint: HINTS.length })}><I n="close" size={11} />Skip hints</button></div></section>}</>;
}
