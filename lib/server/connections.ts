import { q } from './db';
import { HttpError } from './http';
import { open, scrub, seal } from './secrets';
import { log } from './email';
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
export const aiCreds = (c: Conn) => ({ provider: c.provider as AiProvider, key: secretOf(c).key ?? '', baseUrl: c.config.baseUrl as string | undefined, freeOnly: c.config.freeOnly as boolean | undefined });
/** Runs something against a connection, records how it went, and keeps keys out of every message. */
export async function using<T>(c: Conn, action: string, f: () => Promise<T>): Promise<T> {
  /* Every call to a platform goes through here. */ await refuseSample(c.user_id);
  try { const r = await f(); await Promise.all([log(c.user_id, c.id, action, true), q(`update connections set status = 'ok', message = '', checked_at = now() where id = $1`, [c.id])]); return r; }
  catch (e) { const s = (() => { try { return secretOf(c); } catch { return {}; } })(), raw = e instanceof HttpError ? e.message : (e as Error)?.name === 'TimeoutError' ? `${c.name} did not answer in time.` : (e as Error)?.message || 'The request failed.', m = scrub(raw, { ...s, ...((s as { headers?: object }).headers ?? {}) }); const passing = e instanceof HttpError && ['provider_limit', 'paid_model', 'provider_model', 'refused', 'length', 'invalid'].includes(e.code); await Promise.all([log(c.user_id, c.id, action, false, m), !passing && q(`update connections set status = 'error', message = $2, checked_at = now() where id = $1`, [c.id, m])]); throw e instanceof HttpError ? new HttpError(e.status, m, e.code) : new HttpError(502, m, 'provider'); }
}
/** Counts one job of the assistant. How much, never what. A job that cannot be counted still ends well for the person. */
export const countJob = (userId: string, c: Conn, o: { kind: string; model: string; tokens: number; ok: boolean }) => q('insert into ai_usage (user_id, kind, provider, model, own, tokens, ok) values ($1,$2,$3,$4,$5,$6,$7)', [userId, o.kind, c.provider, o.model.slice(0, 200), !c.config.house, o.tokens, o.ok]).catch(() => undefined);
