import { PUBLIC_URL } from './origin';
import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { log, reason } from './log';
import { current } from './request';
import { storageMode } from './storage';
export class HttpError extends Error { constructor(public status: number, message: string, public code = 'error', public headers: Record<string, string> = {}) { super(message); } }
export const json = (data: unknown, init?: ResponseInit) => NextResponse.json(data, init);
type Handler<C> = (req: Request, ctx: C) => Promise<Response>;
/** Consistent errors for every route, plus an origin check on cookie-authenticated writes. */
export const route = <C = { params: Promise<Record<string, string>> }>(fn: Handler<C>, o: { crossOrigin?: boolean } = {}): Handler<C> => async (req, ctx) => {
  try {
    if (!o.crossOrigin && !['GET', 'HEAD'].includes(req.method)) {
      const origin = req.headers.get('origin');
      if (origin && new URL(origin).host !== (req.headers.get('x-forwarded-host') ?? req.headers.get('host'))) throw new HttpError(403, 'Cross-origin request refused.', 'forbidden');
    }
    const r = await current.run(req, () => fn(req, ctx)); if (!['GET', 'HEAD'].includes(req.method) && storageMode() === 'demo') { const { guestIn, push } = await import('./demo-store'), who = guestIn(req); if (who) await push(who.id); } return r;
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, code: e.code }, { status: e.status, headers: e.headers });
    if (e instanceof z.ZodError) return json({ error: e.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('. '), code: 'invalid' }, { status: 400 });
    /* The number is in the answer and in the log, so a report from a person leads to the exact line. */
    const id = req.headers.get('x-vercel-id') ?? randomUUID(); log('error', 'request_failed', { id, method: req.method, path: new URL(req.url).pathname, ...reason(e) });
    return json({ error: 'Something failed on our side. Try again in a moment.', code: 'internal', id }, { status: 500, headers: { 'x-request-id': id } });
  }
};
export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  let v: unknown; try { v = await req.json(); } catch { throw new HttpError(400, 'Send a JSON body.', 'invalid'); }
  return schema.parse(v);
}
const buckets = new Map<string, { n: number; reset: number }>();
/** Fixed-window limiter, per process. Put a shared store behind this when running more than one instance. */
export function limit(key: string, max: number, windowMs: number) {
  const now = Date.now(); let b = buckets.get(key);
  if (!b || b.reset < now) { b = { n: 0, reset: now + windowMs }; buckets.set(key, b); if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k); }
  b.n++;
  const retry = Math.ceil((b.reset - now) / 1000);
  if (b.n > max) throw new HttpError(429, `Too many requests. Try again in ${retry} seconds.`, 'rate_limited', { 'Retry-After': String(retry) });
  return { limit: max, remaining: max - b.n, reset: Math.ceil(b.reset / 1000) };
}
export const ip = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
export const appUrl = (req: Request) => PUBLIC_URL || new URL(req.url).origin;
