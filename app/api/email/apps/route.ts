import { z } from 'zod';
import { body, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
/** AI apps that signed in to Email Studio. Removing one ends its access at once. */
export const GET = route(async () => { const u = await requireUser(); return json({ apps: await q('select c.id, c.name, max(t.created_at) as "since" from oauth_tokens t join oauth_clients c on c.id = t.client_id where t.user_id = $1 and t.expires_at > now() group by c.id, c.name order by c.name', [u.real ?? u.id]) }); });
export const DELETE = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid() })); await q('delete from oauth_tokens where client_id = $1 and user_id = $2', [b.id, u.real ?? u.id]); return json({ ok: true }); });
