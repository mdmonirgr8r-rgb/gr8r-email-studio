import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import type { TeamRole } from '@/lib/teams';
import { putGuestRow, startGuest, WORKSPACE, type User } from './auth';
import { q, storageMode, tx } from './db';
import { PUBLIC_URL } from './origin';
import { putEmails } from './sample';
import { createTeam } from './teams';
import { testStage } from './testing';
/**
 * Four people to sign in as on a test site, one for each kind of right in a team. They have no account in the database. Each sign in opens a new team with sample emails,
 * for that visitor alone, so two visitors never see each other's work. Their addresses end in .test, which nobody can own, and the word below is printed on the page for everyone.
 * On a production deployment none of this exists: testStage() is null there, and the addresses are strangers like any other.
 */
export const PEOPLE_WORD = 'letterplate-demo';
const PEOPLE: { email: string; name: string; role: TeamRole }[] = [{ email: 'rafi@gr8r.test', name: 'Rafi', role: 'owner' }, { email: 'elena@gr8r.test', name: 'Elena', role: 'admin' }, { email: 'sam@gr8r.test', name: 'Sam', role: 'editor' }, { email: 'priya@gr8r.test', name: 'Priya', role: 'reviewer' }];
export const people = () => (testStage() && storageMode() !== 'demo' ? { list: PEOPLE, word: PEOPLE_WORD } : null);
export const personOf = (email: string) => people()?.list.find((p) => p.email === email) ?? null;
export async function startPerson(p: { name: string; role: TeamRole }): Promise<User> {
  const me = await startGuest(); await q('update users set name = $2 where id = $1', [me.id, p.name]); let owner = me; if (p.role !== 'owner') { const id = randomUUID(); await putGuestRow(id); owner = { ...me, id }; }
  const team = await createTeam(owner, 'Sample team'); await tx(async (t) => { await t('update teams set own_plan = false where id = $1', [team]); if (owner !== me) await t('insert into team_members (team_id, user_id, role) values ($1,$2,$3)', [team, me.id, p.role]); await putEmails(t, team, ['product-announcement', 'weekly-digest', 'new-collection', 'event-registration']); });
  (await cookies()).set(WORKSPACE, `team:${team}`, { httpOnly: true, sameSite: 'lax', secure: PUBLIC_URL.startsWith('https'), path: '/', maxAge: 30 * 86400 }); return { ...me, name: p.name };
}
