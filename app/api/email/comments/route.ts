import { z } from 'zod';
import { body, HttpError, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { ownDesign } from '@/lib/server/email';
const COLS = `id, author, node, body, done, user_id as "userId", created_at as "createdAt"`;
export const GET = route(async (req) => { const u = await requireUser(), d = await ownDesign(u, new URL(req.url).searchParams.get('design') ?? ''); return json({ comments: await q(`select ${COLS} from email_comments where design_id = $1 order by created_at`, [d.id]) }); });
export const POST = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ design: z.uuid(), node: z.string().max(40).default(''), body: z.string().trim().min(1, 'Write a comment').max(2000) })), d = await ownDesign(u, b.design); limit(`comment:${u.id}`, 60, 600e3); const [c] = await q(`insert into email_comments (design_id, user_id, author, node, body) values ($1,$2,$3,$4,$5) returning ${COLS}`, [d.id, u.id, u.name, b.node, b.body]); return json({ comment: c }, { status: 201 }); });
/** The owner of a design manages every comment on it, also those of reviewers. */
const mine = async (id: string, user: string) => { const [c] = await q<{ id: string }>('select c.id from email_comments c join email_designs d on d.id = c.design_id where c.id = $1 and d.user_id = $2', [id, user]); if (!c) throw new HttpError(404, 'That comment does not exist.', 'missing'); };
export const PATCH = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid(), done: z.boolean() })); await mine(b.id, u.id); await q('update email_comments set done = $2 where id = $1', [b.id, b.done]); return json({ ok: true }); });
export const DELETE = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid() })); await mine(b.id, u.id); await q('delete from email_comments where id = $1', [b.id]); return json({ ok: true }); });
