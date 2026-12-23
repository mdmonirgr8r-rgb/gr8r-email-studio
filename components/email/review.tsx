'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/client/app';
import { ago } from '@/lib/client/email-data';
import { Logo } from '../layout/sidebar';
import { Segmented } from '../ui';
interface Note { id: string; author: string; body: string; done: boolean; createdAt: string }
/** What a reviewer sees: the finished email, view only, and the comments. */
export function Review({ token, name }: { token: string; name: string }) {
  const [l, setL] = useState<Note[] | null>(null), [me, setMe] = useState<string | null>(null), [text, setText] = useState(''), [w, setW] = useState<'d' | 'm'>('d'), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { api<{ comments: Note[]; me: string | null }>(`email/review/${token}`).then((r) => { setL(r.comments); setMe(r.me); }, (e) => setErr((e as Error).message)); }, [token]);
  const post = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(''); try { const { comment } = await api<{ comment: Note }>(`email/review/${token}`, 'POST', { body: text }); setL([...(l ?? []), comment]); setText(''); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  return <div className="flex min-h-dvh flex-col lg:h-dvh"><header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4"><Link href="/" aria-label="Gr8r Email Studio home"><Logo /></Link><h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</h1><Segmented label="Screen size" value={w} options={[['d', 'Desktop'], ['m', 'Phone']]} onChange={setW} /></header>
    <main className="flex min-h-0 flex-1 flex-col lg:flex-row"><div className="flex h-[70dvh] justify-center bg-subtle p-3 lg:h-auto lg:flex-1 lg:p-6"><iframe title={`Email: ${name}`} src={`/e/${token}`} className="h-full rounded-lg border border-line bg-white transition-[width] duration-200" style={{ width: w === 'm' ? 375 : '100%', maxWidth: '100%' }} /></div>
      <aside aria-label="Comments" className="flex min-h-0 flex-col border-t border-line lg:w-[340px] lg:border-t-0 lg:border-l"><h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Comments</h2><div className="min-h-[80px] flex-1 overflow-y-auto p-4">{!l ? <p className="text-sm text-muted">{err ? '' : 'Loading'}</p> : !l.length ? <p className="text-sm text-muted">No comments yet.</p> : <ul className="grid gap-4">{l.map((c) => <li key={c.id} className="text-sm"><p className="flex items-baseline gap-2"><span className="font-semibold">{c.author}</span><span className="text-xs text-muted">{ago(c.createdAt)}{c.done ? ', resolved' : ''}</span></p><p className="mt-0.5 leading-6 whitespace-pre-wrap">{c.body}</p></li>)}</ul>}</div>{err && <p role="alert" className="px-4 pb-2 text-sm text-bad">{err}</p>}
        {l && (me ? <form className="border-t border-line p-4" onSubmit={post}><label className="label" htmlFor="rv">Comment as {me}</label><textarea id="rv" rows={3} maxLength={2000} className="field" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn btn-dark mt-2 w-full" disabled={busy || !text.trim()}>Comment</button></form> : <div className="border-t border-line p-4 text-sm"><p>Sign in with a free account to comment.</p><Link className="btn btn-dark mt-3" href={`/signin?next=${encodeURIComponent(`/e/${token}/review`)}`}>Sign in</Link></div>)}</aside></main></div>;
}
