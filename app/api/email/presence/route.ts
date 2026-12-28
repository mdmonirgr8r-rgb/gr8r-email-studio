import { z } from 'zod';
import { body, HttpError, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { ownDesign } from '@/lib/server/email';
import { q } from '@/lib/server/db';
import { away, here } from '@/lib/server/teams';
/** "I am here, in this section." The answer says who else is, and which revision is the newest. Only in a team. */
export const POST = route(async (req) => { const u = await requireUser(); if (!u.team) throw new HttpError(404, 'This is not a team.', 'missing'); const b = await body(req, z.object({ design: z.uuid(), node: z.string().max(40).default(''), leave: z.boolean().default(false) })); limit(`here:${u.real}`, 120, 60e3); const d = await ownDesign(u, b.design); if (b.leave) { await away(u, d.id); return json({ ok: true }); } const people = await here(u, d.id, b.node), [r] = await q<{ rev: number }>('select rev from email_designs where id = $1', [d.id]); return json({ people, rev: r?.rev ?? d.rev }); });
