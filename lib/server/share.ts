import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { edits } from '@/lib/teams';
import { higher, reaches, RIGHTS, type Ask, type Person, type Rank, type Right, type ShareState } from '@/lib/share';
import { checkPassword, hashPassword, limits, needPro, requireReal, requireUser, sha, type User } from './auth';
import { q, tx } from './db';
import { pullShared } from './demo-store';
import { ownDesign, type DesignRow } from './email';
import { HttpError } from './http';
import { canVerify, postNote } from './mail';
import { PUBLIC_URL } from './origin';
import { shared } from './rate';
import { membership } from './teams';
/* A link shows an email. An invitation by address opens it for one person. Every right is checked here, for the pages and for the API. */
const UUID = /^[\da-f]{8}-[\da-f-]{27}$/i;
/** What somebody was invited for. A person whose address is confirmed joins with the first visit. */
async function invited(me: User, id: string): Promise<{ role: Right; owner: string } | null> {
  const [p] = await q<{ id: string; role: Right; owner: string; joined: string | null }>(`select p.id, p.role, d.user_id as owner, p.user_id as joined from email_people p join email_designs d on d.id = p.design_id and d.deleted_at is null where p.design_id = $1 and (p.user_id = $2 or (p.user_id is null and p.email = lower($3) and exists (select 1 from users where id = $2 and verified_at is not null)))`, [id, me.id, me.email]);
  if (!p) return null; if (!p.joined) await q('update email_people set user_id = $2, joined_at = now(), token_hash = null where id = $1 and user_id is null', [p.id, me.id]); return p;
}
/** Opens an email for its owner, the team it belongs to, or somebody who was invited. `u` is the account that the email hangs on, and `real` the person at the screen. */
export async function openDesign(id: string, need: Right): Promise<{ u: User; d: DesignRow; role: Rank }> {
  const me = await requireReal(), p = UUID.test(id) ? await invited(me, id) : null;
  if (p && p.owner !== me.id && !(await membership(me.id, p.owner))) { if (!reaches(p.role, need)) throw new HttpError(403, `You ${RIGHTS[p.role]} here. Ask the owner if you should ${need === 'edit' ? 'change this email' : 'comment'}.`, 'role'); const u: User = { ...me, id: p.owner, real: me.id, team: undefined, sample: undefined }; return { u, d: await ownDesign(u, id), role: p.role }; }
  const u = await requireUser(); return { u, d: await ownDesign(u, id), role: 'owner' };
}
/** Somebody besides the owner can change this email, so the editor asks for changes of others. */
export const together = async (id: string) => (await q(`select 1 from email_people where design_id = $1 and role = 'edit' and user_id is not null limit 1`, [id])).length > 0;
interface Row { id: string; name: string; rev: number; owner: string; by: string; mode: 'view' | 'comment' | null; pass: string | null; ends: string | null; copy: boolean | null }
export interface Look { id: string; name: string; /** Who shares it: a person or a team. */ by: string; rev: number; owner: string; role: Rank; /** Viewers get a button that copies the HTML. */ copy: boolean }
const find = async (key: string) => (await q<Row>(`select d.id, d.name, d.rev, d.user_id as owner, coalesce(t.name, u.name) as by, s.mode, s.pass, s.ends_at as ends, s.copy from email_designs d join users u on u.id = d.user_id left join teams t on t.id = d.user_id left join email_shares s on s.design_id = d.id where d.deleted_at is null and ${UUID.test(key) ? 'd.id = $1::uuid' : 'd.share_token = $1'}`, [key]))[0] ?? null;
const jar = (id: string) => `gr8r_v_${id.slice(0, 8)}`, proof = (d: Row) => sha(`${d.id}:${d.pass}`);
/** What a visitor may see behind an address. The key is the link, or the id of the email for people who were invited. As a visitor, one's own rights do not count. */
export async function look(key: string, me: User | null, visitor = false): Promise<Look | 'missing' | 'private' | 'pass' | 'ended'> {
  if (!/^[\w-]{10,60}$/.test(key)) return 'missing'; const byId = UUID.test(key); if (!byId) await pullShared(key); const d = await find(key); let mine: Rank | null = null;
  if (d && me && !visitor) { if (d.owner === me.id) mine = 'owner'; else { const m = await membership(me.id, d.owner); mine = m ? (edits(m.role) ? 'owner' : 'comment') : (await invited(me, d.id))?.role ?? null; } }
  const base = d && { id: d.id, name: d.name, by: d.by, rev: d.rev, owner: d.owner, copy: !!d.copy };
  if (byId) return base && mine ? { ...base, role: mine, copy: base.copy || reaches(mine, 'edit') } : 'private'; if (!d || !base) return 'missing'; const link: Right = d.mode ?? 'view';
  if (mine) return { ...base, role: higher(mine, link) }; if (d.ends && new Date(d.ends) < new Date()) return 'ended';
  if (d.pass && (await cookies()).get(jar(d.id))?.value !== proof(d)) return 'pass'; return { ...base, role: link };
}
/** Takes the passcode of a link and remembers it in this browser for a day. Ten tries in ten minutes, and a hundred an hour for the email. */
export async function unlock(key: string, pass: string, from: string) {
  await pullShared(key); const d = UUID.test(key) ? null : await find(key); if (!d) throw new HttpError(404, 'This link is off or was never valid.', 'missing'); if (!d.pass) return;
  await shared(`pass:${d.id}:${from}`, 10, 600, 'Too many wrong passcodes.'); await shared(`pass:${d.id}`, 100, 3600, 'Too many wrong passcodes.'); if (!(await checkPassword(pass, d.pass))) throw new HttpError(403, 'That passcode is not right.', 'pass');
  (await cookies()).set(jar(d.id), proof(d), { httpOnly: true, sameSite: 'lax', secure: PUBLIC_URL.startsWith('https'), path: '/', maxAge: 86400 });
}
/** Asks the owner for access. The answer is the same whether the email exists or not, so nobody can try out addresses. */
export async function ask(key: string, me: User, role: Right, note: string) {
  await shared(`ask:${me.id}`, 10, 3600, 'Too many requests.'); const d = /^[\w-]{10,60}$/.test(key) ? await find(key) : null; if (!d || d.owner === me.id) return; const has = (await invited(me, d.id))?.role; if (has && reaches(has, role)) return;
  const [n] = await q<{ fresh: boolean }>('insert into email_asks (design_id, user_id, role, note) values ($1,$2,$3,$4) on conflict (design_id, user_id) do update set role = excluded.role, note = excluded.note returning xmax = 0 as fresh', [d.id, me.id, role, note]); if (!n.fresh) return;
  const text = `${me.name} asks to ${role} “${d.name}”`, to = (await q<{ id: string }>(`select $1::uuid as id where not exists (select 1 from teams where id = $1) union select user_id from team_members where team_id = $1 and role in ('owner','admin','editor')`, [d.owner])).map((x) => x.id), team = (await q('select 1 from teams where id = $1', [d.owner])).length ? d.owner : null; await note1(to, d, team, text, note, `/editor/${d.id}?do=share`);
}
/** A line in the app, and an email where the site can send. Mail that fails never breaks what was done. */
async function note1(to: string[], d: { id: string }, team: string | null, text: string, more: string, path: string) {
  if (!to.length) return; await q('insert into person_notes (user_id, team_id, design_id, body) select x, $2, $3, $4 from unnest($1::uuid[]) x', [to, team, d.id, text.slice(0, 300)]); if (!canVerify()) return;
  const l = await q<{ email: string }>('select email from users where id = any($1::uuid[]) and verified_at is not null and not team_space and not (\'access\' = any(mail_off))', [to]); await Promise.all(l.map((p) => postNote(p.email, text.slice(0, 150), more ? `${text}\n\n${more}` : text, `${PUBLIC_URL}${path}`, 'Open the email', true).catch(() => { /* it is in the app */ })));
}
export async function shareState(u: User, d: DesignRow, role: Rank): Promise<ShareState> {
  const [[s], people, asks, [o], [t]] = await Promise.all([
    q<{ mode: 'view' | 'comment'; pass: boolean; endsAt: string | null; copy: boolean }>('select mode, pass is not null as pass, ends_at as "endsAt", copy from email_shares where design_id = $1', [d.id]),
    q<Person>('select p.id, p.email, u.name, p.role, p.user_id is not null as joined from email_people p left join users u on u.id = p.user_id where p.design_id = $1 order by p.created_at', [d.id]),
    role === 'owner' ? q<Ask>('select a.id, u.name, u.email, a.role, a.note, a.created_at as "createdAt" from email_asks a join users u on u.id = a.user_id where a.design_id = $1 order by a.created_at', [d.id]) : Promise.resolve([] as Ask[]),
    q<{ name: string; email: string; id: string }>('select u.id, u.name, u.email from users u where u.id = coalesce((select owner_id from teams where id = $1), $1)', [u.id]), q<{ name: string; people: number }>('select name, (select count(*)::int from team_members where team_id = t.id) as people from teams t where id = $1', [u.id])]);
  return { on: !!d.shareToken, token: d.shareToken, mode: s?.mode ?? 'view', pass: !!s?.pass, endsAt: s?.endsAt ?? null, copy: !!s?.copy, owner: { name: o.name, email: o.email, me: o.id === (u.real ?? u.id) }, team: t ?? null, people, asks, manage: role === 'owner' && (!u.team || edits(u.team.role)), mail: canVerify() };
}
export interface LinkChange { on?: boolean; mode?: 'view' | 'comment'; pass?: string | null; /** Days from now, or never. */ days?: number | null; copy?: boolean }
/** Changes the link. Looking is free. Comments, a passcode and an end date are part of Pro. Turning a link off ends it at once, and the next one has a new address. */
export async function setLink(u: User, d: DesignRow, c: LinkChange): Promise<string | null> {
  if (c.on && u.sample) throw new HttpError(403, 'Sample emails stay in here. Go back to your own workspace to share one.', 'sample');
  if (!limits(u).sharing) { if (c.mode === 'comment') throw needPro('A link that people can comment on'); if (c.pass) throw needPro('A passcode'); if (c.days) throw needPro('A link that ends by itself'); }
  const pass = c.pass ? await hashPassword(c.pass) : null; return tx(async (t) => {
    await t('insert into email_shares (design_id) values ($1) on conflict do nothing', [d.id]); await t(`update email_shares set mode = coalesce($2, mode), pass = case when $3 then $4 else pass end, ends_at = case when $5 then now() + make_interval(days => $6) else ends_at end, copy = coalesce($7, copy), updated_at = now() where design_id = $1`, [d.id, c.mode ?? null, c.pass !== undefined, pass, c.days !== undefined, c.days ?? null, c.copy ?? null]);
    /* A link that ended starts again without its old end. */ if (c.on && !d.shareToken) await t('update email_shares set ends_at = case when ends_at < now() then null else ends_at end where design_id = $1', [d.id]);
    if (c.on === undefined) return d.shareToken; const [r] = await t<{ token: string | null }>(`update email_designs set share_token = ${c.on ? 'coalesce(share_token, $2)' : 'case when $2::text is null then null end'} where id = $1 returning share_token as token`, [d.id, c.on ? randomBytes(18).toString('base64url') : null]); return r.token;
  });
}
const PEOPLE = 50;
/** Invites one address. The link works once, and only for that address, so it can travel by any way. */
export async function inviteTo(u: User, d: DesignRow, email: string, role: Right): Promise<{ email: string; path: string; sent: boolean }> {
  if (u.sample) throw new HttpError(403, 'Sample emails stay in here. Go back to your own workspace to share one.', 'sample'); const me = u.real ?? u.id; await shared(`invite:${me}`, 60, 3600, 'Too many invitations.');
  const [w] = await q<{ email: string }>('select email from users where id = $1', [me]); if (w?.email.toLowerCase() === email) throw new HttpError(400, 'This is your own address.', 'own'); const [{ n }] = await q<{ n: number }>('select count(*)::int as n from email_people where design_id = $1 and email <> $2', [d.id, email]); if (n >= PEOPLE) throw new HttpError(409, `An email can be shared with ${PEOPLE} people.`, 'limit');
  const token = randomBytes(24).toString('base64url'), [p] = await q<{ user: string | null }>(`insert into email_people (design_id, email, role, token_hash, invited_by) values ($1,$2,$3,$4,$5) on conflict (design_id, email) do update set role = excluded.role, token_hash = case when email_people.user_id is null then excluded.token_hash end returning user_id as "user"`, [d.id, email, role, sha(token), me]);
  const path = p.user ? `/v/${d.id}` : `/v/${d.id}?invite=${token}`, text = `${u.name} invites you to ${role === 'edit' ? 'work on' : role === 'comment' ? 'comment on' : 'look at'} “${d.name}”`; await q('delete from email_asks a using users x where a.design_id = $1 and x.id = a.user_id and lower(x.email) = $2', [d.id, email]);
  /* Somebody with an account here also gets a line in the app. */ const [x] = await q<{ id: string }>('select id from users where lower(email) = $1 and verified_at is not null', [email]); if (x) await q('insert into person_notes (user_id, design_id, body) values ($1,$2,$3)', [x.id, d.id, text.slice(0, 300)]);
  const sent = canVerify() && (await postNote(email, text.slice(0, 150), `${text} in Gr8r Email Studio.`, `${PUBLIC_URL}${path}`, 'Open the email').then(() => true, () => false)); return { email, path, sent };
}
/** What an invitation is for, for the page that asks the person to sign in. */
export const readInvite = async (id: string, token: string) => (UUID.test(id) && token ? (await q<{ id: string; email: string; role: Right; name: string; by: string }>('select p.id, p.email, p.role, d.name, coalesce(u.name, $3) as by from email_people p join email_designs d on d.id = p.design_id and d.deleted_at is null left join users u on u.id = p.invited_by where p.design_id = $1 and p.token_hash = $2 and p.user_id is null', [id, sha(token), 'Somebody']))[0] ?? null : null);
/** The right address plus the link proves that the person reads that inbox. */
export async function join(me: User, id: string, token: string): Promise<boolean> { const i = await readInvite(id, token); if (!i || i.email !== me.email.toLowerCase()) return false; return (await q('update email_people set user_id = $2, joined_at = now(), token_hash = null where id = $1 and user_id is null returning id', [i.id, me.id])).length > 0; }
const person = async (id: string) => { const [p] = await q<{ design: string; user: string | null; email: string; role: Right }>('select design_id as design, user_id as "user", email, role from email_people where id = $1', [id]); if (!p) throw new HttpError(404, 'This person has no access any more.', 'missing'); return p; };
export async function setRole(u: User, id: string, role: Right | null) { const p = await person(id), d = await ownDesign(u, p.design); if (role) await q('update email_people set role = $2 where id = $1', [id, role]); else { await q('delete from email_people where id = $1', [id]); if (p.user) await q('delete from email_presence where design_id = $1 and user_id = $2', [d.id, p.user]); } return d; }
/** A new link for somebody who has not come yet. The old one stops. */
export async function again(u: User, id: string) { const p = await person(id), d = await ownDesign(u, p.design); if (p.user) throw new HttpError(409, 'This person is in already.', 'member'); return { d, ...(await inviteTo(u, d, p.email, p.role)) }; }
export async function decideAsk(u: User, id: string, role: Right | null) {
  const [a] = await q<{ design: string; user: string; email: string }>('select a.design_id as design, a.user_id as "user", x.email from email_asks a join users x on x.id = a.user_id where a.id = $1', [id]); if (!a) throw new HttpError(404, 'This request is gone.', 'missing'); const d = await ownDesign(u, a.design); await q('delete from email_asks where id = $1', [id]); if (!role) return d;
  await q(`insert into email_people (design_id, email, user_id, role, invited_by, joined_at) values ($1, lower($2), $3, $4, $5, now()) on conflict (design_id, email) do update set role = excluded.role, user_id = excluded.user_id, joined_at = now(), token_hash = null`, [d.id, a.email, a.user, role, u.real ?? u.id]); await note1([a.user], d, null, `You ${RIGHTS[role].replace('can ', 'can now ')} “${d.name}”`, '', `/v/${d.id}`); return d;
}
/** Hands an email to somebody who already has access. The old owner keeps the right to edit. */
export async function handOver(u: User, id: string) {
  const p = await person(id), d = await ownDesign(u, p.design); if (u.team) throw new HttpError(409, 'This email belongs to the team.', 'team'); if (!p.user) throw new HttpError(409, 'This person has not opened the invitation yet.', 'pending'); if ((await q(`select 1 from email_campaigns where design_id = $1 and status in ('scheduled','sending')`, [d.id])).length) throw new HttpError(409, 'A campaign with this email is on its way. Wait until it is out.', 'busy');
  await tx(async (t) => { await t(`update email_designs set user_id = $2, collection = '' where id = $1`, [d.id, p.user]); await t('delete from email_people where id = $1', [id]); await t(`insert into email_people (design_id, email, user_id, role, joined_at) select $1, lower(email), id, 'edit', now() from users where id = $2 on conflict (design_id, email) do update set role = 'edit', user_id = excluded.user_id, joined_at = now(), token_hash = null`, [d.id, u.id]); }); await note1([p.user], d, null, `${u.name} made you the owner of “${d.name}”`, '', `/editor/${d.id}`); return d;
}
/** Emails that others shared with this person. */
export const sharedWith = (me: { id: string }) => q(`select d.id, d.name, d.kind, '' as collection, null as "templateId", null as "shareToken", null as "archivedAt", d.rev, d.created_at as "createdAt", d.updated_at as "updatedAt", d.doc->>'subject' as subject, p.role as access, coalesce(t.name, o.name) as owner from email_people p join email_designs d on d.id = p.design_id and d.deleted_at is null join users o on o.id = d.user_id left join teams t on t.id = d.user_id where p.user_id = $1 order by d.updated_at desc limit 200`, [me.id]);
