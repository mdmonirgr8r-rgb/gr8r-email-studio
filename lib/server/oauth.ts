import { randomBytes } from 'node:crypto';
import { blocked, entitle, keyUser, limits, sha, userCols, type User } from './auth';
import { q } from './db';
import { HttpError } from './http';
/** A small OAuth 2.1 server for one resource: the Email Studio MCP endpoint. Public clients, PKCE only, tokens stored as hashes. */
export const RESOURCE = '/api/mcp/email', newToken = (p: string) => `${p}_${randomBytes(32).toString('base64url')}`;
/** Web addresses on https, this computer, or the private scheme of a desktop app. */
export const goodRedirect = (v: string) => { try { const u = new URL(v); if (u.hash) return false; if (u.protocol === 'https:') return true; if (u.protocol === 'http:') return ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname); return /^[a-z][a-z0-9+.-]{2,}:$/.test(u.protocol) && !/^(javascript|data|vbscript|file|blob|about|ftp|ws|wss):$/.test(u.protocol); } catch { return false; } };
/** Desktop apps pick a free port each time, so the port of a local address may differ from the registered one. */
export const sameRedirect = (reg: string[], v: string) => reg.some((r) => { if (r === v) return true; const a = new URL(r), b = new URL(v); return a.protocol === 'http:' && b.protocol === 'http:' && a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search; });
export async function mcpUser(req: Request, origin: string): Promise<User> {
  const t = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '')?.[1] ?? '', no = (m: string) => new HttpError(401, m, 'unauthorized', { 'WWW-Authenticate': `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource${RESOURCE}"${t ? ', error="invalid_token"' : ''}` });
  if (t.startsWith('lum_')) { try { return await keyUser(req); } catch (e) { if (e instanceof HttpError && e.status === 401) throw no(e.message); throw e; } } if (!t) throw no('Sign in, or send an API key as "Authorization: Bearer lum_…".');
  const [r] = await q<User>(`select ${userCols('u')} from oauth_tokens t join users u on u.id = t.user_id where t.token_hash = $1 and t.kind = 'access' and t.expires_at > now() and t.resource = $2`, [sha(t), `${origin}${RESOURCE}`]); if (!r || blocked(r)) throw no('That token is not valid any more.'); const u = entitle(r); if (!limits(u).api) throw new HttpError(403, 'MCP access is part of Pro.', 'upgrade'); return u;
}
export async function issue(client: string, user: string, resource: string) { const access = newToken('gro'), refresh = newToken('grr'); await q(`insert into oauth_tokens (token_hash, kind, client_id, user_id, resource, expires_at) values ($1,'access',$3,$4,$5, now() + interval '1 hour'), ($2,'refresh',$3,$4,$5, now() + interval '60 days')`, [sha(access), sha(refresh), client, user, resource]); await q('delete from oauth_tokens where expires_at < now()'); return { access_token: access, token_type: 'Bearer', expires_in: 3600, refresh_token: refresh, scope: 'email' }; }
