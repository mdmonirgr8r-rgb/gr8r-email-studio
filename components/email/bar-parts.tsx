'use client';
import { app } from '@/lib/client/app';
import { kbd } from '@/lib/client/keys';
import { ed, saveNow } from '@/lib/client/email';
import { I, Popover } from '../ui';
/* Parts that both frames of the editor use. */
export const Sep = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-line" aria-hidden />;
/** Work with the keyboard is never animated. The frame marks it on the page. */
export const calm = () => !!document.documentElement.dataset.keys || matchMedia('(prefers-reduced-motion: reduce)').matches;
const STATUS = { new: 'Not saved yet', saved: 'Saved', dirty: 'Saving', saving: 'Saving', error: 'Not saved. Retry', local: 'Saved on this device only' } as const;
export const center = () => document.querySelector(`#em-page [data-node="${ed.get().sel[0]}"]`)?.scrollIntoView({ block: 'center', inline: 'center', behavior: calm() ? 'auto' : 'smooth' });
export const zoomBy = (n: number) => ed.set((s) => ({ zoom: Math.min(3, Math.max(.25, Math.round((s.zoom + n) * 20) / 20)) }));
/** "Saved" means that a database has it. On a test site without one, the copy in this browser is the only one that lasts. */
export function Status() { const s0 = ed.use((x) => x.status), temporary = app.use((x) => x.temporary), s = s0, shown = s0 === 'saved' && temporary ? 'local' : s0; return <button data-status={s} className={`hidden h-8 min-w-[124px] shrink-0 items-center gap-1.5 rounded-md px-1.5 text-xs whitespace-nowrap md:flex ${s === 'error' ? 'font-medium text-bad hover:bg-subtle' : 'text-muted'}`} title={s === 'error' ? 'Try again' : s === 'new' ? 'An email is created with your first change' : shown === 'local' ? (temporary ? 'This test site has no database yet. The copy in this browser is the one that lasts.' : 'Sign in to keep it in your account') : undefined} aria-live="polite" onClick={() => s === 'error' && void saveNow()}><span className={`h-1.5 w-1.5 rounded-full transition-colors ${s === 'error' ? 'bg-bad' : shown === 'saved' ? 'bg-[#2ba56b]' : s === 'new' ? 'bg-[#a3a3a3]' : 'bg-[#c98a1b]'}`} />{STATUS[shown]}</button>; }
/** An icon button with a tooltip that shows on hover and on keyboard focus. */
export function Tool({ n, l, k, on, off, run, cls = '', children }: { n: string; l: string; k?: string; on?: boolean; off?: boolean; run: () => void; cls?: string; children?: React.ReactNode }) { return <button className={`em-tool btn btn-ghost btn-icon ${cls}`} aria-label={l} aria-pressed={on} disabled={off} data-tip={k ? `${l}  ${kbd(k)}` : l} onClick={run}><I n={n} size={16} />{children}</button>; }
export const small = 'btn btn-ghost btn-icon !h-7 !w-7';
/** Zoom lives in the toolbar on wide screens and in the corner of the canvas on smaller ones. */
export function Zoom({ className = '' }: { className?: string }) { const zoom = ed.use((s) => s.zoom); return <div className={className}><div className="flex items-center"><button className={small} aria-label="Zoom out" title={kbd('Zoom out (Ctrl -)')} onClick={() => zoomBy(-.1)}><I n="minus" size={13} /></button><Popover label={`Zoom ${Math.round(zoom * 100)}%`} width={148} triggerClass="h-7 w-11 rounded text-center text-xs tabular-nums hover:bg-subtle" trigger={`${Math.round(zoom * 100)}%`}>{(done) => <div className="-m-1.5 grid text-xs">{[['Fit to screen', 0], ['50%', .5], ['75%', .75], ['100%', 1], ['150%', 1.5], ['200%', 2]].map(([l, z]) => <button key={l} className="h-8 rounded-md px-2 text-left hover:bg-subtle" onClick={() => { if (z) ed.set({ zoom: +z }); else dispatchEvent(new Event('em-fit')); done(); }}>{l}</button>)}</div>}</Popover><button className={small} aria-label="Zoom in" title={kbd('Zoom in (Ctrl +)')} onClick={() => zoomBy(.1)}><I n="plus" size={13} /></button></div></div>; }
