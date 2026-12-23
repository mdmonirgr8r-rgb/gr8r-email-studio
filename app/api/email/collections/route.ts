import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q, tx } from '@/lib/server/db';
const COLS = 'id, name, brand_id as "brandId", created_at as "createdAt", updated_at as "updatedAt"', name = z.string().trim().min(1, 'Name the collection').max(60), brand = z.uuid().nullable();
const mine = async (u: { id: string }, id: string | null | undefined) => { if (id && !(await q('select 1 from email_brands where id = $1 and user_id = $2', [id, u.id])).length) throw new HttpError(404, 'That brand kit does not exist.', 'missing'); };
export const GET = route(async () => { const u = await requireUser(); return json({ collections: await q(`select ${COLS} from email_collections where user_id = $1 order by updated_at desc`, [u.id]) }); });
/** The collection and the emails that go into it are saved together. */
export const POST = route(async (req) => {
  const u = await requireUser(), b = await body(req, z.object({ name, brandId: brand.optional(), designs: z.array(z.uuid()).max(500).default([]) })); await mine(u, b.brandId); const [{ n }] = await q<{ n: number }>('select count(*)::int as n from email_collections where user_id = $1', [u.id]); if (n >= 300) throw new HttpError(409, 'You have 300 collections. Remove some first.', 'limit');
  const c = await tx(async (t) => { const [r] = await t(`insert into email_collections (user_id, name, brand_id) values ($1,$2,$3) on conflict (user_id, name) do update set updated_at = now(), brand_id = coalesce(excluded.brand_id, email_collections.brand_id) returning ${COLS}`, [u.id, b.name, b.brandId ?? null]); if (b.designs.length) await t('update email_designs set collection = $3 where user_id = $1 and id = any($2)', [u.id, b.designs, b.name]); return r; }); return json({ collection: c }, { status: 201 });
});
/** A new name reaches every email and image in the collection, or none of them. */
export const PATCH = route(async (req) => {
  const u = await requireUser(), b = await body(req, z.object({ id: z.uuid(), name: name.optional(), brandId: brand.optional() })); await mine(u, b.brandId);
  return json({ collection: await tx(async (t) => {
    const [was] = await t<{ name: string }>('select name from email_collections where id = $1 and user_id = $2 for update', [b.id, u.id]); if (!was) throw new HttpError(404, 'That collection does not exist.', 'missing');
    if (b.name && b.name !== was.name) { if ((await t('select 1 from email_collections where user_id = $1 and name = $2', [u.id, b.name])).length) throw new HttpError(409, 'You already have a collection with that name.', 'taken'); for (const k of ['email_designs', 'email_assets']) await t(`update ${k} set collection = $3 where user_id = $1 and collection = $2`, [u.id, was.name, b.name]); }
    const [r] = await t(`update email_collections set name = coalesce($3, name), brand_id = case when $4 then $5::uuid else brand_id end, updated_at = now() where id = $1 and user_id = $2 returning ${COLS}`, [b.id, u.id, b.name ?? null, b.brandId !== undefined, b.brandId ?? null]); return r;
  }) });
});
/** Removes the folder. What was in it stays. */
export const DELETE = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid() })); await tx(async (t) => { const [r] = await t<{ name: string }>('delete from email_collections where id = $1 and user_id = $2 returning name', [b.id, u.id]); if (r) for (const k of ['email_designs', 'email_assets']) await t(`update ${k} set collection = '' where user_id = $1 and collection = $2`, [u.id, r.name]); }); return json({ ok: true }); });
