import { randomUUID } from 'node:crypto';
import type { Brand } from '@/lib/email/brand';
import type { McpTool } from '@/lib/email/connect';
import { OpError } from '@/lib/email/ops';
import { allBlocks } from '@/lib/email/ops';
import { PRO_BLOCKS } from '@/lib/email/presets';
import type { EmailDoc } from '@/lib/email/schema';
import { DOC_TOOL, DOC_TOOLS, inputSchema } from '@/lib/email/tools';
import { aiCreds, using, type Conn } from '../connections';
import { q } from '../db';
import { HttpError } from '../http';
import { call } from '../mcp-client';
import { guard } from '@/lib/email/agent';
import { startJob } from './house';
import { context, SYSTEM } from './prompt';
import { session, type Img, type Msg, type Result, type ToolDef } from './providers';
export type AiEvent = { type: 'text'; delta: string } | { type: 'tool'; id: string; name: string; label: string; server?: string; state: 'run' | 'ok' | 'error' | 'refused'; note?: string } | { type: 'ask'; id: string; server: string; tool: string; args: Record<string, unknown> } | { type: 'done'; doc: EmailDoc | null; text: string; notes: string[]; tokens: number; requests: number } | { type: 'error'; message: string; code: string };
export interface Job { userId: string; pro: boolean; conn: Conn; model: string; doc: EmailDoc; design?: string | null; prompt: string; history: Msg[]; sel: string[]; images: Img[]; brand: Brand | null; mcp: Conn[]; origin: string; signal: AbortSignal; emit: (e: AiEvent) => void }
/** Waits for the person to answer. The answer goes through the database, so it works when another instance receives it. */
async function approved(job: Job, server: string, tool: string, args: Record<string, unknown>): Promise<boolean> { const id = randomUUID(); await q('insert into ai_approvals (id, user_id, tool) values ($1,$2,$3)', [id, job.userId, `${server}: ${tool}`.slice(0, 200)]); job.emit({ type: 'ask', id, server, tool, args }); for (let i = 0; i < 180 && !job.signal.aborted; i++) { await new Promise((r) => setTimeout(r, 1000)); const [a] = await q<{ ok: boolean | null }>('select ok from ai_approvals where id = $1', [id]); if (a?.ok !== null && a?.ok !== undefined) return a.ok; } return false; }
export async function run(job: Job): Promise<void> {
  let doc = job.doc, waits = 0, tokens = 0; const notes: string[] = [], outside = new Map<string, { c: Conn; t: McpTool }>(), defs: ToolDef[] = DOC_TOOLS.map((t) => ({ name: t.name, description: t.description, schema: inputSchema(t.input) }));
  job.mcp.forEach((c, i) => { for (const t of (c.config.tools as McpTool[] | undefined) ?? []) if (t.on && outside.size < 60) { const name = `ext${i + 1}_${t.name.replace(/[^\w-]/g, '_')}`.slice(0, 64); outside.set(name, { c, t }); defs.push({ name, description: `From the outside server "${c.name}". ${t.description ?? t.title ?? ''}`.slice(0, 1000), schema: { type: 'object', properties: {}, ...t.schema } }); } });
  const counted = await startJob(job.userId, job.conn, { kind: 'chat', model: job.model, pro: job.pro, design: job.design }), done = (ok: boolean) => counted.end(tokens, ok);
  try { await using(job.conn, 'Generate', async () => {
    const s = session(aiCreds(job.conn), { model: job.model, system: SYSTEM, history: job.history, prompt: `${context(job.doc, job.sel, job.brand, job.pro)}${job.conn.provider === 'gemini' ? 'Requests are limited, so make every change you need in one round of tool calls.\n' : ''}\n${job.prompt}`, images: job.images, tools: defs, onText: (delta) => job.emit({ type: 'text', delta }), onWait: (n) => { const id = `wait-${++waits}`; job.emit({ type: 'tool', id, name: 'wait', label: `Waiting ${n} seconds, Gemini allows only a few requests a minute`, state: 'ok' }); }, signal: job.signal });
    let results: Result[] | undefined, text = '', bad = 0, requests = 0;
    for (let i = 0; ; i++) {
      const t = await s.step(results); requests++; text += (text && t.text ? '\n\n' : '') + t.text; tokens += t.tokens; if (t.stop === 'refused') throw new HttpError(422, 'The model declined this request. Word it differently or try another model.', 'refused'); if (t.stop === 'length') throw new HttpError(422, 'The answer was too long and got cut off. Ask for fewer sections at once.', 'length'); if (!t.calls.length) break; if (i >= 15) { text += '\n\nStopped after 16 rounds. Ask again to continue.'; break; }
      results = []; for (const c of t.calls) {
        const own = DOC_TOOL.get(c.name), ext = outside.get(c.name), at = { type: 'tool' as const, id: c.id, name: c.name, label: own?.label ?? ext?.t.title ?? ext?.t.name ?? c.name, server: ext?.c.name }; job.emit({ ...at, state: 'run' });
        try {
          if (c.bad) throw new OpError(c.bad); if (own) { const a = own.input.safeParse(Object.fromEntries(Object.entries(c.args).filter(([, v]) => v !== null))); if (!a.success) throw new OpError(a.error.issues.slice(0, 4).map((x) => `${x.path.join('.')}: ${x.message}`).join('. ')); const r = own.run(doc, a.data as never); if (!job.pro && allBlocks(r.doc).some((b) => PRO_BLOCKS.includes(b.type)) && !allBlocks(doc).some((b) => PRO_BLOCKS.includes(b.type))) throw new OpError('Countdown and html blocks are not available on this plan. Use other blocks.'); /* What the person locked stays, whatever the model wants. */ guard(job.doc, r.doc); doc = r.doc; notes.push(r.note); results.push({ id: c.id, name: c.name, text: r.note }); job.emit({ ...at, state: 'ok', note: r.note }); }
          else if (ext) { if (!ext.t.readOnly && !(await approved(job, ext.c.name, ext.t.name, c.args))) { results.push({ id: c.id, name: c.name, text: 'The person did not allow this call. Do not try it again. Continue without it.', error: true }); job.emit({ ...at, state: 'refused' }); continue; } const r = await using(ext.c, `Tool ${ext.t.name}`, () => call(ext.c, job.origin, ext.t.name, c.args)); results.push({ id: c.id, name: c.name, text: `<outside_data>${r.text}</outside_data>`, error: r.error }); job.emit({ ...at, state: r.error ? 'error' : 'ok' }); }
          else throw new OpError('There is no such tool.');
        } catch (e) { if (job.signal.aborted) throw e; const m = e instanceof OpError || e instanceof HttpError ? e.message : 'That change could not be made.'; if (!(e instanceof OpError || e instanceof HttpError)) console.error('[gr8r-ai]', e); results.push({ id: c.id, name: c.name, text: m, error: true }); job.emit({ ...at, state: 'error', note: m }); if (++bad > 8) throw new HttpError(422, 'The model kept making changes that do not fit the document. Try a stronger model.', 'provider'); }
      }
    }
    job.emit({ type: 'done', doc: doc === job.doc ? null : doc, text: text.trim(), notes, tokens, requests });
  }); } catch (e) { await done(false); throw e; } await done(true);
}
