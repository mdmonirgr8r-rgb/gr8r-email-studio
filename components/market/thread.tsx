'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, fail } from '@/lib/client/app';
import { ago } from '@/lib/client/email-data';
interface Note { id: string; staff: boolean; body: string; createdAt: string }
/** What a reviewer and a creator write to each other about one submission. Both sides use the same box. */
export function Thread({ read, write, id, staff }: { /** Where the messages come from. */ read: string; write: string; id: string; staff: boolean }) {
  const [l, setL] = useState<Note[] | null>(null), [text, setText] = useState(''), [busy, setBusy] = useState(false), get = useCallback(() => api<{ notes: Note[] }>(`${read}?submission=${id}`).then((r) => setL(r.notes), fail), [read, id]); useEffect(() => { void get(); }, [get]);
  return <section aria-label="Messages" className="grid gap-3">{!l ? <p role="status" className="text-sm text-muted">Loading</p> : l.length > 0 && <ul className="grid gap-3 text-sm">{l.map((n) => <li key={n.id} className={n.staff === staff ? 'pl-6' : 'pr-6'}><span className="block text-xs text-muted">{n.staff === staff ? 'You' : n.staff ? 'Reviewer' : 'Creator'}, {ago(n.createdAt)}</span><span className={`mt-1 block rounded-lg px-3 py-2 break-words whitespace-pre-wrap ${n.staff === staff ? 'bg-subtle' : 'border border-line'}`}>{n.body}</span></li>)}</ul>}
    <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await api(write, 'POST', { submission: id, body: text }); setText(''); await get(); } catch (x) { fail(x); } finally { setBusy(false); } }}><label htmlFor={`th-${id}`} className="label">{staff ? 'Write to the creator' : 'Write to the reviewer'}</label><textarea id={`th-${id}`} rows={2} maxLength={2000} className="field" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn btn-line btn-sm mt-2" disabled={busy || text.trim().length < 2}>{busy ? 'Sending' : 'Send message'}</button></form></section>;
}
