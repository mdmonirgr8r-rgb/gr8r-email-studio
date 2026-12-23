import { HttpError, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { COLS } from '@/lib/server/email';
/** Brings a deleted email back from the trash, with its versions and comments. */
export const POST = route(async (_r, c) => { const u = await requireUser(), { id } = await c.params; const [d] = /^[\da-f-]{36}$/i.test(id) ? await q(`update email_designs set deleted_at = null, archived_at = null, updated_at = now() where id = $1 and user_id = $2 and deleted_at is not null returning ${COLS}`, [id, u.id]) : []; if (!d) throw new HttpError(404, 'That email is not in the trash any more.', 'missing'); return json({ design: d }); });
