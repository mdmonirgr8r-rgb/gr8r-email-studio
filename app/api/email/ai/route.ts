import { z } from 'zod';
import { appUrl, body, HttpError, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { docSchema } from '@/lib/server/email';
import type { Conn } from '@/lib/server/connections';
import { aiConn, HOUSE, modelOf } from '@/lib/server/ai/house';
import { run, type AiEvent } from '@/lib/server/ai/agent';
import type { Brand } from '@/lib/email/brand';
import { sniff } from '@/lib/email/image-size';
export const maxDuration = 300;
const input = z.object({ doc: docSchema, prompt: z.string().trim().min(1, 'Write what you want').max(8000), connection: z.union([z.uuid(), z.literal(HOUSE)]), design: z.uuid().nullish(), model: z.string().min(1, 'Choose a model').max(200), history: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(8000) })).max(20).default([]), sel: z.array(z.string().max(40)).max(100).default([]), images: z.array(z.string().max(4_500_000)).max(3).default([]), brand: z.boolean().default(true) });
/** Streams what the model does, one JSON object per line, and ends with the finished document. Nothing is saved here: the person decides whether to apply it. */
export const POST = route(async (req) => {
  const u = await requireUser(); limit(`ai:${u.id}`, 60, 600e3); const b = await body(req, input), conn = await aiConn(u, b.connection);
  const images = b.images.map((s) => { const buf = Buffer.from(s, 'base64'), i = sniff(new Uint8Array(buf)); if (!i) throw new HttpError(415, 'Attach PNG, JPG, GIF or WebP images.', 'invalid'); return { mime: i.mime, data: s }; });
  const brand = b.brand ? (await q<{ data: Brand }>('select data from email_brands where user_id = $1 and active', [u.id]))[0]?.data ?? null : null, mcp = await q<Conn>(`select * from connections where user_id = $1 and kind = 'mcp' and status <> 'new' order by created_at limit 8`, [u.id]); await q(`delete from ai_approvals where user_id = $1 and created_at < now() - interval '1 hour'`, [u.id]);
  const enc = new TextEncoder(), stop = new AbortController(); req.signal.addEventListener('abort', () => stop.abort());
  const stream = new ReadableStream({ async start(ctl) { const emit = (e: AiEvent | { type: 'ping' }) => { try { ctl.enqueue(enc.encode(JSON.stringify(e) + '\n')); } catch { stop.abort(); } }, beat = setInterval(() => emit({ type: 'ping' }), 15e3);
    try { await run({ userId: u.id, pro: u.plan === 'pro', conn, model: modelOf(conn, b.model), doc: b.doc, design: b.design, prompt: b.prompt, history: b.history, sel: b.sel, images, brand, mcp, origin: appUrl(req), signal: stop.signal, emit }); } catch (e) { if (!stop.signal.aborted) { if (!(e instanceof HttpError)) console.error('[gr8r-ai]', e); emit({ type: 'error', message: e instanceof HttpError ? e.message : 'Something failed on our side. Your email is unchanged.', code: e instanceof HttpError ? e.code : 'internal' }); } } finally { clearInterval(beat); try { ctl.close(); } catch { /* the browser left */ } } }, cancel() { stop.abort(); } });
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
});
