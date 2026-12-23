import { z } from 'zod';
import { body, HttpError, ip, json, limit, route } from '@/lib/server/http';
import { currentUser, requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { pullShared } from '@/lib/server/demo-store';
const COLS = `id, author, body, done, created_at as "createdAt"`;
const shared = async (token: string) => { await pullShared(token); const [d] = await q<{ id: string; name: string }>('select id, name from email_designs where share_token = $1 and deleted_at is null', [token]); if (!d) throw new HttpError(404, 'This link is off or was never valid.', 'missing'); return d; };
/** Reviewers see the email and the comments. They can add one with an account, and change nothing else. */
export const GET = route(async (req, c) => { limit(`review:${ip(req)}`, 120, 60e3); const d = await shared((await c.params).token), u = await currentUser(); return json({ name: d.name, me: u?.name ?? null, comments: await q(`select ${COLS} from email_comments where design_id = $1 order by created_at`, [d.id]) }); });
export const POST = route(async (req, c) => { const u = await requireUser(), d = await shared((await c.params).token), b = await body(req, z.object({ body: z.string().trim().min(1, 'Write a comment').max(2000) })); limit(`comment:${u.id}`, 30, 600e3); const [{ n }] = await q<{ n: number }>('select count(*)::int as n from email_comments where design_id = $1', [d.id]); if (n >= 500) throw new HttpError(409, 'This email has 500 comments already.', 'limit'); const [r] = await q(`insert into email_comments (design_id, user_id, author, body) values ($1,$2,$3,$4) returning ${COLS}`, [d.id, u.id, u.name, b.body]); return json({ comment: r }, { status: 201 }); });
