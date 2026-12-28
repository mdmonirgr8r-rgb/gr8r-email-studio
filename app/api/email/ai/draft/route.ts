import { z } from 'zod';
import { appUrl, body, HttpError, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { docSchema } from '@/lib/server/email';
import { aiConn, HOUSE, modelOf } from '@/lib/server/ai/house';
import { draft, type DraftEvent } from '@/lib/server/ai/draft';
import type { Brand } from '@/lib/email/brand';
export const maxDuration = 300;
const input = z.object({ doc: docSchema, prompt: z.string().trim().max(8000), material: z.string().max(30_000).default(''), connection: z.union([z.uuid(), z.literal(HOUSE)]), design: z.uuid().nullish(), model: z.string().min(1, 'Choose a model').max(200), brand: z.boolean().default(true), only: z.object({ id: z.string().max(40), name: z.string().max(80), about: z.string().max(2000).default('') }).optional() }).refine((b) => b.only || b.prompt, 'Write what you want');
/** Streams a new email section by section, one JSON object per line. Nothing is saved here. */
export const POST = route(async (req) => {
  const u = await requireUser(); limit(`ai:${u.id}`, 60, 600e3); const b = await body(req, input), conn = await aiConn(u, b.connection), brand = b.brand ? (await q<{ data: Brand }>('select data from email_brands where user_id = $1 and active', [u.id]))[0]?.data ?? null : null;
  const enc = new TextEncoder(), stop = new AbortController(); req.signal.addEventListener('abort', () => stop.abort());
  const stream = new ReadableStream({ async start(ctl) { const emit = (e: DraftEvent | { type: 'ping' }) => { try { ctl.enqueue(enc.encode(JSON.stringify(e) + '\n')); } catch { stop.abort(); } }, beat = setInterval(() => emit({ type: 'ping' }), 15e3);
    try { await draft({ pro: u.plan === 'pro', conn, model: modelOf(conn, b.model), doc: b.doc, design: b.design, prompt: b.prompt, material: b.material, brand, only: b.only, origin: appUrl(req), signal: stop.signal, emit }); } catch (e) { if (!stop.signal.aborted) { if (!(e instanceof HttpError)) console.error('[gr8r-draft]', e); emit({ type: 'error', message: e instanceof HttpError ? e.message : 'Something failed on our side. What is on the canvas stays.', code: e instanceof HttpError ? e.code : 'internal' }); } } finally { clearInterval(beat); try { ctl.close(); } catch { /* the browser left */ } } }, cancel() { stop.abort(); } });
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
});
