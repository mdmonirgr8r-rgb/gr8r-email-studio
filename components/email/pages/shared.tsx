'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, app, fail } from '@/lib/client/app';
import { create, drafts, ed, type DesignMeta } from '@/lib/client/email';
import { TEMPLATE_META, preview, type TemplateMeta } from '@/lib/email/templates/meta';
import type { EmailDoc } from '@/lib/email/schema';
import { I } from '../../ui';
import { library, openLibrary, toggleFavorite } from '@/lib/client/email-library';
import { EmailCanvas } from '../canvas';
import '../email.css';
/** Creates a design and opens it. The button that started it shows the wait. */
export function useStart() { const router = useRouter(), [busy, setBusy] = useState(''); return { busy, start: async (o: Parameters<typeof create>[0], key = 'new', ask?: { prompt: string; versions: number }) => { if (busy) return; setBusy(key); try { const id = await create(ask && !Object.keys(o).length ? { name: 'Untitled email' } : o); if (ask) { sessionStorage.setItem(`gr8r.ask.${id}`, JSON.stringify(ask)); ed.set({ right: 'ai', small: 'right' }); } else ed.set({ right: 'design', small: 'canvas' }); router.push(`/editor/${id}`); } catch (e) { fail(e); setBusy(''); } } }; }
/** Loads favorites once the account is known. */
export const useLibrary = () => { const u = app.use((s) => s.user); useEffect(() => { void openLibrary(); }, [u]); };
export const metaOf = (id: string | null) => TEMPLATE_META.find((t) => t.id === id);
export const useIsPro = () => app.use((s) => s.user?.plan === 'pro');
/** True only when it is certain. While the account loads nobody sees a lock, so a paying person never thinks the plan is gone. */
export const useLocked = () => app.use((s) => s.ready && s.user?.plan !== 'pro');
const docs = new Map<string, EmailDoc>();
/** A picture of a design, drawn from its document once it scrolls into view. */
export function DesignThumb({ d }: { d: DesignMeta }) {
  const box = useRef<HTMLSpanElement>(null), key = `${d.id}:${d.updatedAt}`, [doc, setDoc] = useState<EmailDoc | null>(docs.get(key) ?? null), [w, setW] = useState(0);
  useEffect(() => { const el = box.current!; setW(el.clientWidth); const r = new ResizeObserver(() => setW(el.clientWidth)); r.observe(el); if (docs.has(key)) { setDoc(docs.get(key)!); return () => r.disconnect(); } const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); const put = (x: EmailDoc) => { docs.set(key, x); setDoc(x); }; if (d.local) { const l = drafts().find((x) => x.id === d.id); if (l) put(l.doc); } else api<{ design: { doc: EmailDoc } }>(`email/designs/${d.id}`).then((r) => put(r.design.doc), () => { /* the card still works without a picture */ }); }, { rootMargin: '200px' }); o.observe(el); return () => { o.disconnect(); r.disconnect(); }; }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const k = doc && w ? w / (doc.theme.width + 40) : 1; return <span ref={box} aria-hidden className="block aspect-[4/5] overflow-hidden bg-subtle" style={{ background: doc?.sections.length ? doc.theme.colors.canvas : undefined }}>{doc && !doc.sections.length && <span className="grid h-full place-items-center text-[#b5b5b5]"><I n="mail" size={28} /></span>}{doc && w > 0 && <span inert className="pointer-events-none block" style={{ zoom: k, width: doc.theme.width + 40 } as never}><EmailCanvas doc={doc} /></span>}</span>;
}
/** A template with its real picture. Resting on it scrolls through the whole email. */
export function TemplateCard({ t, onOpen, onDetails }: { t: TemplateMeta; onOpen: () => void; onDetails?: () => void }) {
  const shut = useLocked(), locked = t.pro && shut, fav = library.use((s) => s.favorites.includes(t.id)), { busy, start } = useStart(), chip = 'flex h-8 flex-1 items-center justify-center rounded-md text-xs font-medium';
  return <article className="group relative" aria-label={t.name}><button className="block w-full text-left" aria-label={`Preview ${t.name}`} onClick={onOpen}><span className="em-peek relative block aspect-[4/5] overflow-hidden rounded-lg border border-line" style={{ background: t.bg }}><img src={preview(t.id)} alt="" loading="lazy" className="block w-full" /></span></button>
    <button className={`absolute top-2 left-2 grid h-7 w-7 place-items-center rounded-md bg-white text-ink shadow-chip transition-opacity ${fav ? 'text-accent' : 'sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'}`} aria-pressed={fav} aria-label={`${fav ? 'Remove' : 'Save'} ${t.name}`} title={fav ? 'Saved' : 'Save'} onClick={() => toggleFavorite(t.id)}><I n="heart" size={14} style={fav ? 'fill' : 'outline'} /></button>{locked && <span aria-hidden className="pointer-events-none absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-md bg-ink text-white"><I n="lock" size={12} /></span>}
    <div className="em-acts absolute inset-x-2 flex gap-1.5">{locked ? <Link href="/pro" className={`${chip} bg-accent-strong text-white hover:bg-accent-press`}>Unlock</Link> : <button className={`${chip} bg-accent-strong text-white hover:bg-accent-press`} disabled={!!busy} aria-label={`Use ${t.name}`} onClick={() => start({ template: t.id })}>{busy ? 'Opening' : 'Use'}</button>}<button className={`${chip} bg-white text-ink shadow-chip hover:bg-subtle`} aria-label={`Details of ${t.name}`} onClick={onDetails ?? onOpen}>Details</button></div>
    <div className="mt-2"><p className="flex items-center gap-2 text-sm font-medium"><span className="truncate">{t.name}</span><span className={`ml-auto shrink-0 rounded px-1.5 py-0.5 text-2xs ${t.pro ? 'bg-ink text-white' : 'bg-subtle'}`}>{t.pro ? 'Premium' : 'Free'}</span></p><p className="flex items-center gap-1.5 text-xs text-muted"><span className="truncate">{t.category}</span><span className="ml-auto flex shrink-0 items-center gap-1" title="Designed for desktop and phone"><I n="monitor" size={12} /><I n="smartphone" size={12} /><span className="sr-only">Responsive</span></span></p></div></article>;
}
export const SignIn = ({ children }: { children: ReactNode }) => <div className="rounded-lg border border-line bg-raised p-6"><p className="max-w-[60ch] text-sm">{children}</p><Link href="/signin" className="btn btn-dark mt-4">Sign in</Link></div>;
