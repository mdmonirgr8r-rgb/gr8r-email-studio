'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api, app } from '@/lib/client/app';
import { data, load, type Connection } from '@/lib/client/email-data';
import { senderInfo } from '@/lib/email/connect';
import { SENDING } from '../../layout/nav-items';
import { Empty, Failed, I, PageHead } from '../../ui';
import { Wait } from '../wait';
import { Mark } from './connections';
import { SampleContacts } from './sample';
import { SignIn } from './shared';
/** The five pages about getting an email out, as tabs. */
export function SendingTabs() {
  const path = usePathname();
  return <nav aria-label="Campaigns and connections" className="mb-6 flex gap-5 overflow-x-auto border-b border-line [scrollbar-width:none]">{SENDING.map(([h, n]) => { const on = path === h; return <Link key={h} href={h} aria-current={on ? 'page' : undefined} className={`relative flex h-10 shrink-0 items-center text-sm outline-offset-[-3px] ${on ? 'font-medium text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-accent' : 'text-muted hover:text-ink'}`}>{n}</Link>; })}</nav>;
}
interface Options { audiences: { id: string; name: string; note?: string }[]; senders: { id: string; name: string; email: string }[] | null }
/** The lists of one platform, read from it when the page opens. Nothing is copied into Gr8r. */
function Lists({ c }: { c: Connection }) {
  const [o, setO] = useState<Options | null>(null), [bad, setBad] = useState(''), get = () => { setBad(''); setO(null); api<Options>(`email/connections/${c.id}/options`).then(setO, (e) => setBad((e as Error).message)); }; useEffect(get, [c.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const info = senderInfo(c.provider);
  return <section aria-label={c.name} className="rounded-lg border border-line"><header className="flex flex-wrap items-center gap-3 border-b border-line p-3"><Mark id={c.provider} /><div className="min-w-0 flex-1"><h2 className="truncate text-sm font-semibold">{c.name}</h2><p className="text-xs text-muted">{o ? `${o.audiences.length} ${o.audiences.length === 1 ? 'list' : 'lists'}, read just now` : bad ? 'Could not be read' : 'Reading the lists'}</p></div><button className="btn btn-line btn-sm" disabled={!o && !bad} onClick={get}><I n="refresh" size={14} />Refresh</button></header>
    {bad ? <div className="p-3"><Failed text={bad} onRetry={get} /></div> : !o ? <p role="status" className="p-4 text-sm text-muted">Asking {info?.name ?? c.name}</p> : o.audiences.length ? <ul className="divide-y divide-line">{o.audiences.map((a) => <li key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-sm"><span className="text-muted"><I n="users" size={15} /></span><span className="min-w-0 flex-1 truncate font-medium">{a.name}</span>{a.note && <span className="shrink-0 text-xs text-muted tabular-nums">{a.note}</span>}</li>)}</ul> : <p className="p-4 text-sm text-muted">There are no lists on this platform yet. Create one there, then refresh.</p>}</section>;
}
export function Audience() {
  const sample = app.use((s) => !!s.user?.sample); return sample ? <><SendingTabs /><SampleContacts /></> : <RealAudience />;
}
function RealAudience() {
  const user = app.use((s) => s.user), ready = app.use((s) => s.ready), all = data.use((s) => s.connections), l = all?.filter((c) => c.kind === 'send'); useEffect(() => { if (user) void load('connections'); }, [user]);
  return <><SendingTabs /><PageHead title="Audience" note="Your contacts live in the platform that sends your email, so consent and unsubscribes stay in one place. Here you see its lists and segments, and a campaign picks one of them." />
    {!ready || (user && !l) ? <Wait k="connections" /> : !user ? <SignIn>Lists come from a connected platform, and connections are kept in your account.</SignIn> : l!.length ? <div className="grid gap-4">{l!.map((c) => <Lists key={c.id} c={c} />)}</div> : <Empty icon="users" title="No platform is connected">Connect the one that holds your contacts, and its lists show up here.<span className="mt-3 block"><Link href="/sending" className="btn btn-dark btn-sm">See sending platforms</Link></span></Empty>}</>;
}
