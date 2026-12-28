'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, app, fail } from '@/lib/client/app';
import { openSoon } from '@/lib/client/email';
import { activeBrand, data, load } from '@/lib/client/email-data';
import { usedTemplate } from '@/lib/client/email-library';
import { fitWords } from '@/lib/client/fit-words';
import { applyBrand } from '@/lib/email/brand';
import type { EmailDoc } from '@/lib/email/schema';
import { preview, TEMPLATE_META } from '@/lib/email/templates/meta';
import type { Offer } from '@/lib/market';
import { I } from '../ui';
import { MailFrame } from '../market/parts';
import { Fit, useAi } from './ai';
import { useLocked } from './pages/shared';
interface Hit { id: string; made: boolean; why: string }
/** Three templates for a sentence, shown in the colors of the person who asks. */
export function FindByWords({ offers, onDetails }: { offers: Offer[]; onDetails: (id: string) => void }) {
  const ai = useAi(), router = useRouter(), user = app.use((s) => s.user), kits = data.use((s) => s.brands), shut = useLocked(), [say, setSay] = useState(''), [asked, setAsked] = useState(''), [busy, setBusy] = useState(''), [bad, setBad] = useState(''), [hits, setHits] = useState<Hit[] | null>(null), [docs, setDocs] = useState<Record<string, EmailDoc>>({});
  useEffect(() => { if (user) load('brands'); }, [user]); const brand = kits ? activeBrand()?.data ?? null : null;
  const go = async () => { setBusy('find'); setBad(''); try { const r = await api<{ list: Hit[] }>('market/find', 'POST', { say, ...(user && ai.connection ? { ai: { connection: ai.connection, model: ai.model } } : {}) }); setHits(r.list); setAsked(say.trim()); setDocs({}); for (const h of r.list) { const t = TEMPLATE_META.find((x) => x.id === h.id); if (h.made || !t || (t.pro && shut)) continue; void api<{ doc: EmailDoc }>(`email/templates/${h.id}`).then(({ doc }) => (brand ? fitWords(applyBrand(doc, brand)) : doc)).then((doc) => setDocs((d) => ({ ...d, [h.id]: doc })), () => { /* the picture stays */ }); } } catch (e) { setBad((e as Error).message); } finally { setBusy(''); } };
  const use = (id: string, name: string, bg: string) => { const doc = docs[id]; if (!doc) return; setBusy(id); usedTemplate(id); try { openSoon({ name, doc }, { name, bg: brand?.background ?? bg }); router.push('/editor/opening'); } catch (e) { fail(e); setBusy(''); } };
  return <section aria-label="Find by words" className="mb-8 rounded-lg border border-line p-4 sm:p-5"><form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (say.trim().length > 2) void go(); }}><div className="min-w-0 flex-1 basis-[240px]"><label htmlFor="f-say" className="mb-1.5 block text-sm font-semibold">Describe your email</label><input id="f-say" className="field" placeholder="Bakery, Eid offer, warm and simple" maxLength={600} value={say} onChange={(e) => setSay(e.target.value)} /></div><button className="btn btn-dark" disabled={busy === 'find' || say.trim().length < 3}>{busy === 'find' ? 'Looking' : 'Find three templates'}</button></form>{bad && <p role="alert" className="mt-3 text-sm text-bad">{bad}</p>}
    {hits && <><div className="mt-5 mb-3 flex items-baseline gap-3"><p role="status" className="flex-1 text-sm">{hits.length ? `Three for “${asked}”${brand ? `, in the colors of ${brand.name}` : ''}` : 'Nothing found'}</p><button type="button" className="text-xs text-muted underline hover:text-ink" onClick={() => setHits(null)}>Close</button></div>
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-3">{hits.map((h) => { const t = TEMPLATE_META.find((x) => x.id === h.id), o = offers.find((x) => x.id === h.id), name = t?.name ?? o?.name ?? 'Template', doc = docs[h.id], locked = !!t?.pro && shut; return <li key={h.id} className="flex min-w-0 flex-col"><div className="flex h-[340px] flex-col overflow-hidden rounded-lg">{doc ? <Fit doc={doc} /> : t ? <span className="block min-h-0 flex-1 overflow-hidden rounded-lg border border-line" style={{ background: t.bg }}><img src={preview(t.id)} alt="" className="block w-full" /></span> : <span className="block min-h-0 flex-1 overflow-hidden rounded-lg border border-line"><MailFrame path={`market/preview?id=${h.id}${brand ? '&brand' : ''}`} title={name} width="100%" height="100%" /></span>}</div><h3 className="mt-3 text-sm font-semibold">{name}</h3><p className="mt-0.5 flex-1 text-xs leading-5 text-muted">{h.why}</p>
        {h.made ? <Link className="btn btn-dark btn-sm mt-3" href={`/market/${h.id}`}>Look at it<span className="sr-only">: {name}</span></Link> : locked ? <button type="button" className="btn btn-line btn-sm mt-3" onClick={() => onDetails(h.id)}>Comes with Pro<span className="sr-only">: {name}</span></button> : <button type="button" className="btn btn-dark btn-sm mt-3" disabled={!doc || !!busy} onClick={() => use(h.id, name, t!.bg)}>{busy === h.id ? 'Opening' : 'Start with this one'}<span className="sr-only">: {name}</span></button>}</li>; })}</ul>
      {!brand && hits.length > 0 && <p className="hint mt-4 flex items-center gap-1.5"><I n="palette" size={13} /><span>With a <Link className="underline" href="/brand">brand kit</Link> you see them in your own colors.</span></p>}</>}</section>;
}
