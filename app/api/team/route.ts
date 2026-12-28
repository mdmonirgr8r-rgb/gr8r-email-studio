import { json, route } from '@/lib/server/http';
import { currentUser, realUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { teamsOf } from '@/lib/server/teams';
/** The teams of this person, and the people of the one that is open. */
export const GET = route(async () => {
  const me = await realUser(); if (!me) return json({ teams: [], open: null }); const teams = await teamsOf(me.id), u = await currentUser(), t = u?.team; if (!t) return json({ teams, open: null });
  const [members, invites] = await Promise.all([q('select u.id, u.name, u.email, m.role, m.created_at as "createdAt" from team_members m join users u on u.id = m.user_id where m.team_id = $1 order by m.created_at', [t.id]), t.role === 'owner' || t.role === 'admin' ? q('select id, email, role, expires_at as "expiresAt" from team_invites where team_id = $1 and expires_at > now() order by created_at', [t.id]) : []]); return json({ teams, open: { ...t, members, invites } });
});
