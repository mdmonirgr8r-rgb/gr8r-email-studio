'use client';
import { useMemo, useState } from 'react';
import { api, app, fail, toast } from '@/lib/client/app';
import { ed, live, saveNow } from '@/lib/client/email';
import { ago } from '@/lib/client/email-data';
import { createStore } from '@/lib/client/store';
import { approves, edits } from '@/lib/teams';
import { find } from '@/lib/email/ops';
import { Avatar } from '../layout/top-bar';
import { I, Modal, Popover } from '../ui';
/** Marks the sections that others are in, on every canvas at once. They cannot be clicked until that person is somewhere else. */
export function LiveMarks() {
  const l = live.use((s) => s.people), doc = ed.use((s) => s.doc), at = l.filter((p) => p.node && doc && find(doc, p.node)); if (!at.length) return null;
  return <><style>{at.map((p) => `.em-node[data-node="${CSS.escape(p.node)}"]{outline:2px solid var(--color-accent-strong);outline-offset:-2px;pointer-events:none;position:relative}.em-node[data-node="${CSS.escape(p.node)}"]::after{content:${JSON.stringify(`${p.name.slice(0, 40)} is here`).replace(/</g, '\\3c ')};position:absolute;top:0;left:0;z-index:5;padding:2px 7px;background:var(--color-accent-strong);color:#fff;font:500 11px/16px var(--font-geist-sans),sans-serif}`).join('')}</style><p role="status" className="sr-only">{at.map((p) => `${p.name} is working on a section.`).join(' ')}</p></>;
}
/** The faces of everyone who has this email open now. */
export function LivePeople() {
  const l = live.use((s) => s.people), doc = ed.use((s) => s.doc)!; if (!l.length) return null; const where = (n: string) => { const f = n ? find(doc, n) : null; return f ? `In ${f.section.name || `section ${f.si + 1}`}` : 'Looking at it'; };
  return <Popover label={`${l.length} ${l.length === 1 ? 'person is' : 'people are'} here`} width={240} triggerClass="flex h-8 items-center rounded-full px-1 hover:bg-subtle" trigger={<span className="flex -space-x-1.5">{l.slice(0, 3).map((p) => <span key={p.id} className="rounded-full ring-2 ring-accent-strong"><Avatar name={p.name} size={22} /></span>)}</span>}>{() => <><p className="text-xs font-semibold">Here now</p><ul className="mt-2 grid gap-2">{l.map((p) => <li key={p.id} className="flex items-center gap-2.5 text-sm"><Avatar name={p.name} size={24} /><span className="min-w-0 flex-1"><span className="block truncate">{p.name}</span><span className="block text-xs text-muted">{where(p.node)}</span></span></li>)}</ul></>}</Popover>;
}
export interface Decision { id: string; rev: number; author: string; decision: 'requested' | 'approved' | 'changes'; note: string; createdAt: string }
interface Got { rev: number; decisions: Decision[] }
export const verdicts = createStore({ design: '', got: null as Got | null });
export const loadVerdicts = (design: string) => { if (verdicts.get().design !== design) verdicts.set({ design, got: null }); return api<Got>(`email/decision?design=${design}`).then((got) => { if (verdicts.get().design === design) verdicts.set({ got }); }, () => { /* the comments still work */ }); };
const SAY = { requested: ['clock', 'text-muted', 'asked for a review'], approved: ['circle-check', 'text-ok-deep', 'approved this version'], changes: ['alert-triangle', 'text-warn', 'asked for changes'] } as const;
/** Where the review stands, for exactly this version. */
export function Standing({ got, rev }: { got: Got; rev: number }) { const d = got.decisions[0]; if (!d) return <p className="text-xs text-muted">Nobody has reviewed this email yet.</p>; const old = d.decision === 'approved' && d.rev !== rev, [ic, tone, say] = SAY[d.decision]; return <div className="flex items-start gap-2 text-xs"><span className={`mt-0.5 ${old ? 'text-warn' : tone}`}><I n={old ? 'alert-triangle' : ic} size={14} /></span><span className="min-w-0 flex-1"><b className="font-semibold">{d.author}</b> {old ? 'approved an earlier version. It was changed since, so it needs a new approval.' : say}<span className="text-muted">, {ago(d.createdAt)}</span>{d.note && <span className="mt-1 block whitespace-pre-wrap">{d.note}</span>}</span></div>; }
/** Approve or ask for changes. The reason is required where somebody has to act on it. */
export function Verdict({ onSend }: { onSend: (d: 'approved' | 'changes', note: string) => Promise<unknown> }) {
  const [ask, setAsk] = useState(false), [note, setNote] = useState(''), [busy, setBusy] = useState(false), go = async (d: 'approved' | 'changes') => { setBusy(true); try { await onSend(d, d === 'changes' ? note : ''); setAsk(false); setNote(''); toast(d === 'approved' ? 'Approved' : 'Sent back with your note'); } catch (e) { fail(e); } finally { setBusy(false); } };
  return <><div className="mt-2.5 flex gap-2"><button className="btn btn-dark btn-sm flex-1" disabled={busy} onClick={() => void go('approved')}>Approve</button><button className="btn btn-line btn-sm flex-1" disabled={busy} onClick={() => setAsk(true)}>Request changes</button></div><Modal open={ask} onClose={() => setAsk(false)} title="Request changes">{ask && <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void go('changes'); }}><div><label htmlFor="v-note" className="label">What has to change</label><textarea id="v-note" autoFocus rows={4} maxLength={2000} className="field" value={note} onChange={(e) => setNote(e.target.value)} /></div><button className="btn btn-dark" disabled={busy || note.trim().length < 3}>Send it back</button></form>}</Modal></>;
}
/** The review of a team, above the comments in the editor. */
export function ReviewBox() {
  const team = app.use((s) => s.user?.team), d = ed.use((s) => s.design)!, got = verdicts.use((s) => s.got), [busy, setBusy] = useState(false), last = useMemo(() => got?.decisions[0], [got]); if (!team || !got) return null;
  const send = async (decision: Decision['decision'], note = '') => { if (!(await saveNow())) throw new Error('The email is not saved yet. See the message at the top.'); verdicts.set({ got: await api<Got>('email/decision', 'POST', { design: d.id, rev: ed.get().design!.rev, decision, note }) }); };
  return <section aria-label="Review" className="border-b border-line p-3 select-text"><Standing got={got} rev={d.rev} />{approves(team.role) && !(last?.decision === 'approved' && last.rev === d.rev) && <Verdict onSend={send} />}{edits(team.role) && !(last?.decision === 'requested' && last.rev === d.rev) && !(last?.decision === 'approved' && last.rev === d.rev) && <button className="btn btn-ghost btn-sm mt-1.5 w-full" disabled={busy} onClick={() => { setBusy(true); send('requested').then(() => toast('Approvers were told'), fail).finally(() => setBusy(false)); }}>Ask for a review</button>}</section>;
}
