'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { app, useOffered } from '@/lib/client/app';
import { drafts, type DesignMeta } from '@/lib/client/email';
import { ago, data, load } from '@/lib/client/email-data';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
import { I, PageHead } from '../../ui';
import { DesignThumb, TemplateCard, useStart } from './shared';
import { TemplateSheet } from './templates';
const PICKS = ['weekly-digest', 'product-announcement', 'order-confirmation', 'saas-welcome', 'minimal-welcome'];
export function useRecent(n: number) { const user = app.use((s) => s.user), ready = app.use((s) => s.ready), l = data.use((s) => s.designs), [loc, setLoc] = useState<DesignMeta[]>([]); useEffect(() => { if (ready) { setLoc(drafts()); if (user) load('designs', true); } }, [ready, user]); return [...loc, ...(l ?? [])].filter((d) => d.kind === 'design').slice(0, n); }
export const Recent = ({ list }: { list: DesignMeta[] }) => <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{list.map((d) => <li key={d.id}><Link href={`/editor/${d.id}`} className="block"><span className="block overflow-hidden rounded-lg border border-line hover:border-line-strong"><DesignThumb d={d} /></span><span className="mt-2 block truncate text-sm font-medium">{d.name}</span><span className="block text-xs text-muted">{d.local ? 'In this browser' : `Edited ${ago(d.updatedAt)}`}</span></Link></li>)}</ul>;
export function EditorStart() {
  const offered = useOffered(), recent = useRecent(5), { busy, start } = useStart(), [open, setOpen] = useState<(typeof TEMPLATE_META)[number] | null>(null);
  return <><PageHead title="Email editor" note="Open something you were working on, or begin with an empty page."><button className="btn btn-dark" disabled={!!busy} onClick={() => start({})}><I n="plus" size={15} />{busy ? 'Opening' : 'Blank email'}</button></PageHead>
    {recent.length > 0 && <section className="mb-10"><h2 className="mb-3 text-base font-semibold">Pick up where you left off</h2><Recent list={recent} /></section>}
    <section><div className="mb-3 flex items-baseline justify-between"><h2 className="text-base font-semibold">Start from a free template</h2><Link href="/app/templates" className="text-sm font-medium text-accent-deep hover:underline">All templates</Link></div><ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{PICKS.map((p) => TEMPLATE_META.find((t) => t.id === p)!).filter(offered).map((t) => <li key={t.id}><TemplateCard t={t} onOpen={() => setOpen(t)} /></li>)}</ul></section><TemplateSheet t={open} onClose={() => setOpen(null)} /></>;
}
