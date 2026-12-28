import { randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { may, type Perm, type Role } from '@/lib/admin';
import { qrPng } from '@/lib/email/qr';
import { COOKIE, realUser, sha, type User } from './auth';
import { q, tx, type Db } from './db';
import { HttpError, ip } from './http';
import { open, seal } from './secrets';
import { isOwner } from './testing';
import { check, newSecret, otpauth } from './totp';
export interface Admin { id: string; email: string; name: string; role: Role; ip: string }
interface Row { user_id: string; role: Role; secret: string | null; enabled_at: string | null; last_step: string; recovery: string[]; tries: number; locked_until: string | null }
const HOURS = 8, gone = () => new HttpError(404, 'Not found.', 'missing');
const row = async (id: string): Promise<Row | null> => (await q<Row>('select * from admins where user_id = $1', [id]))[0] ?? null;
const session = async () => { const t = (await cookies()).get(COOKIE)?.value; if (!t) throw gone(); return sha(t); };
/** Every entry is written together with the change it is about. If one fails, neither happens. */
export const audit = (t: Db['q'], a: Admin, action: string, target = '', detail: object = {}) => t('insert into audit_log (actor_id, actor, role, action, target, detail, ip) values ($1,$2,$3,$4,$5,$6::jsonb,$7)', [a.id, a.email, a.role, action, target.slice(0, 300), JSON.stringify(detail), a.ip]);
export const change = <T>(a: Admin, action: string, target: string, detail: object, f: (t: Db['q']) => Promise<T>) => tx(async (t) => { const r = await f(t); await audit(t, a, action, target, detail); return r; });
/** The way in for every admin request. Someone without a role gets the answer of a page that does not exist. */
export async function requireAdmin(req: Request, p: Perm, /** Money and staff changes want a code that is not older than ten minutes. */ fresh = false): Promise<Admin> {
  const u = await realUser(), r = u && (await row(u.id)); if (!u || !r) throw gone(); const [ok] = await q<{ late: boolean }>(`select stepped_at < now() - interval '10 minutes' as late from admin_sessions where session_hash = $1 and user_id = $2 and expires_at > now()`, [await session(), u.id]); if (!ok || !r.enabled_at) throw new HttpError(401, 'Enter the code of your authenticator app.', 'second_step');
  if (!may(r.role, p)) throw new HttpError(403, 'Your role does not include this.', 'role'); if (fresh && ok.late) throw new HttpError(401, 'Enter a new code to go on.', 'fresh_step'); return { id: u.id, email: u.email, name: u.name, role: r.role, ip: ip(req) };
}
/** What the door shows. `claim` is only for the owner of the site, and only while there is no super admin. */
export async function door(): Promise<{ state: 'claim' | 'setup' | 'code' | 'in'; role?: Role; name: string; email: string; confirmed?: boolean }> {
  const u = await realUser(); if (!u) throw gone(); const r = await row(u.id); if (!r) { if (!(await canClaim(u))) throw gone(); const [v] = await q<{ v: string | null }>('select verified_at as v from users where id = $1', [u.id]); return { state: 'claim', name: u.name, email: u.email, confirmed: !!v?.v }; }
  if (!r.enabled_at) return { state: 'setup', role: r.role, name: u.name, email: u.email }; const [ok] = await q('select 1 from admin_sessions where session_hash = $1 and user_id = $2 and expires_at > now()', [await session(), u.id]); return { state: ok ? 'in' : 'code', role: r.role, name: u.name, email: u.email };
}
const canClaim = async (u: User) => isOwner(u) && !(await q(`select 1 from admins where role = 'super'`)).length;
/** The first super admin. The address alone proves nothing, because anyone can type it when signing up. So it has to be confirmed, or the setup code of the server has to be known. */
export async function claim(req: Request, code: string) {
  const u = await realUser(); if (!u || !(await canClaim(u))) throw gone(); const want = process.env.ADMIN_SETUP_CODE ?? '', [v] = await q<{ v: string | null }>('select verified_at as v from users where id = $1', [u.id]), same = want.length >= 16 && timingSafeEqual(Buffer.from(sha(code)), Buffer.from(sha(want))); if (!v?.v && !same) throw new HttpError(403, 'Confirm your email address first, or enter the setup code of this server.', 'claim');
  await tx(async (t) => { await t('select pg_advisory_xact_lock(716253843)'); if ((await t(`select 1 from admins where role = 'super'`)).length) throw gone(); await t(`insert into admins (user_id, role) values ($1,'super')`, [u.id]); await audit(t, { id: u.id, email: u.email, name: u.name, role: 'super', ip: ip(req) }, 'admin.claimed', u.email, { by: v?.v ? 'confirmed address' : 'setup code' }); });
}
/** A new secret for the authenticator app. It counts only after a first code from it was right. */
export async function setup() { const u = await realUser(), r = u && (await row(u.id)); if (!u || !r) throw gone(); if (r.enabled_at) throw new HttpError(409, 'Two step login is already on.', 'done'); const secret = newSecret(); await q('update admins set secret = $2, last_step = 0 where user_id = $1', [u.id, seal({ secret }, u.id)]); let qr = ''; try { qr = `data:image/png;base64,${Buffer.from(qrPng(otpauth(secret, u.email))).toString('base64')}`; } catch { /* a very long address does not fit, the key can be typed */ } return { secret: secret.match(/.{4}/g)!.join(' '), qr }; }
/** Checks a code, or a recovery code that works once. Six wrong ones close the door for ten minutes, on every server. */
export async function enter(req: Request, code: string): Promise<{ recovery?: string[] }> {
  const u = await realUser(), h = await session(); if (!u) throw gone(); const res = await tx(async (t): Promise<{ bad?: HttpError; recovery?: string[] }> => {
    const [r] = await t<Row>('select * from admins where user_id = $1 for update', [u.id]); if (!r) return { bad: gone() }; const a: Admin = { id: u.id, email: u.email, name: u.name, role: r.role, ip: ip(req) }; if (r.locked_until && Date.parse(r.locked_until) > Date.now()) return { bad: new HttpError(429, 'Too many wrong codes. Try again in ten minutes.', 'locked') }; if (!r.secret) return { bad: new HttpError(400, 'Set up the authenticator app first.', 'setup') };
    const clean = code.replace(/[\s-]/g, '').toLowerCase(), step = check(open<{ secret: string }>(r.secret, u.id).secret, clean, Number(r.last_step)), spare = !step && r.enabled_at && r.recovery.includes(sha(clean)); if (!step && !spare) { const n = r.tries + 1; await t(`update admins set tries = $2, locked_until = $3 where user_id = $1`, [u.id, n >= 6 ? 0 : n, n >= 6 ? new Date(Date.now() + 600e3) : null]); await audit(t, a, n >= 6 ? 'admin.locked' : 'admin.wrong_code', u.email); return { bad: new HttpError(403, 'That code is not right. Codes change every 30 seconds.', 'code') }; }
    const first = !r.enabled_at, codes = first ? Array.from({ length: 8 }, () => randomBytes(5).toString('hex')) : undefined; await t(`update admins set tries = 0, locked_until = null, last_step = greatest(last_step, $2), enabled_at = coalesce(enabled_at, now()), recovery = $3 where user_id = $1`, [u.id, step, codes ? codes.map(sha) : spare ? r.recovery.filter((x) => x !== sha(clean)) : r.recovery]);
    await t('delete from admin_sessions where expires_at < now()'); await t(`insert into admin_sessions (session_hash, user_id, expires_at) values ($1,$2, now() + interval '${HOURS} hours') on conflict (session_hash) do update set expires_at = excluded.expires_at, stepped_at = now()`, [h, u.id]); await audit(t, a, first ? 'admin.two_step_on' : spare ? 'admin.in_with_recovery_code' : 'admin.in', u.email); return { recovery: codes?.map((c) => `${c.slice(0, 5)}-${c.slice(5)}`) };
  }); if (res.bad) throw res.bad; return res;
}
export async function leave() { await q('delete from admin_sessions where session_hash = $1', [await session()]); }
