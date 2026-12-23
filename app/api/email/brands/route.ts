import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { needPro, requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { EMAIL_LIMITS } from '@/lib/plans';
import { brandSchema } from '@/lib/email/brand';
const COLS = 'id, name, data, active, updated_at as "updatedAt"';
export const GET = route(async () => { const u = await requireUser(); return json({ brands: await q(`select ${COLS} from email_brands where user_id = $1 order by active desc, updated_at desc`, [u.id]) }); });
export const POST = route(async (req) => {
  const u = await requireUser(), b = await body(req, z.object({ data: brandSchema })), max = EMAIL_LIMITS[u.plan].kits, [{ n }] = await q<{ n: number }>('select count(*)::int as n from email_brands where user_id = $1', [u.id]);
  if (n >= max) throw u.plan === 'free' ? needPro('More than one brand kit') : new HttpError(409, `You have ${max} brand kits. Delete one first.`, 'limit');
  const [r] = await q(`insert into email_brands (user_id, name, data, active) values ($1,$2,$3::jsonb,$4) returning ${COLS}`, [u.id, b.data.name, JSON.stringify(b.data), n === 0]); return json({ brand: r }, { status: 201 });
});
export const PATCH = route(async (req) => {
  const u = await requireUser(), b = await body(req, z.object({ id: z.uuid(), data: brandSchema.optional(), active: z.literal(true).optional() })), [own] = await q('select id from email_brands where id = $1 and user_id = $2', [b.id, u.id]); if (!own) throw new HttpError(404, 'That brand kit does not exist.', 'missing');
  if (b.active) await q('update email_brands set active = (id = $1) where user_id = $2', [b.id, u.id]); if (b.data) await q('update email_brands set name = $3, data = $4::jsonb, updated_at = now() where id = $1 and user_id = $2', [b.id, u.id, b.data.name, JSON.stringify(b.data)]);
  const [r] = await q(`select ${COLS} from email_brands where id = $1`, [b.id]); return json({ brand: r });
});
export const DELETE = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid() })), [r] = await q<{ active: boolean }>('delete from email_brands where id = $1 and user_id = $2 returning active', [b.id, u.id]); if (r?.active) await q('update email_brands set active = true where id = (select id from email_brands where user_id = $1 order by updated_at desc limit 1)', [u.id]); return json({ ok: true }); });
