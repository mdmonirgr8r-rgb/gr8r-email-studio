import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { limits, needPro, requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { COLS, docSchema, nameSchema, ownDesign, saveDesign } from '@/lib/server/email';
export const GET = route(async (_r, c) => { const u = await requireUser(); return json({ design: await ownDesign(u, (await c.params).id) }); });
export const PATCH = route(async (req, c) => {
  const u = await requireUser(), { id } = await c.params, b = await body(req, z.object({ name: nameSchema.optional(), doc: docSchema.optional(), rev: z.number().int().optional(), label: z.string().trim().max(80).optional(), collection: z.string().trim().max(60).optional(), kind: z.enum(['design', 'template']).optional(), share: z.boolean().optional(), archived: z.boolean().optional() }));
  if (b.share !== undefined) { await ownDesign(u, id); if (b.share && u.sample) throw new HttpError(403, 'Sample emails stay in here. Go back to your own workspace to share one.', 'sample'); if (b.share && !limits(u).sharing) throw needPro('Sharing a link'); const [d] = await q<{ shareToken: string | null }>(`update email_designs set share_token = ${b.share ? 'coalesce(share_token, $3)' : 'case when $3::text is null then null end'} where id = $1 and user_id = $2 returning share_token as "shareToken"`, [id, u.id, b.share ? randomBytes(18).toString('base64url') : null]); return json(d); }
  /* Archiving moves nothing and changes no date, so an email comes back exactly where it was. */
  if (b.archived !== undefined) { await ownDesign(u, id); const [d] = await q(`update email_designs set archived_at = ${b.archived ? 'coalesce(archived_at, now())' : 'null'} where id = $1 and user_id = $2 and deleted_at is null returning ${COLS}`, [id, u.id]); return json(d); }
  return json(await saveDesign(u, id, b));
});
/** Deleting moves an email to the trash for 30 days. `?forever` empties it for this one. The share link stops at once. */
export const DELETE = route(async (req, c) => { const u = await requireUser(), { id } = await c.params; if (!/^[\da-f-]{36}$/i.test(id)) throw new HttpError(404, 'That email does not exist.', 'missing'); const forever = new URL(req.url).searchParams.get('forever') !== null, l = await q(forever ? 'delete from email_designs where id = $1 and user_id = $2 and deleted_at is not null returning id' : 'update email_designs set deleted_at = now(), share_token = null where id = $1 and user_id = $2 and deleted_at is null returning id', [id, u.id]); if (!l.length) throw new HttpError(404, 'That email does not exist.', 'missing'); return json({ ok: true }); });
