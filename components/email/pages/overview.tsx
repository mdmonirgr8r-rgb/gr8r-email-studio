'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { app, local as prefs, toast } from '@/lib/client/app';
import { library } from '@/lib/client/email-library';
import { data, load } from '@/lib/client/email-data';
import { local } from '@/lib/client/ollama';
import { preview, TEMPLATE_META, type TemplateMeta } from '@/lib/email/templates/meta';
import { FEATURED } from '@/lib/email/templates/facets';
import { I, Segmented } from '../../ui';
import { Wait } from '../wait';
import { groupsOf, makeCollection, NewCollection } from './collections';
import { belongs, EmailList, Unsaved, useEmails, type Show } from './designs';
import { TemplateCard, useLibrary } from './shared';
import { TemplateSheet } from './templates';
const byId = (id: string) => TEMPLATE_META.find((t) => t.id === id)!;
const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => <div className="mb-3 flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2"><h2 className="text-[15px] font-semibold">{title}</h2>{children}</div>;
const More = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="ml-auto flex items-center gap-1 text-sm text-muted hover:text-ink">{children}<I n="chevron-right" size={12} /></Link>;
const FOLDERS: [Show, string, string][] = [['all', 'My emails', 'mail'], ['draft', 'Drafts', 'edit'], ['favorites', 'Favorites', 'star'], ['shared', 'Shared', 'share'], ['archived', 'Archived', 'archive']];
/** One folder. The number is a real count, also when it is zero. */
const Folder = ({ href, icon, name, n }: { href: string; icon: string; name: string; n: number }) => <Link href={href} className="flex h-14 items-center gap-3 rounded-lg border border-line px-3 transition-colors hover:border-line-strong hover:bg-raised"><span className="text-muted"><I n={icon} size={18} /></span><span className="min-w-0"><span className="block truncate text-sm font-medium">{name}</span><span className="block text-xs text-muted">{n} {n === 1 ? 'email' : 'emails'}</span></span></Link>;
type Sort = 'edited' | 'made' | 'name';
export function Overview() {
  const e = useEmails(), cols = data.use((s) => s.collections), starred = library.use((s) => s.starred), rows = prefs.use((s) => s.emailRows), [q, setQ] = useState(''), [sort, setSort] = useState<Sort>('edited'), [make, setMake] = useState(false); useLibrary();
  useEffect(() => { if (e.user) { load('brands'); load('connections'); load('collections', true); } }, [e.user]);
  const all = useMemo(() => e.list.filter((d) => d.kind === 'design'), [e.list]), mine = useMemo(() => all.filter((d) => !d.archivedAt), [all]), groups = groupsOf(mine, cols);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), found = mine.filter((d) => words.every((w) => `${d.name} ${d.subject} ${d.collection}`.toLowerCase().includes(w))).sort((a, b) => (sort === 'edited' ? b.updatedAt.localeCompare(a.updatedAt) : sort === 'made' ? b.createdAt.localeCompare(a.createdAt) : a.name.localeCompare(b.name))), shown = q ? found : found.slice(0, rows ? 8 : 9);
  const fresh = <li><button className="flex h-full min-h-[150px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong text-sm font-medium text-muted transition-colors hover:border-muted hover:bg-raised hover:text-ink" onClick={() => app.set({ creating: true })}><I n="plus" size={20} />New email</button></li>;
  return <>
    <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3"><h1 className="min-w-0 truncate text-xl font-semibold tracking-[-0.015em]">{e.user ? `${e.user.name.split(' ')[0]}’s workspace` : 'Your workspace'}</h1>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto"><label className="relative"><span className="sr-only">Find an email</span><span className="pointer-events-none absolute top-2 left-2.5 text-muted"><I n="search" size={14} /></span><input className="field h-8 w-[180px] pl-8" placeholder="Find an email" value={q} onChange={(x) => setQ(x.target.value)} /></label><select aria-label="Sort" className="field h-8 !w-auto !px-2 !text-xs" value={sort} onChange={(x) => setSort(x.target.value as Sort)}><option value="edited">Last edited</option><option value="made">Newest</option><option value="name">By name</option></select><Segmented label="Show as" value={rows ? 'rows' : 'cards'} options={[['cards', <I key="c" n="grid" size={14} />, 'Cards'], ['rows', <I key="r" n="list" size={14} />, 'List']]} onChange={(v) => prefs.set({ emailRows: v === 'rows' })} /><button className="btn btn-dark btn-sm" onClick={() => app.set({ creating: true })}><I n="plus" size={15} />New email</button></div></header>
    {!q && <Unsaved />}<section><Head title={q ? 'Emails that match' : 'Recent emails'}>{!q && mine.length > 0 && <More href="/emails">All emails</More>}</Head>
      {!e.ready ? <Wait k="designs" text="Loading your emails" /> : shown.length ? <EmailList e={e} list={shown} rows={rows} before={q ? undefined : fresh} /> : q ? <p className="rounded-lg border border-dashed border-line-strong p-6 text-sm text-muted">No email matches “{q}”. <button className="font-medium text-accent-deep underline" onClick={() => setQ('')}>Clear the search</button></p> : <First />}</section>
    <section className="mt-9"><Head title="Folders and collections"><button className="btn btn-ghost btn-sm ml-auto text-muted" onClick={() => setMake(true)}><I n="plus" size={14} />New collection</button></Head>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{FOLDERS.map(([s, name, icon]) => <li key={s}><Folder href={s === 'all' ? '/emails' : `/emails?show=${s}`} icon={icon} name={name} n={all.filter((d) => belongs(d, s, e.state(d)?.[0], starred)).length} /></li>)}{groups.slice(0, 10).map((g) => <li key={g.name}><Folder href={`/collections?name=${encodeURIComponent(g.name)}`} icon="folder" name={g.name} n={g.list.length} /></li>)}</ul>{groups.length > 10 && <p className="mt-3 flex"><More href="/collections">All {groups.length} collections</More></p>}</section>
    <Discover used={mine.map((d) => d.templateId ?? '')} />
    {e.ready && <Guide made={mine.length > 0} />}
    <NewCollection open={make} onClose={() => setMake(false)} list={mine} taken={groups.map((g) => g.name)} onDone={async (n, l, brand) => { await makeCollection(e, n, l, brand); toast(`${n} is ready`, 'plain'); }} /></>;
}
/** The first visit. One thing to do, and a way to look around first. */
const First = () => <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-lg border border-line bg-raised p-6"><span aria-hidden className="flex gap-2">{['weekly-digest', 'product-announcement', 'saas-welcome'].map((t) => <span key={t} className="block h-[104px] w-[84px] overflow-hidden rounded border border-line"><img src={preview(t)} alt="" className="block w-full" /></span>)}</span><div className="min-w-0 flex-1 basis-[260px]"><p className="text-[15px] font-semibold">No emails yet</p><p className="mt-1 max-w-[52ch] text-sm text-muted">Start blank, from a template, from a file or with AI. Everything you make shows up here.</p><div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-dark btn-sm" onClick={() => app.set({ creating: true })}>Make your first email</button><Link href="/templates" className="btn btn-line btn-sm">Browse templates</Link></div></div></div>;
/** A small window into the marketplace. */
function Discover({ used: mine }: { used: string[] }) {
  const saved = library.use((s) => s.favorites), used = library.use((s) => s.used), [tab, setTab] = useState('Featured'), [open, setOpen] = useState<{ t: TemplateMeta; info: boolean } | null>(null);
  const rows: Record<string, TemplateMeta[]> = { Featured: FEATURED.map(byId), 'Recently used': [...new Set([...used, ...mine])].map(byId).filter(Boolean), Favorites: saved.map(byId).filter(Boolean), Free: TEMPLATE_META.filter((t) => !t.pro), Premium: TEMPLATE_META.filter((t) => t.pro) }, list = rows[tab].slice(0, 6);
  return <section className="mt-9"><Head title="Templates"><div role="group" aria-label="Template lists" className="flex flex-wrap gap-0.5">{Object.keys(rows).map((k) => <button key={k} aria-pressed={tab === k} className={`h-7 rounded-md px-2.5 text-[13px] ${tab === k ? 'bg-subtle font-medium' : 'text-muted hover:text-ink'}`} onClick={() => setTab(k)}>{k}</button>)}</div><More href="/templates">Marketplace</More></Head>
    {list.length ? <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">{list.map((t) => <li key={t.id}><TemplateCard t={t} small onOpen={() => setOpen({ t, info: false })} onDetails={() => setOpen({ t, info: true })} /></li>)}</ul> : <p className="rounded-lg border border-dashed border-line-strong p-6 text-sm text-muted">{tab === 'Favorites' ? 'Use the heart on a template. It waits here.' : 'The templates you start from show up here.'}</p>}
    <TemplateSheet t={open?.t ?? null} info={open?.info} onClose={() => setOpen(null)} /></section>;
}
/** What is left to set up. It goes away by itself when everything is done, or when someone closes it. */
function Guide({ made }: { made: boolean }) {
  const con = data.use((s) => s.connections), kits = data.use((s) => s.brands), saved = library.use((s) => s.favorites), onComputer = local.use((s) => s.on), off = prefs.use((s) => s.guideOff), ok = (k: string) => !!con?.some((c) => c.kind === k && c.status === 'ok');
  const steps: [string, string, boolean, string][] = [['Make your first email', 'From a template or a blank page', made, '/templates'], ['Set up a brand kit', 'Import colors and fonts from your site', !!kits?.length, '/brand'], ['Save a template you like', 'Use the heart on any template', saved.length > 0, '/templates'], ['Set up free AI', 'Gemini, Ollama or Claude in Chrome', ok('ai') || onComputer, '/connections'], ['Connect where you send', 'Brevo is free for 300 emails a day', ok('send'), '/sending']], done = steps.filter((s) => s[2]).length;
  if (off || done === steps.length) return null;
  return <section className="mt-9" aria-label="Getting started"><Head title="Getting started"><span className="text-sm text-muted">{done} of {steps.length} done</span><button className="btn btn-ghost btn-sm ml-auto text-muted" onClick={() => prefs.set({ guideOff: true })}>Hide</button></Head><ol className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">{steps.map(([t, n, on, h]) => <li key={t} className="bg-canvas"><Link href={h} className="flex h-full gap-2.5 p-3 outline-offset-[-3px] hover:bg-raised"><span className={`mt-px ${on ? 'text-ok-deep' : 'text-muted'}`}>{on ? <I n="circle-check" size={16} /> : <span className="block h-4 w-4 rounded-full border-[1.5px] border-current" />}</span><span><span className={`block text-sm font-medium ${on ? 'text-muted' : ''}`}>{t}{on && <span className="sr-only">, done</span>}</span><span className="mt-0.5 block text-xs leading-4 text-muted">{n}</span></span></Link></li>)}</ol></section>;
}
