import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { COLS, docSchema, nameSchema, ownDesign, saveDesign } from '@/lib/server/email';
import { openDesign, setLink, together } from '@/lib/server/share';
/** For the owner, the team, and people who were invited. `access` says what an invited person may do. */
export const GET = route(async (_r, c) => { const { u, d, role } = await openDesign((await c.params).id, 'view'); return json({ design: { ...d, ...(role === 'owner' ? {} : { access: role, collection: '', shareToken: null }), together: role !== 'owner' || (!u.team && (await together(d.id))) } }); });
export const PATCH = route(async (req, c) => {
  const { id } = await c.params, b = await body(req, z.object({ name: nameSchema.optional(), doc: docSchema.optional(), rev: z.number().int().optional(), label: z.string().trim().max(80).optional(), collection: z.string().trim().max(60).optional(), kind: z.enum(['design', 'template']).optional(), share: z.boolean().optional(), archived: z.boolean().optional() }));
  /* Sharing, folders and the archive belong to the owner. An invited person changes the name and the content. */
  if (b.share === undefined && b.archived === undefined && b.collection === undefined && b.kind === undefined) { const { u } = await openDesign(id, 'edit'); return json(await saveDesign(u, id, b)); } const u = await requireUser();
  if (b.share !== undefined) return json({ shareToken: await setLink(u, await ownDesign(u, id), { on: b.share }) });
  /* Archiving moves nothing and changes no date, so an email comes back exactly where it was. */
  if (b.archived !== undefined) { await ownDesign(u, id); const [d] = await q(`update email_designs set archived_at = ${b.archived ? 'coalesce(archived_at, now())' : 'null'} where id = $1 and user_id = $2 and deleted_at is null returning ${COLS}`, [id, u.id]); return json(d); }
  return json(await saveDesign(u, id, b));
});
/** Deleting moves an email to the trash for 30 days. `?forever` empties it for this one. The share link stops at once. */
export const DELETE = route(async (req, c) => { const u = await requireUser(), { id } = await c.params; if (!/^[\da-f-]{36}$/i.test(id)) throw new HttpError(404, 'That email does not exist.', 'missing'); const forever = new URL(req.url).searchParams.get('forever') !== null, l = await q(forever ? 'delete from email_designs where id = $1 and user_id = $2 and deleted_at is not null returning id' : 'update email_designs set deleted_at = now(), share_token = null where id = $1 and user_id = $2 and deleted_at is null returning id', [id, u.id]); if (!l.length) throw new HttpError(404, 'That email does not exist.', 'missing'); return json({ ok: true }); });
