import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
/** Only the signed in person can answer, once, from the app. */
export const POST = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid(), ok: z.boolean() })), [r] = await q('update ai_approvals set ok = $3 where id = $1 and user_id = $2 and ok is null returning id', [b.id, u.id, b.ok]); if (!r) throw new HttpError(409, 'That question was already answered.', 'done'); return json({ ok: true }); });
