import { z } from 'zod';
import { body, HttpError, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { docSchema } from '@/lib/server/email';
import { aiConn, HOUSE, modelOf } from '@/lib/server/ai/house';
import { editEmail, type EditEvent } from '@/lib/server/ai/edit';
import { JOBS, LANGUAGES, type JobId } from '@/lib/email/agent';
import type { Brand } from '@/lib/email/brand';
export const maxDuration = 300;
const input = z.object({ doc: docSchema, design: z.uuid().nullish(), job: z.enum(Object.keys(JOBS).filter((k) => k !== 'brand') as [JobId, ...JobId[]]), connection: z.union([z.uuid(), z.literal(HOUSE)]), model: z.string().max(200).default(''), sel: z.array(z.string().max(40)).max(100).default([]), ask: z.string().trim().max(4000).optional(), lang: z.enum(LANGUAGES).optional(), group: z.string().trim().max(120).optional(), version: z.number().int().min(0).max(5).optional(), again: z.string().max(2000).optional() });
/** One job of the assistant on a layer or on the email. Streams what it does and ends with its version. Nothing is saved here: the person keeps it or not. */
export const POST = route(async (req) => {
  const u = await requireUser(); limit(`ai:${u.id}`, 60, 600e3); const b = await body(req, input), conn = await aiConn(u, b.connection); if (b.job === 'ask' && !b.ask) throw new HttpError(400, 'Write what should change.', 'invalid'); if (!b.doc.sections.length) throw new HttpError(400, 'The email is still empty.', 'invalid');
  const brand = (await q<{ data: Brand }>('select data from email_brands where user_id = $1 and active', [u.id]))[0]?.data ?? null, enc = new TextEncoder(), stop = new AbortController(); req.signal.addEventListener('abort', () => stop.abort());
  const stream = new ReadableStream({ async start(ctl) { const emit = (e: EditEvent | { type: 'ping' }) => { try { ctl.enqueue(enc.encode(JSON.stringify(e) + '\n')); } catch { stop.abort(); } }, beat = setInterval(() => emit({ type: 'ping' }), 15e3);
    try { await editEmail({ userId: u.id, pro: u.plan === 'pro', conn, model: modelOf(conn, b.model), doc: b.doc, design: b.design, job: b.job, input: b, sel: b.sel, brand, signal: stop.signal, emit }); } catch (e) { if (!stop.signal.aborted) { if (!(e instanceof HttpError)) console.error('[gr8r-edit]', e); emit({ type: 'error', message: e instanceof HttpError ? e.message : 'Something failed on our side. Your email is unchanged.', code: e instanceof HttpError ? e.code : 'internal' }); } } finally { clearInterval(beat); try { ctl.close(); } catch { /* the browser left */ } } }, cancel() { stop.abort(); } });
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
});
