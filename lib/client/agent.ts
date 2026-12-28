'use client';
import { sure } from '@/components/confirm';
import { api, app, ApiError, fail, toast, withAccount } from './app';
import { read } from './ai';
import { createStore } from './store';
import { commit, ed, endStep, undo } from './email';
import { activeBrand, load } from './email-data';
import { blanksIn, branded, JOBS, lineOf, repair, verdicts, YOURS, type JobId, type JobIn, type Verdict } from '@/lib/email/agent';
import { changedSections, merge, same } from '@/lib/email/merge';
import { find, patch } from '@/lib/email/ops';
import { validate } from '@/lib/email/validate';
import type { EmailDoc } from '@/lib/email/schema';
import type { EditEvent } from '@/lib/server/ai/edit';
import type { usageOf } from '@/lib/server/ai/house';
/** The name of the assistant that comes with an account, where a connection has its id. */
export const HOUSE = 'house';
export interface Step { id: string; label: string; state: 'run' | 'ok' | 'error' }
/** One version that the assistant works on. */
export interface Run { name: string; doc: EmailDoc | null; plan: string[]; steps: Step[]; checks: Verdict[]; text: string; blanks: string[]; error: string; code: string; live: boolean }
export const agent = createStore({ open: false, job: 'ask' as JobId, input: {} as JobIn, groups: [] as string[], sel: [] as string[], /** The email as it was when the work began. */ base: null as EmailDoc | null, runs: [] as Run[], pick: 0, /** Five versions of a line. */ options: [] as string[], /** What only the sender can settle. */ yours: [] as string[], live: false, /** Done without a model. */ exact: false, connection: '', model: '' });
/** What is left of the jobs of this month. */
export const usage = createStore({ at: 0, v: null as Awaited<ReturnType<typeof usageOf>> | null, error: '' });
export async function loadUsage(force = false) { if (!app.get().user || (!force && Date.now() - usage.get().at < 60e3)) return; usage.set({ at: Date.now() }); try { usage.set({ v: await api<NonNullable<ReturnType<typeof usage.get>['v']>>('email/ai/usage'), error: '' }); } catch (e) { usage.set({ at: 0, error: (e as Error).message }); } }
let stop: AbortController | null = null, turn = 0; const blank = (name: string): Run => ({ name, doc: null, plan: [], steps: [], checks: [], text: '', blanks: [], error: '', code: '', live: true });
const put = (i: number, f: (r: Run) => Partial<Run>) => agent.set((s) => ({ runs: s.runs.map((r, k) => (k === i ? { ...r, ...f(r) } : r)) }));
export function close() { turn++; stop?.abort(); stop = null; agent.set({ open: false, live: false, runs: [], base: null, options: [] }); }
const uuid = (s?: string) => (s && /^[\da-f-]{36}$/.test(s) ? s : null);
/** Findings that need a model, and those that only the sender can settle. */
export function open(d: EmailDoc) { const l = validate(d); return { all: l.filter((i) => i.level !== 'tip' || i.auto), auto: l.filter((i) => i.auto), ai: l.filter((i) => i.level !== 'tip' && !i.auto && !YOURS.test(i.text)), yours: l.filter((i) => i.level !== 'tip' && YOURS.test(i.text)) }; }
async function one(i: number, doc: EmailDoc, extra: JobIn, my: number) {
  const s = agent.get(), signal = stop!.signal; try { await read<EditEvent>('/api/email/ai/edit', { doc, design: uuid(ed.get().design?.id), job: s.job, connection: s.connection, model: s.model, sel: s.sel, ...s.input, ...extra }, signal, (e) => { if (my !== turn) return; if (e.type === 'plan') put(i, () => ({ plan: e.lines })); else if (e.type === 'step') put(i, (r) => { const at = r.steps.findIndex((x) => x.id === e.id), st = { id: e.id, label: e.label, state: e.state }; return { steps: at < 0 ? [...r.steps, st] : r.steps.map((x, k) => (k === at ? st : x)) }; }); else if (e.type === 'options') agent.set({ options: e.options }); else if (e.type === 'done') put(i, () => ({ doc: e.doc, text: e.text, blanks: e.blanks, checks: e.checks, live: false })); }); }
  catch (e) { if (my === turn) put(i, () => ({ live: false, error: signal.aborted ? 'Stopped.' : (e as Error).message, code: e instanceof ApiError ? e.code : '' })); }
}
/** Starts a job. The email on the canvas stays as it is until the person keeps a version. */
export async function start(job: JobId, o: { input?: JobIn; groups?: string[]; sel?: string[]; connection: string; model: string }) {
  const doc = ed.get().doc, sel = o.sel ?? ed.get().sel; if (!doc?.sections.length) { toast('The email is still empty.', 'plain'); return; }
  const go = async () => {
    const base = ed.get().doc!, my = ++turn; stop?.abort(); stop = new AbortController(); const names = job === 'redesign' ? ['Option 1', 'Option 2', 'Option 3'] : job === 'segments' ? o.groups! : ['After'], first = { open: true, job, input: o.input ?? {}, groups: o.groups ?? [], sel: job === 'checks' || job === 'subjects' || job === 'segments' ? [] : sel, base, pick: 0, options: [], yours: [], exact: false, live: true, connection: o.connection, model: o.model, runs: names.map(blank) }; endStep();
    const local = (d: EmailDoc, text: string, yours: string[] = []) => agent.set({ ...first, exact: true, live: false, yours, runs: [{ ...blank('After'), doc: same(d, base) ? null : d, text, checks: verdicts(base, d), blanks: blanksIn(base, d), live: false }] });
    if (job === 'brand') { load('brands'); const k = activeBrand()?.data; if (!k) return; const f = sel.length === 1 ? find(base, sel[0]) : null; local(branded(base, k, f && !f.block && !f.col ? f.section.id : undefined), `Colors, fonts, logo and footer now come from ${k.name}. Your words stay.`); return; }
    let doc = base, extra: JobIn = {}; if (job === 'checks') { const was = open(base); doc = repair(base); const left = open(doc), yours = left.yours.map((i) => i.text); if (!left.ai.length || !o.connection) { local(doc, was.all.length ? '' : 'Every check is fine already.', [...yours, ...(o.connection ? [] : left.ai.map((i) => i.text))]); return; } agent.set({ ...first, yours }); extra = { ask: left.ai.slice(0, 24).map((i) => `- ${i.id ? `${i.id}: ` : ''}${i.text} ${i.fix ?? ''}`).join('\n') }; } else agent.set(first);
    await Promise.all(names.map((n, i) => one(i, doc, { ...extra, ...(job === 'redesign' ? { version: i } : job === 'segments' ? { group: n } : {}) }, my))); if (my !== turn) return;
    /* What needed no model is worth showing even when the model fails. */
    if (job === 'checks' && !agent.get().runs[0].doc && !same(doc, base)) put(0, (r) => ({ doc, checks: verdicts(base, doc), text: r.error ? `The repairs without AI are done. The rest is not: ${r.error}` : r.text, error: '' }));
    agent.set((s) => ({ live: false, pick: Math.max(0, s.runs.findIndex((r) => r.doc)) })); void loadUsage(true);
  };
  if (job === 'brand' || (job === 'checks' && !o.connection)) return go(); withAccount('The assistant works for an account.', () => void go());
}
/** The same job once more, with a note on what was not taken. */
export function again() { const s = agent.get(), r = s.runs[s.pick], said = s.options.length ? s.options.join(' / ') : r?.doc && s.base ? changedSections(s.base, r.doc).map((id) => JSON.stringify(r.doc!.sections.find((x) => x.id === id) ?? '')).join(' ').slice(0, 1200) : ''; void start(s.job, { input: { ...s.input, ...(said ? { again: said } : {}) }, groups: s.groups, sel: s.sel, connection: s.connection, model: s.model }); }
/** The email with one of the five versions in it. */
export function withOption(i: number): EmailDoc | null { const s = agent.get(), t = s.options[i]; if (!s.base || t === undefined) return null; if (s.job === 'subjects') return { ...s.base, subject: t }; const l = lineOf(s.base, s.sel); if (!l) return null; const esc = t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); return patch(s.base, l.id, l.type === 'button' ? { label: t } : { html: esc }); }
/** Puts a version on the canvas, as one step. What somebody changed in the meantime stays, as long as it is another section. */
export async function keep(doc: EmailDoc | null) {
  const { base, sel } = agent.get(), now = ed.get().doc; if (!doc || !base || !now) return; let out: EmailDoc | null = now === base ? doc : merge(base, now, doc); if (!out) { if (!(await sure({ title: 'Replace the newer changes?', text: 'The same section was changed while the assistant worked. This version replaces those changes. Undo brings them back.', action: 'Use this version' }))) return; out = doc; }
  endStep(); const had = JSON.stringify(now), f = changedSections(now, out); commit(out, { sel: sel.filter((i) => find(out!, i)), fresh: f.slice(0, 12) }); endStep(); const kept = JSON.stringify(ed.get().doc) !== had; close(); if (kept) toast('Kept on the canvas', 'ok', { label: 'Undo', run: undo });
}
/** Three groups, three emails. The one that is open stays as it is. */
export async function keepAll() {
  const s = agent.get(), d = ed.get().design, l = s.runs.filter((r) => r.doc); if (!l.length || !d) return; try { for (const r of l) await api('email/designs', 'POST', { name: `${d.name}, ${r.name}`.slice(0, 120), doc: r.doc }); close(); load('designs', true); toast(l.length === 1 ? 'One new email made' : `${l.length} new emails made`, 'ok', { label: 'See them', href: '/emails' }); } catch (e) { fail(e); }
}
export const titleOf = (job: JobId, i: JobIn) => (job === 'ask' ? i.ask!.slice(0, 80) : job === 'translate' ? `Translate into ${i.lang}` : ['shorter', 'clearer', 'stronger'].includes(job) ? `Make it ${JOBS[job].name.toLowerCase()}` : JOBS[job].name);
