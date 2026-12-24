import { z } from 'zod';
import { appUrl, body, HttpError, json, limit, route } from '@/lib/server/http';
import { refuseSample } from '@/lib/server/sample';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { view, type Conn } from '@/lib/server/connections';
import { check } from '@/lib/server/connect-check';
import { publicUrl } from '@/lib/server/net';
import { canSeal, scrub, seal } from '@/lib/server/secrets';
import { log } from '@/lib/server/email';
import { aiInfo, senderInfo } from '@/lib/email/connect';
export const GET = route(async () => { const u = await requireUser(); return json({ connections: (await q<Conn>('select * from connections where user_id = $1 order by created_at', [u.id])).map(view), canSave: canSeal() }); });
const input = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ai'), provider: z.enum(['openai', 'anthropic', 'gemini', 'compatible']), name: z.string().trim().max(60).optional(), values: z.record(z.string().max(40), z.string().trim().max(500)) }),
  z.object({ kind: z.literal('send'), provider: z.string().max(40), name: z.string().trim().max(60).optional(), values: z.record(z.string().max(40), z.string().trim().max(500)) }),
  z.object({ kind: z.literal('mcp'), name: z.string().trim().min(1, 'Give the server a name').max(60), url: z.string().trim().max(500), auth: z.enum(['none', 'bearer', 'header', 'oauth']), key: z.string().trim().max(2000).optional(), header: z.string().trim().regex(/^[A-Za-z0-9-]{1,60}$/).optional() }),
]);
/** The key is tried before anything is stored. A connection that does not work is never saved as one that does. */
export const POST = route(async (req) => {
  const u = await requireUser(); await refuseSample(u.id, 'The sample workspace has no connections.'); limit(`connect:${u.id}`, 30, 600e3); const b = await body(req, input), [{ n }] = await q<{ n: number }>('select count(*)::int as n from connections where user_id = $1', [u.id]); if (n >= 30) throw new HttpError(409, 'You have 30 connections. Remove one first.', 'limit');
  let config: Record<string, unknown> = {}, secret: Record<string, string> = {}, name = b.name ?? '', provider = '';
  if (b.kind === 'mcp') { await publicUrl(b.url); if (/^(host|content-|cookie|transfer-encoding|connection)/i.test(b.header ?? '')) throw new HttpError(400, 'That header cannot be used.', 'invalid'); if ((b.auth === 'bearer' || b.auth === 'header') && !b.key) throw new HttpError(400, 'Enter the key.', 'invalid'); provider = 'mcp'; config = { url: b.url, auth: b.auth, ...(b.auth === 'header' ? { header: b.header ?? 'X-API-Key' } : {}) }; if (b.key) secret = { key: b.key }; }
  else { const info = b.kind === 'ai' ? aiInfo(b.provider) : senderInfo(b.provider); if (!info) throw new HttpError(400, 'Unknown service.', 'invalid'); provider = info.id; name ||= info.name; for (const f of info.fields) { const v = b.values[f.id] || f.options?.[0][0] || ''; if (!v && !f.optional) throw new HttpError(400, `Enter the ${f.label.toLowerCase()}.`, 'invalid'); if (f.options && !f.options.some(([k]) => k === v)) throw new HttpError(400, `Choose a ${f.label.toLowerCase()}.`, 'invalid'); if (/[\r\n]/.test(v)) throw new HttpError(400, 'A key cannot contain line breaks.', 'invalid'); if (f.secret) secret[f.id] = v; else if (v) config[f.id] = v; } if (provider === 'gemini') config.freeOnly = b.values.freeOnly !== 'no'; if (config.baseUrl) await publicUrl(String(config.baseUrl)); }
  const c: Conn = { id: '', user_id: u.id, kind: b.kind, provider, name, config, secret: Object.keys(secret).length ? seal(secret, u.id) : null, status: 'new', message: '', checked_at: null }; let note = '';
  if (config.auth !== 'oauth') try { note = await check(c, appUrl(req)); c.status = 'ok'; } catch (e) { const m = scrub(e instanceof HttpError ? e.message : `${name} could not be reached.`, secret); await log(u.id, null, `Connect ${name}`, false, m); throw new HttpError(e instanceof HttpError ? e.status : 502, m, e instanceof HttpError ? e.code : 'provider'); }
  const [r] = await q<Conn>(`insert into connections (user_id, kind, provider, name, config, secret, status, checked_at) values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8) returning *`, [u.id, c.kind, provider, name, JSON.stringify(c.config), c.secret, c.status, c.status === 'ok' ? new Date().toISOString() : null]); await log(u.id, r.id, `Connect ${name}`, true, note); return json({ connection: view(r), note }, { status: 201 });
});
