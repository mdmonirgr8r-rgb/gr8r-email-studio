import { PUBLIC_URL } from './origin';
import { cookies } from 'next/headers';
import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { q } from './db';
import { HttpError } from './http';
import { pull } from './demo-store';
import type { About } from '../about';
import { LIMITS, type Plan } from '../plans';
import { mayWrite, TEAM_ROLES, type TeamRole } from '../teams';
import { current } from './request';
import { site } from './site';
import { demoAccount, demoToken, demoTokenEnd, guestOf, guestToken, GUESTS, hasTestPro, testStage } from './testing';
const scrypt = promisify(_scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
export const COOKIE = 'gr8r_email_session', DAYS = 30;
export const WORKSPACE = 'gr8r_email_workspace';
/** Says only that somebody is signed in, so the pages of the website can offer the way back into the app. It opens nothing. */
export const HINT = 'gr8r_in';
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export interface User { id: string; email: string; name: string; plan: Plan; created_at: string; stripe_customer: string | null; plan_until: string | null; avatar?: string | null; mail_off?: string[]; about?: About; /** Signs in with a password too. */ has_pass?: boolean; testing?: boolean; temp_pass?: boolean; granted?: boolean; suspended_at?: string | null; /** The workspace with invented data is open. Its id is the one of that workspace, the plan is the one of the person. */ sample?: boolean; /** A team is open. `id` is the one of the team then, and `real` the one of the person. */ team?: { id: string; name: string; role: TeamRole }; real?: string }
/** Every query that loads a person uses these columns and then entitle(), so the plan is decided in one place. */
export const userCols = (a = 'users') => `${['id', 'email', 'name', 'plan', 'created_at', 'stripe_customer', 'plan_until', 'temp_pass', 'suspended_at', 'avatar', 'mail_off', 'about'].map((c) => `${a}.${c}`).join()}, ${a}.pass is not null as has_pass, exists (select 1 from test_access ta where ta.user_id = ${a}.id) as granted`;
export const entitle = (u: User): User => (u.plan !== 'pro' && hasTestPro(u) ? { ...u, plan: 'pro', testing: true } : u);
/** A password that was made for testing opens nothing outside of testing, and a suspended account opens nothing at all. */
export const blocked = (u: User) => !!u.suspended_at || (!!u.temp_pass && !testStage());
export async function hashPassword(p: string) { const s = randomBytes(16); return `${s.toString('hex')}:${(await scrypt(p, s, 64)).toString('hex')}`; }
export async function checkPassword(p: string, stored: string) { const [s, h] = stored.split(':'); return timingSafeEqual(await scrypt(p, Buffer.from(s, 'hex'), 64), Buffer.from(h, 'hex')); }
const keep = async (token: string, expires: Date) => { const c = await cookies(), o = { sameSite: 'lax' as const, secure: PUBLIC_URL.startsWith('https'), path: '/', expires }; c.set(COOKIE, token, { ...o, httpOnly: true }); c.set(HINT, '1', o); };
/** Tells the website that the app has somebody signed in. It opens nothing by itself. */
export async function hint() { const c = await cookies(); if (c.get(HINT)?.value !== '1') c.set(HINT, '1', { sameSite: 'lax', secure: PUBLIC_URL.startsWith('https'), path: '/', maxAge: DAYS * 86400 }); }
export async function startSession(userId: string, demo = false) {
  const token = demo ? demoToken(DAYS) : randomBytes(32).toString('base64url'), expires = new Date(Date.now() + DAYS * 864e5);
  await q('insert into sessions values ($1,$2,$3)', [sha(token), userId, expires]); await q('update users set last_login_at = now() where id = $1', [userId]);
  await q('delete from sessions where expires_at < now()');
  await keep(token, expires);
}
/** Makes the account of a demo visitor, or brings it back after the test database was emptied. Its password is random and known to nobody. */
export async function putGuestRow(id: string) { await q('insert into users (id,email,name,pass,temp_pass) values ($1,$2,$3,$4,true) on conflict do nothing', [id, `${id}${GUESTS}`, 'Demo', await hashPassword(randomBytes(24).toString('hex'))]); }
async function putGuest(id: string, token: string, end: Date) { await putGuestRow(id); await q('insert into sessions select $1, id, $3 from users where id = $2 on conflict do nothing', [sha(token), id, end]); }
export async function startGuest(): Promise<User> { const { id, token } = guestToken(DAYS), end = guestOf(token)!.end; await putGuest(id, token, end); await keep(token, end); const [u] = await q<User>(`select ${userCols()} from users where id = $1`, [id]); return entitle(u); }
export async function endSession() { const c = await cookies(), t = c.get(COOKIE)?.value; if (t) await q('delete from sessions where token_hash = $1', [sha(t)]); c.delete(COOKIE); c.delete(WORKSPACE); c.delete(HINT); }
/** Makes the demo account when it is missing. One whose password was changed is left alone. */
export async function putDemo() { const d = demoAccount(); if (d && !(await q('select 1 from users where email = $1 and not temp_pass', [d.email])).length) await q('insert into users (email,name,pass,temp_pass) values ($1,$2,$3,true) on conflict (email) do update set pass = excluded.pass where users.temp_pass', [d.email, 'Demo Pro', await hashPassword(d.password)]); }
/** Brings a signed demo login back after the test database was emptied. */
async function revive(token: string) { const guest = guestOf(token); if (guest) { await putGuest(guest.id, token, guest.end); return true; } const end = demoTokenEnd(token); if (!end) return false; await putDemo(); return (await q('insert into sessions select $1, id, $3 from users where email = $2 and temp_pass on conflict do nothing returning user_id', [sha(token), demoAccount()!.email, end])).length > 0; }
/** The person who is signed in, whichever workspace is open. For the account itself: password, billing, keys, connected apps. */
export async function realUser(): Promise<User | null> {
  const t = (await cookies()).get(COOKIE)?.value; if (!t) return null;
  const find = () => q<User>(`select ${userCols('u')} from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [sha(t)]); let [u] = await find(); if (!u && /^(demo|guest)\./.test(t)) { await revive(t); [u] = await find(); } const guest = u && guestOf(t); if (guest) await pull(guest.id);
  if (!u || blocked(u)) return null; /* Limits and prices that staff changed count from the first request of a server. */ await site().catch(() => null); return entitle(u);
}
/** Whose data is on the screen. In the sample workspace that is the sample account, so real and invented data never meet in a query. */
export async function currentUser(): Promise<User | null> {
  const u = await realUser(), w = u && (await cookies()).get(WORKSPACE)?.value; if (!u || !w) return u; const team = /^team:([\da-f-]{36})$/.exec(w)?.[1]; if (team) return inTeam(u, team); if (w !== 'sample') return u; const [s] = await q<{ id: string }>('select id from users where sample_of = $1', [u.id]); return s ? { ...u, id: s.id, stripe_customer: null, sample: true } : u;
}
/** The person inside a team: the work of the team, the plan of its owner, the rights of the role. Somebody who was taken out is back in their own workspace. */
async function inTeam(u: User, id: string): Promise<User> {
  const [t] = await q<User & { team: string; own_plan: boolean; paid: boolean; role: TeamRole }>(`select ${userCols('o')}, t.name as team, t.own_plan, t.paid, m.role from teams t join team_members m on m.team_id = t.id and m.user_id = $2 join users o on o.id = t.owner_id where t.id = $1`, [id, u.id]); if (!t) return u;
  const req = current.getStore(), url = req && new URL(req.url); if (url && !mayWrite(t.role, req.method, url.pathname.replace(/^\/api\//, ''), url.searchParams.has('forever'))) throw new HttpError(403, `As ${TEAM_ROLES[t.role].toLowerCase()} of ${t.team} you cannot change this.`, 'role');
  return { ...u, id, real: u.id, plan: blocked(t) ? 'free' : t.own_plan ? (t.paid ? 'pro' : 'free') : entitle(t).plan, stripe_customer: null, plan_until: null, team: { id, name: t.team, role: t.role } };
}
export async function requireReal() { const u = await realUser(); if (!u) throw new HttpError(401, 'Sign in to do that.', 'signin'); return u; }
export async function requireUser() { const u = await currentUser(); if (!u) throw new HttpError(401, 'Sign in to do that.', 'signin'); return u; }
export const limits = (u: { plan: Plan } | null) => LIMITS[u?.plan ?? 'free'];
export const needPro = (what: string) => new HttpError(402, `${what} is part of Pro.`, 'upgrade');
export const publicUser = (u: User) => ({ id: u.id, email: u.email, name: u.name, plan: u.plan, createdAt: u.created_at, planUntil: u.plan_until, billing: !!u.stripe_customer, testing: !!u.testing, avatar: u.avatar ?? null, mailOff: u.mail_off ?? [], about: u.about ?? {}, password: !!u.has_pass, sample: !!u.sample, team: u.team ?? null, person: u.real ?? u.id, canTest: testStage() === 'local' && u.plan !== 'pro' });
/** API keys: only a hash is stored. Access ends the moment the owner's plan does. */
export async function keyUser(req: Request): Promise<User> {
  const k = /^Bearer\s+(lum_[\w-]{20,})$/i.exec(req.headers.get('authorization') ?? '')?.[1];
  if (!k) throw new HttpError(401, 'Send your key as "Authorization: Bearer lum_…".', 'unauthorized', { 'WWW-Authenticate': 'Bearer' });
  const [u] = await q<User>(`update api_keys k set last_used_at = now() from users u where k.hash = $1 and u.id = k.user_id returning ${userCols('u')}`, [sha(k)]);
  if (!u || blocked(u)) throw new HttpError(401, 'That API key is not valid.', 'unauthorized', { 'WWW-Authenticate': 'Bearer' });
  const e = entitle(u); if (!limits(e).api) throw needPro('API access');
  return e;
}
