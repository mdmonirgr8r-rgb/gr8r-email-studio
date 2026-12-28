import { z } from 'zod';
import { body, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { sharedWith } from '@/lib/server/share';
import { COLS, createDesign, docSchema, nameSchema } from '@/lib/server/email';
export const GET = route(async (req) => {
  const u = await requireUser(); if (new URL(req.url).searchParams.get('trash') === null) return json({ designs: await q(`select ${COLS}, exists (select 1 from email_people p where p.design_id = email_designs.id) as people from email_designs where user_id = $1 and deleted_at is null order by updated_at desc limit 1000`, [u.id]), /* What others shared shows in one's own workspace. */ shared: u.team || u.sample ? [] : await sharedWith(u) });
  await q(`delete from email_designs where user_id = $1 and deleted_at < now() - interval '30 days'`, [u.id]); return json({ designs: await q(`select ${COLS}, deleted_at as "deletedAt" from email_designs where user_id = $1 and deleted_at is not null order by deleted_at desc limit 500`, [u.id]) });
});
export const POST = route(async (req) => { const u = await requireUser(); limit(`design:${u.id}`, 120, 3600e3); const b = await body(req, z.object({ name: nameSchema.optional(), doc: docSchema.optional(), template: z.string().max(60).optional(), from: z.string().max(60).optional(), collection: z.string().trim().max(60).optional(), kind: z.enum(['design', 'template']).optional() })); return json({ design: await createDesign(u, b) }, { status: 201 }); });
