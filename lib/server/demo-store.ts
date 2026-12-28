import { createHash, randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { getDb, storageMode, type Db } from './db';
import { log, reason } from './log';
import { guestOf } from './testing';
/**
 * Demo mode only. A host answers from several servers, each with a memory of its own, so what a visitor made on one would be missing on the next.
 * After a change the rows of that visitor go into the shared cache of the host, and a server that has an older state reads them first.
 * It is a cache: it lasts for hours, not for good. That is what the notice on every page says.
 */
type Rows = Record<string, unknown[]>;
/** In the order that the references between them need. */
const OWN = ['email_brands', 'email_collections', 'connections', 'email_assets', 'email_blocks', 'email_designs', 'email_campaigns', 'email_library', 'email_chats', 'email_tests', 'api_keys'] as const, UNDER = ['email_versions', 'email_comments', 'email_shares'] as const;
export async function dump(q: Db['q'], id: string): Promise<Rows> {
  const out: Rows = {}; for (const t of OWN) out[t] = (await q<{ r: unknown }>(`select to_jsonb(x) as r from ${t} x where user_id = $1`, [id])).map((x) => x.r);
  for (const t of UNDER) out[t] = (await q<{ r: unknown }>(`select to_jsonb(x) as r from ${t} x where ${t === 'email_comments' ? 'user_id = $1 and ' : ''}design_id in (select id from email_designs where user_id = $1)`, [id])).map((x) => x.r); return out;
}
/** Replaces everything of this visitor in one step. The account itself has to exist. */
export async function restore(t: Db['q'], id: string, rows: Rows) {
  for (const n of [...OWN].reverse()) await t(`delete from ${n} where user_id = $1`, [id]);
  for (const n of [...OWN, ...UNDER]) if (rows[n]?.length) await t(`insert into ${n} overriding system value select * from jsonb_populate_recordset(null::${n}, $1::jsonb)`, [JSON.stringify(rows[n])]);
}
const PART = 1_400_000, MOST = 20e6, HOURS = 24, g = globalThis as unknown as { __gr8rDemo?: Map<string, { v: string; hash: string }>; __gr8rPull?: Map<string, Promise<void>> };
const seen = (g.__gr8rDemo ??= new Map()), pulling = (g.__gr8rPull ??= new Map());
const shared = async () => (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_REGION ? (await import('@vercel/functions')).getCache({ namespace: 'gr8r-demo' }) : null);
interface Head { v: string; parts: number }
/** Brings the newest state of a visitor to this server. Without a shared cache, or without a newer state, nothing happens. */
export async function pull(id: string) {
  if (storageMode() !== 'demo') return; const now = pulling.get(id); if (now) return now;
  const run = (async () => { try { const c = await shared(), h = c && ((await c.get(`head:${id}`)) as Head | null), mine = seen.get(id); if (!c || !h || (mine && mine.v >= h.v)) return; const l = (await Promise.all(Array.from({ length: h.parts }, (_, i) => c.get(`part:${id}:${h.v}:${i}`)))) as (string | null)[]; if (l.some((x) => typeof x !== 'string')) return; const text = gunzipSync(Buffer.from(l.join(''), 'base64')).toString('utf8'); await (await getDb()).tx((t) => restore(t, id, JSON.parse(text))); seen.set(id, { v: h.v, hash: hashOf(text) }); } catch (e) { log('warn', 'demo_pull_failed', reason(e)); } })();
  pulling.set(id, run); try { await run; } finally { pulling.delete(id); }
}
const hashOf = (s: string) => createHash('sha256').update(s).digest('hex');
/** Shares the state of a visitor after a request that may have changed it. */
export async function push(id: string) {
  if (storageMode() !== 'demo') return;
  try {
    const c = await shared(); if (!c) return; const rows = await dump((await getDb()).q, id), text = JSON.stringify(rows), hash = hashOf(text); if (seen.get(id)?.hash === hash) return;
    const z = gzipSync(text).toString('base64'); if (z.length > MOST) { log('warn', 'demo_too_large', { size: z.length }); return; }
    const v = `${Date.now()}-${randomBytes(3).toString('hex')}`, n = Math.max(1, Math.ceil(z.length / PART)), o = { ttl: HOURS * 3600 }; await Promise.all(Array.from({ length: n }, (_, i) => c.set(`part:${id}:${v}:${i}`, z.slice(i * PART, (i + 1) * PART), o))); await c.set(`head:${id}`, { v, parts: n } satisfies Head, o); seen.set(id, { v, hash });
    await Promise.all((rows.email_designs as { share_token: string | null }[]).filter((d) => d.share_token).map((d) => c.set(`share:${d.share_token}`, id, o)));
  } catch (e) { log('warn', 'demo_push_failed', reason(e)); }
}
/** The visitor behind a request, from the signed login. */
export const guestIn = (req: Request) => { const t = /(?:^|;\s*)gr8r_email_session=(guest\.[^;]+)/.exec(req.headers.get('cookie') ?? '')?.[1]; return t ? guestOf(decodeURIComponent(t)) : null; };
/** A shared link carries no login, so the link itself leads to the visitor who made it. */
export async function pullShared(token: string) {
  if (storageMode() !== 'demo') return; try { const c = await shared(), id = c && ((await c.get(`share:${token}`)) as string | null); if (!id) return; const { putGuestRow } = await import('./auth'); await putGuestRow(id); await pull(id); } catch (e) { log('warn', 'demo_share_failed', reason(e)); }
}
