import { z } from 'zod';
import { body, json, limit, route } from '@/lib/server/http';
import { reaches } from '@/lib/share';
import { openDesign, together } from '@/lib/server/share';
import { q } from '@/lib/server/db';
import { away, here } from '@/lib/server/teams';
/** "I am here, in this section." The answer says who else is, and which revision is the newest. In a team, and wherever people were invited to edit. */
export const POST = route(async (req) => { const b = await body(req, z.object({ design: z.uuid(), node: z.string().max(40).default(''), leave: z.boolean().default(false) })); const { u, d, role } = await openDesign(b.design, 'view'); limit(`here:${u.real ?? u.id}`, 120, 60e3); if (!u.team && role === 'owner' && !(await together(d.id))) return json({ people: [], rev: d.rev, together: false }); if (b.leave) { await away(u, d.id); return json({ ok: true }); } const people = await here(u, d.id, reaches(role, 'edit') ? b.node : ''), [r] = await q<{ rev: number }>('select rev from email_designs where id = $1', [d.id]); return json({ people, rev: r?.rev ?? d.rev }); });
