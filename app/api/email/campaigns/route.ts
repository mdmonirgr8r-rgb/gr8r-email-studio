import { z } from 'zod';
import { body, json, route } from '@/lib/server/http';
import { needPro, requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { nameSchema, ownDesign } from '@/lib/server/email';
import { ownCampaign, view, type Row } from '@/lib/server/campaigns';
import { EMAIL_LIMITS } from '@/lib/plans';
export const GET = route(async () => { const u = await requireUser(); return json({ campaigns: (await q<Row>('select m.*, c.provider from email_campaigns m left join connections c on c.id = m.connection_id where m.user_id = $1 order by m.updated_at desc limit 200', [u.id])).map(view) }); });
export const POST = route(async (req) => { const u = await requireUser(); if (!EMAIL_LIMITS[u.plan].campaigns) throw needPro('Campaigns'); const b = await body(req, z.object({ name: nameSchema, design: z.uuid().optional() })), d = b.design ? await ownDesign(u, b.design) : null, s = d?.doc.sender, [r] = await q<{ id: string }>('insert into email_campaigns (user_id, name, design_id, settings) values ($1,$2,$3,$4::jsonb) returning id', [u.id, b.name, d?.id ?? null, JSON.stringify(d ? { subject: d.doc.subject, preheader: d.doc.preheader, fromName: s!.name, fromEmail: s!.email, replyTo: s!.replyTo } : {})]); return json({ campaign: view(await ownCampaign(u, r.id)) }, { status: 201 }); });
