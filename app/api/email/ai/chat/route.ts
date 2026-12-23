import { z } from 'zod';
import { body, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { ownDesign } from '@/lib/server/email';
export const GET = route(async (req) => { const u = await requireUser(), d = await ownDesign(u, new URL(req.url).searchParams.get('design') ?? ''); return json({ chat: (await q('select id, role, content as text, meta from email_chats where design_id = $1 order by id desc limit 60', [d.id])).reverse() }); });
export const POST = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ design: z.uuid(), messages: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(20_000), meta: z.object({ notes: z.array(z.string().max(300)).max(60).optional(), model: z.string().max(200).optional() }).optional() })).min(1).max(4) })), d = await ownDesign(u, b.design); for (const m of b.messages) await q('insert into email_chats (user_id, design_id, role, content, meta) values ($1,$2,$3,$4,$5::jsonb)', [u.id, d.id, m.role, m.text, JSON.stringify(m.meta ?? {})]); return json({ ok: true }, { status: 201 }); });
export const DELETE = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ design: z.uuid() })), d = await ownDesign(u, b.design); await q('delete from email_chats where design_id = $1', [d.id]); return json({ ok: true }); });
