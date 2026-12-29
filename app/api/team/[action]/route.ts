import { cookies } from 'next/headers';
import { z } from 'zod';
import { body, HttpError, json, limit, route } from '@/lib/server/http';
import { requireReal, WORKSPACE } from '@/lib/server/auth';
import { q, tx } from '@/lib/server/db';
import { withFiles } from '@/lib/server/files';
import { PUBLIC_URL } from '@/lib/server/origin';
import { createTeam, invite, join, membership, needTeam } from '@/lib/server/teams';
import { needPlan, stopPlan, syncSeats } from '@/lib/server/team-plan';
import { runs } from '@/lib/teams';
const go = async (id: string | null) => { const c = await cookies(); if (id) c.set(WORKSPACE, `team:${id}`, { httpOnly: true, sameSite: 'lax', secure: PUBLIC_URL.startsWith('https'), path: '/', maxAge: 30 * 86400 }); else c.delete(WORKSPACE); };
const role = z.enum(['admin', 'editor', 'approver', 'reviewer']), name = z.string().trim().min(1, 'Give the team a name').max(60), team = z.uuid();
/* Each action names its team, so nothing depends on which workspace is open in another tab. */
export const GET = route(async (req, x) => { if ((await x.params).action !== 'notes') throw new HttpError(404, 'Not found.', 'missing'); const u = await requireReal(); void req; return json({ notes: await q('select n.id, n.body, n.design_id as "design", n.team_id as "team", n.read_at as "readAt", n.created_at as "createdAt" from person_notes n where n.user_id = $1 order by n.created_at desc limit 20', [u.id]) }); });
export const POST = route(async (req, x) => {
  const u = await requireReal(); switch ((await x.params).action) {
    case 'create': { limit(`team:${u.id}`, 10, 3600e3); const b = await body(req, z.object({ name })), id = await createTeam(u, b.name); await go(id); return json({ id }, { status: 201 }); }
    case 'open': { const b = await body(req, z.object({ team: team.nullable() })); if (b.team && !(await membership(u.id, b.team))) throw new HttpError(404, 'You are not in that team.', 'missing'); await go(b.team); return json({ ok: true }); }
    case 'rename': { const b = await body(req, z.object({ team, name })); await needTeam(u.id, b.team, runs); await q('update teams set name = $2 where id = $1', [b.team, b.name]); return json({ ok: true }); }
    case 'invite': { limit(`invite:${u.id}`, 40, 3600e3); const b = await body(req, z.object({ team, email: z.email('Enter an email address').trim().toLowerCase().max(200), role })), m = await needTeam(u.id, b.team, runs); await needPlan(b.team); return json(await invite(u, b.team, m.name, b.email, b.role), { status: 201 }); }
    case 'uninvite': { const b = await body(req, z.object({ team, id: z.uuid() })); await needTeam(u.id, b.team, runs); await q('delete from team_invites where id = $1 and team_id = $2', [b.id, b.team]); return json({ ok: true }); }
    case 'join': { limit(`join:${u.id}`, 20, 600e3); const b = await body(req, z.object({ token: z.string().min(10).max(100) })); const t = await join(u, b.token); await go(t); await syncSeats(t); return json({ ok: true }); }
    case 'role': { const b = await body(req, z.object({ team, id: z.uuid(), role })); await needTeam(u.id, b.team, runs); if (b.id === u.id) throw new HttpError(409, 'Somebody else has to change your role.', 'self'); if (!(await q(`update team_members set role = $3 where team_id = $1 and user_id = $2 and role <> 'owner' returning user_id`, [b.team, b.id, b.role])).length) throw new HttpError(409, 'The owner keeps their role until they hand over the team.', 'owner'); return json({ ok: true }); }
    case 'handover': { const b = await body(req, z.object({ team, id: z.uuid() })); await needTeam(u.id, b.team, (r) => r === 'owner'); const [o] = await q<{ plan: string; own: boolean }>('select u.plan, t.own_plan as own from team_members m join users u on u.id = m.user_id join teams t on t.id = m.team_id where m.team_id = $1 and m.user_id = $2', [b.team, b.id]); if (!o || b.id === u.id) throw new HttpError(404, 'That person is not in the team.', 'missing'); if (o.plan !== 'pro' && !o.own) throw new HttpError(409, 'The new owner needs Pro, because the team runs on their plan.', 'plan'); await tx(async (t) => { await t(`update team_members set role = 'admin' where team_id = $1 and user_id = $2`, [b.team, u.id]); await t(`update team_members set role = 'owner' where team_id = $1 and user_id = $2`, [b.team, b.id]); await t('update teams set owner_id = $2 where id = $1', [b.team, b.id]); }); return json({ ok: true }); }
    case 'remove': { const b = await body(req, z.object({ team, id: z.uuid() })), self = b.id === u.id; await needTeam(u.id, b.team, self ? () => true : runs); if (!(await q(`delete from team_members where team_id = $1 and user_id = $2 and role <> 'owner' returning user_id`, [b.team, b.id])).length) throw new HttpError(409, self ? 'Hand the team over first, or delete it.' : 'The owner cannot be removed.', 'owner'); if (self) await go(null); await syncSeats(b.team); return json({ ok: true }); }
    case 'delete': { const b = await body(req, z.object({ team, name })), m = await needTeam(u.id, b.team, (r) => r === 'owner'); if (b.name !== m.name) throw new HttpError(400, 'Type the exact name of the team.', 'invalid'); await stopPlan(b.team); /* The account row of the team takes all of its work along. */ await withFiles(b.team, () => q('delete from users where id = $1 and team_space', [b.team])); await go(null); return json({ ok: true }); }
    case 'read': await q('update person_notes set read_at = now() where user_id = $1 and read_at is null', [u.id]); return json({ ok: true });
  } throw new HttpError(404, 'Not found.', 'missing');
});
