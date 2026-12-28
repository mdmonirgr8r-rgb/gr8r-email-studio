'use client';
import { sure } from '@/components/confirm';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, app, fail, toast } from '@/lib/client/app';
import { ago, data, load, removeItem, saveBlock, type SavedBlock } from '@/lib/client/email-data';
import { linked } from '@/lib/email/ops';
import { blankDoc } from '@/lib/email/schema';
import { Empty, Failed, I, PageHead, Popover } from '../../ui';
import { Ask } from '../dialogs';
import { Mini } from '../panels';
import { Wait } from '../wait';
import { SignIn, useStart } from './shared';
interface Use { id: string; name: string }
/** Emails that follow a block, asked from the server when someone wants to know. */
function Uses({ b }: { b: SavedBlock }) { const [l, setL] = useState<Use[] | null>(null), [bad, setBad] = useState(''), get = () => { setBad(''); api<{ uses: Use[] }>(`email/blocks?used=${b.id}`).then((r) => setL(r.uses), (e) => setBad((e as Error).message)); }; return <details className="mt-1 text-xs" onToggle={(e) => e.currentTarget.open && !l && get()}><summary className="cursor-pointer text-muted">Where it is linked</summary><div className="mt-1.5">{bad ? <Failed text={bad} onRetry={get} /> : !l ? <p role="status" className="text-muted">Loading</p> : !l.length ? <p className="text-muted">No email follows it. Copies that are not linked are not listed.</p> : <ul className="grid gap-1">{l.map((u) => <li key={u.id}><Link className="underline" href={`/editor/${u.id}`}>{u.name}</Link></li>)}</ul>}</div></details>; }
export function Blocks() {
  const user = app.use((s) => s.user), ready = app.use((s) => s.ready), l = data.use((s) => s.blocks), [ask, setAsk] = useState<SavedBlock | null>(null), { busy, start } = useStart(); useEffect(() => { if (user) load('blocks', true); }, [user]);
  const remove = async (b: SavedBlock) => { try { const { uses } = await api<{ uses: Use[] }>(`email/blocks?used=${b.id}`); if (!(await sure({ title: `Delete “${b.name}”?`, text: uses.length ? `${uses.length} ${uses.length === 1 ? 'email keeps its copy and stops' : 'emails keep their copies and stop'} following it.` : 'Emails that use it keep their copy.', action: 'Delete', bad: true }))) return; await removeItem('blocks', b.id, 'Block deleted'); } catch (e) { fail(e); } };
  return <><PageHead title="Saved blocks" note="Headers, footers and sections you use again and again. A linked block changes in every email at once." />{!ready ? null : !user ? <SignIn>Saved blocks live in your account, so they are there in every email and on every device.</SignIn> : !l ? <Wait k="blocks" /> : !l.length ? <Empty icon="bookmark" title="No saved blocks yet">Right click a section in the editor and choose Save as block. To change one later, change it in any linked email and choose Update everywhere.</Empty> :
    <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">{l.map((b) => <li key={b.id} className="min-w-0"><Mini sections={b.data} w={340} max={260} /><div className="mt-2 flex items-center gap-1"><p className="min-w-0 flex-1 truncate text-sm font-medium">{b.name}</p><Popover label={`Actions for ${b.name}`} trigger={<I n="more" size={15} />} triggerClass="btn btn-ghost btn-icon" width={196}>{(done) => <div className="-m-1.5 grid text-sm">{([['Use in new email', () => start({ name: b.name, doc: { ...blankDoc(), sections: linked(b.data, b.id, b.rev) } })], ['Rename', () => setAsk(b)], ['Duplicate', () => saveBlock(`${b.name} copy`.slice(0, 120), b.data).catch(fail)], ['Delete', () => remove(b)]] as const).map(([t, f]) => <button key={t} disabled={!!busy} className={`h-9 rounded-md px-2 text-left hover:bg-subtle ${t === 'Delete' ? 'text-bad' : ''}`} onClick={() => { done(); void f(); }}>{t}</button>)}</div>}</Popover></div><p className="text-xs text-muted">Changed {ago(b.updatedAt)}</p><Uses b={b} /></li>)}</ul>}
    <Ask open={!!ask} onClose={() => setAsk(null)} title="Rename block" label="Name" action="Rename" value={ask?.name} onDone={async (name) => { await api('email/blocks', 'PATCH', { id: ask!.id, name }); data.set((s) => ({ blocks: s.blocks?.map((x) => (x.id === ask!.id ? { ...x, name } : x)) ?? null })); toast('Renamed', 'plain'); }} /></>;
}
