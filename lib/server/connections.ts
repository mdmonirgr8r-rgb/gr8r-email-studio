import { q } from './db';
import { HttpError } from './http';
import { open, scrub, seal } from './secrets';
import { log } from './email';
import { log as siteLog } from './log';
import { refuseSample } from './sample';
import type { AiProvider } from './ai/providers';
export interface Conn { id: string; user_id: string; kind: 'ai' | 'send' | 'mcp'; provider: string; name: string; config: Record<string, unknown>; secret: string | null; status: string; message: string; checked_at: string | null }
/** What the browser may see. The sealed secret never leaves this file. */
export const view = (c: Conn) => ({ id: c.id, kind: c.kind, provider: c.provider, name: c.name, config: c.config, status: c.status, message: c.message, checkedAt: c.checked_at, hasSecret: !!c.secret });
export async function own(u: { id: string }, id: string, kind?: Conn['kind']): Promise<Conn> { const [c] = /^[\da-f-]{36}$/i.test(id) ? await q<Conn>('select * from connections where id = $1 and user_id = $2', [id, u.id]) : []; if (!c || (kind && c.kind !== kind)) throw new HttpError(404, 'That connection does not exist.', 'missing'); return c; }
export const secretOf = <T = Record<string, string>>(c: Conn): T => open<T>(c.secret, c.user_id);
export const setSecret = (c: Conn, s: object) => { c.secret = seal(s, c.user_id); return q('update connections set secret = $2 where id = $1', [c.id, c.secret]); };
export const setConfig = (c: Conn, config: Record<string, unknown>) => { c.config = config; return q('update connections set config = $2::jsonb where id = $1', [c.id, JSON.stringify(config)]); };
/** What an AI provider needs to be called. */
export const aiCreds = (c: Conn) => ({ provider: c.provider as AiProvider, key: (c.config.house ? process.env.AI_KEY : secretOf(c).key) ?? '', baseUrl: c.config.baseUrl as string | undefined, freeOnly: c.config.freeOnly as boolean | undefined });
/** The key of the site belongs to us. What goes wrong with it is for our log, and a person hears only what helps them. */
async function houseUsing<T>(action: string, f: () => Promise<T>): Promise<T> { try { return await f(); } catch (e) { if ((e as Error)?.name === 'AbortError' || (e instanceof HttpError && !['provider', 'provider_auth', 'provider_limit', 'provider_model', 'paid_model'].includes(e.code))) throw e; siteLog('error', 'assistant', { action, code: e instanceof HttpError ? e.code : 'unknown', message: scrub(String((e as Error)?.message ?? e), { key: process.env.AI_KEY ?? '' }).slice(0, 300) }); const busy = e instanceof HttpError && e.code === 'provider_limit'; throw new HttpError(503, busy ? 'The assistant has a lot to do right now. Try again in a minute. This did not count.' : 'The assistant did not answer. Try again. This did not count.', 'ai_busy'); } }
/** Runs something against a connection, records how it went, and keeps keys out of every message. */
export async function using<T>(c: Conn, action: string, f: () => Promise<T>): Promise<T> {
  /* Every call to a platform goes through here. */ await refuseSample(c.user_id); if (c.config.house) return houseUsing(action, f);
  try { const r = await f(); await Promise.all([log(c.user_id, c.id, action, true), q(`update connections set status = 'ok', message = '', checked_at = now() where id = $1`, [c.id])]); return r; }
  catch (e) { const s = (() => { try { return secretOf(c); } catch { return {}; } })(), raw = e instanceof HttpError ? e.message : (e as Error)?.name === 'TimeoutError' ? `${c.name} did not answer in time.` : (e as Error)?.message || 'The request failed.', m = scrub(raw, { ...s, ...((s as { headers?: object }).headers ?? {}) }); const passing = e instanceof HttpError && ['provider_limit', 'paid_model', 'provider_model', 'refused', 'length', 'invalid'].includes(e.code); await Promise.all([log(c.user_id, c.id, action, false, m), !passing && q(`update connections set status = 'error', message = $2, checked_at = now() where id = $1`, [c.id, m])]); throw e instanceof HttpError ? new HttpError(e.status, m, e.code) : new HttpError(502, m, 'provider'); }
}
