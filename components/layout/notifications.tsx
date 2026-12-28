'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, app, local } from '@/lib/client/app';
import { ago, data, load } from '@/lib/client/email-data';
import { drafts, onlyHere } from '@/lib/client/email';
import type { Work } from '@/lib/client/recovery';
import { I, Popover } from '../ui';
interface Note { id: string; icon: string; tone: string; title: string; text: string; href: string; at: string }
/** What needs attention, read from real states: campaigns, connections and work that never reached the account. Nothing is made up to fill the list. */
function useNotes(): Note[] {
  const user = app.use((s) => s.user), ready = app.use((s) => s.ready), storage = app.use((s) => s.storage), temporary = app.use((s) => s.temporary), camp = data.use((s) => s.campaigns), cons = data.use((s) => s.connections), [work, setWork] = useState<Work[]>([]), [mine, setMine] = useState(0), [told, setTold] = useState<{ id: string; body: string; design: string | null; team: string | null; readAt: string | null; createdAt: string }[]>([]);
  useEffect(() => { if (!user || temporary) return; const get = () => { if (document.visibilityState === 'visible') api<{ notes: typeof told }>('team/notes').then((r) => setTold(r.notes), () => { /* next time */ }); }; get(); const t = setInterval(get, 60000); return () => clearInterval(t); }, [user, temporary]);
  useEffect(() => { if (!ready) return; if (user) { void load('campaigns'); void load('connections'); void onlyHere(user.id).then((l) => setWork(l.filter((w) => Date.now() - w.at > 5000))); } setMine(user ? 0 : drafts().length); }, [ready, user]);
  return useMemo(() => {
    const l: Note[] = [];
    for (const n of told) l.push({ id: n.id, icon: 'message', tone: 'text-muted', title: n.body, text: '', href: !n.design ? '/creator' : n.team && n.team !== user?.team?.id ? `/team/go?team=${n.team}&to=${encodeURIComponent(`/editor/${n.design}`)}` : `/editor/${n.design}`, at: n.createdAt });
    for (const c of camp ?? []) { if (c.status === 'draft') continue; const [icon, tone, title] = c.status === 'failed' ? ['alert-triangle', 'text-bad', `${c.name} was not sent`] : c.status === 'sent' ? ['circle-check', 'text-ok-deep', `${c.name} was sent`] : c.status === 'scheduled' ? ['clock', 'text-muted', `${c.name} is scheduled`] : ['send', 'text-muted', `${c.name} is going out`]; l.push({ id: c.id, icon, tone, title, text: c.message, href: `/campaigns/${c.id}`, at: c.updatedAt }); }
    for (const c of cons ?? []) if (c.status === 'error') l.push({ id: c.id, icon: 'plug', tone: 'text-bad', title: `${c.name} has a problem`, text: c.message, href: c.kind === 'send' ? '/sending' : '/connections', at: c.checkedAt ?? '' });
    for (const w of user ? work : []) l.push({ id: w.id, icon: 'history', tone: 'text-warn', title: w.saved === undefined ? `Changes to ${w.name} are only in this browser` : `${w.name} is only in this browser`, text: w.saved === undefined ? 'Saving did not go through. Open Emails to keep them.' : 'The server lost it. Open Emails to restore it.', href: '/emails', at: new Date(w.at).toISOString() });
    if (mine) l.push({ id: 'drafts', icon: 'info', tone: 'text-muted', title: `${mine === 1 ? '1 draft is' : `${mine} drafts are`} only in this browser`, text: storage ? 'Sign in and they move to your account.' : 'They stay here, because this server has no database.', href: storage ? '/signin' : '/emails', at: '' });
    return l.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
  }, [camp, cons, work, mine, user, storage, told]);
}
export function Notifications() {
  const list = useNotes(), seen = local.use((s) => s.seen), fresh = list.filter((n) => n.at && Date.parse(n.at) > seen).length;
  return <Popover label={fresh ? `Notifications, ${fresh} new` : 'Notifications'} width={336} triggerClass="btn btn-ghost btn-icon" trigger={<span className="relative grid"><I n="bell" size={17} />{fresh > 0 && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-accent ring-2 ring-canvas" />}</span>}>{(done) => <List list={list} done={done} />}</Popover>;
}
function List({ list, done }: { list: Note[]; done: () => void }) {
  useEffect(() => () => local.set({ seen: Date.now() }), []);
  return <div className="-m-1.5"><h2 className="px-2 pt-1 pb-2 text-sm font-semibold">Notifications</h2>{list.length ? <ul>{list.map((n) => <li key={n.id}><Link href={n.href} onClick={done} className="flex gap-2.5 rounded-md p-2 hover:bg-subtle"><span className={`mt-0.5 ${n.tone}`}><I n={n.icon} size={15} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium break-words">{n.title}</span>{n.text && <span className="block text-xs leading-4 text-muted">{n.text}</span>}{n.at && <span className="block text-xs text-muted">{ago(n.at)}</span>}</span></Link></li>)}</ul> : <p className="px-2 pb-3 text-sm text-muted">Nothing needs you. Campaign results, connection problems and unsaved work show up here.</p>}</div>;
}
