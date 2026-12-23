import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { needPro, requireUser } from '@/lib/server/auth';
import { q, tx } from '@/lib/server/db';
import { nameSchema, parse, syncBlock, usesOf } from '@/lib/server/email';
import { EMAIL_LIMITS } from '@/lib/plans';
import { blankDoc, section, type Section } from '@/lib/email/schema';
/** Saved blocks are stored as whole sections, checked the same way as a document. */
const sections = z.array(section).min(1).max(20).transform((s) => parse({ ...blankDoc(), sections: s }).sections as Section[]);
/** `?used=<id>` answers which emails are linked to a block. */
export const GET = route(async (req) => { const u = await requireUser(), used = new URL(req.url).searchParams.get('used'); if (used) return json({ uses: await usesOf(u, z.uuid().parse(used), true) }); return json({ blocks: await q('select id, name, data, rev, created_at as "createdAt", updated_at as "updatedAt" from email_blocks where user_id = $1 order by created_at desc', [u.id]) }); });
export const POST = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ name: nameSchema, sections })), max = EMAIL_LIMITS[u.plan].blocks, [{ n }] = await q<{ n: number }>('select count(*)::int as n from email_blocks where user_id = $1', [u.id]); if (n >= max) throw u.plan === 'free' ? needPro(`More than ${max} saved blocks`) : new HttpError(409, `You have ${max} saved blocks. Delete some first.`, 'limit'); const [r] = await q('insert into email_blocks (user_id, name, data) values ($1,$2,$3::jsonb) returning id, name, data, rev, created_at as "createdAt", updated_at as "updatedAt"', [u.id, b.name, JSON.stringify(b.sections)]); return json({ block: r }, { status: 201 }); });
export const PATCH = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid(), name: nameSchema.optional(), sections: sections.optional() }));
  /* New contents reach every linked email in the same transaction. */
  const r = await tx(async (t) => { const [x] = await t<{ id: string; name: string; data: Section[]; rev: number }>('update email_blocks set name = coalesce($3, name), data = coalesce($4::jsonb, data), rev = rev + $5, updated_at = now() where id = $1 and user_id = $2 returning id, name, data, rev, created_at as "createdAt", updated_at as "updatedAt"', [b.id, u.id, b.name ?? null, b.sections ? JSON.stringify(b.sections) : null, b.sections ? 1 : 0]); if (!x) throw new HttpError(404, 'That block does not exist.', 'missing'); return { block: x, changed: b.sections ? await syncBlock(t, u.id, x) : 0 }; }); return json(r); });
export const DELETE = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid() })); await tx(async (t) => { await syncBlock(t, u.id, { id: b.id, data: null, rev: 0 }); await t('delete from email_blocks where id = $1 and user_id = $2', [b.id, u.id]); }); return json({ ok: true }); });
