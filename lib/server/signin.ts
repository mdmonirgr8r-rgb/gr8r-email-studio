import { cookies } from 'next/headers';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { blocked, entitle, hashPassword, publicUser, sha, startSession, userCols, type User } from './auth';
import { q, tx } from './db';
import { HttpError, ip } from './http';
import { canVerify, postNote, postSignIn } from './mail';
import { shared } from './rate';
import { site } from './site';
import { demoAccount, GUESTS } from './testing';
import { personOf, startPerson } from './people';
import { PUBLIC_URL } from './origin';
import { passwordProblem } from '@/lib/password';
/** Sign in without a password. A person proves an address with a code, a link or Google. Nobody outside learns whether the address has an account. */
export const MINUTES = 10, TRIES = 5, FIRST = 'gr8r_email_first', GSTATE = 'gr8r_email_google';
export const google = () => { const id = process.env.GOOGLE_CLIENT_ID, secret = process.env.GOOGLE_CLIENT_SECRET; return id && secret ? { id, secret, auth: process.env.GOOGLE_AUTH_URL || 'https://accounts.google.com/o/oauth2/v2/auth', token: process.env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token' } : null; };
/** What this server can offer. With neither, passwords stay the way in, so nobody is locked out while the mail service is not connected. */
export const ways = () => { const code = canVerify(), g = !!google(); return { code, google: g, password: !code && !g }; };
/** Only a path of this site, so a link can never lead somewhere else. */
export const safeNext = (v: unknown) => (typeof v === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(v) && v.length < 600 ? v : '');
const mark = (id: string, code: string) => createHash('sha256').update(`${id}:${code}`).digest('hex');
type Row = { id: string; email: string; user_id: string | null; next: string; code_hash: string; purpose: string };
const purposeText = { enter: 'sign in to Letterplate', address: 'confirm your new address', confirm: 'confirm this change to your account', reset: 'choose a new password' } as const;
const linkOf = (req: Request, purpose: keyof typeof purposeText, t: string) => { const at = PUBLIC_URL || new URL(req.url).origin; return purpose === 'enter' ? { link: `${at}/signin/link?t=${t}` } : purpose === 'reset' ? { link: `${at}/reset?t=${t}`, label: 'Or choose it on this page' } : { link: '' }; };
/** Makes a code, ends the older ones for the same address, and sends it. The answer is the same for every address. */
export async function sendSignIn(req: Request, o: { email: string; next?: string; purpose?: keyof typeof purposeText; user?: string }): Promise<{ id: string; /** Only for the sample accounts of a test site, which have no mailbox. */ shown?: string }> {
  const purpose = o.purpose ?? 'enter', person = !!personOf(o.email) && (purpose === 'enter' || purpose === 'reset'); if (!person && !canVerify()) throw new HttpError(503, 'Codes by email are not connected on this server yet.', 'not_configured');
  await shared(`code-ip:${ip(req)}`, 30, 3600, 'Too many codes from this connection.'); await shared(person ? `code:${ip(req)}:${o.email}` : `code:${o.email}`, 6, 1800, 'Too many codes for this address.');
  const code = String(randomInt(0, 1e6)).padStart(6, '0'), link = randomBytes(32).toString('base64url');
  const row = await tx(async (t) => { if (!person) await t('update signin_codes set used_at = now() where email = $1 and purpose = $2 and used_at is null', [o.email, purpose]); await t(`delete from signin_codes where created_at < now() - interval '1 day'`); const [r] = await t<{ id: string }>(`insert into signin_codes (purpose, email, user_id, code_hash, link_hash, next, expires_at) values ($1,$2,$3,'',$4,$5, now() + make_interval(mins => $6)) returning id`, [purpose, o.email, o.user ?? null, sha(link), safeNext(o.next), MINUTES]); await t('update signin_codes set code_hash = $2 where id = $1', [r.id, mark(r.id, code)]); return r; });
  if (person) return { id: row.id, shown: code }; await postSignIn(o.email, { code, what: purposeText[purpose], minutes: MINUTES, ...linkOf(req, purpose, link) }); return { id: row.id };
}
/** Checks a code. The try is counted before the comparison, so two requests at once cannot get an extra one. */
export async function useCode(id: string, code: string, purpose = 'enter', user: string | null = null): Promise<Row> {
  if (!/^[\da-f-]{36}$/i.test(id)) throw new HttpError(400, 'Ask for a new code.', 'expired');
  const [r] = await q<Row & { tries: number }>('update signin_codes set tries = tries + 1 where id = $1 and purpose = $2 and used_at is null and expires_at > now() and tries < $3 and user_id is not distinct from $4 returning id, email, user_id, next, code_hash, purpose, tries', [id, purpose, TRIES, user]);
  if (!r) { const [w] = await q<{ used: boolean; tries: number }>('select used_at is not null as used, tries from signin_codes where id = $1', [id]); throw new HttpError(400, w?.used ? 'This code was already used. Ask for a new one.' : w && w.tries >= TRIES ? 'Five wrong tries closed this code. Ask for a new one.' : 'This code is too old. Ask for a new one.', w?.used ? 'used' : w && w.tries >= TRIES ? 'locked' : 'expired'); }
  if (r.code_hash !== mark(r.id, code)) { const left = TRIES - r.tries; throw new HttpError(400, left ? `That code is not right. ${left === 1 ? 'One try' : `${left} tries`} left.` : 'Five wrong tries closed this code. Ask for a new one.', left ? 'invalid' : 'locked'); }
  const [once] = await q<Row>('update signin_codes set used_at = now() where id = $1 and used_at is null returning id, email, user_id, next, code_hash, purpose', [id]); if (!once) throw new HttpError(400, 'This code was already used. Ask for a new one.', 'used'); return once;
}
/** The address behind a link, without using it up. Programs that open links in emails for a check must not sign anybody in. */
export async function peekLink(token: string, purpose: 'enter' | 'reset' = 'enter') { const [r] = await q<{ email: string; used: boolean; old: boolean }>(`select email, used_at is not null as used, expires_at < now() as old from signin_codes where link_hash = $1 and purpose = $2`, [sha(token), purpose]); return r ?? null; }
export async function useLink(token: string, purpose: 'enter' | 'reset' = 'enter'): Promise<Row> { const [r] = await q<Row>(`update signin_codes set used_at = now() where link_hash = $1 and purpose = $3 and used_at is null and expires_at > now() and tries < $2 returning id, email, user_id, next, code_hash, purpose`, [sha(token), TRIES, purpose]); if (!r) throw new HttpError(400, 'This link no longer works. Ask for a new one.', 'expired'); return r; }
const cookie = (age: number) => ({ httpOnly: true, sameSite: 'lax' as const, secure: PUBLIC_URL.startsWith('https'), path: '/', maxAge: age });
/** The address is proven. An account opens, or the first questions come. */
export async function arrive(o: { email: string; next: string; name?: string; sub?: string }): Promise<{ user?: ReturnType<typeof publicUser>; first?: true; name?: string; next: string; /** An unproven password was taken away. */ dropped?: boolean }> {
  if (o.email.endsWith(GUESTS) || o.email.endsWith('.gr8r.invalid')) throw new HttpError(400, 'Enter a valid email address.', 'invalid'); const person = personOf(o.email); if (person) return { user: publicUser(await startPerson(person)), next: o.next };
  const [u] = await q<User & { verified_at: string | null }>(`select ${userCols()}, verified_at from users where email = $1 or ($2::text is not null and google_sub = $2) order by (google_sub is not distinct from $2) desc limit 1`, [o.email, o.sub ?? null]);
  if (u) {
    if (u.suspended_at) throw new HttpError(403, 'This account is suspended. Write to support to find out why.', 'suspended'); if (blocked(u)) throw new HttpError(403, 'This is a test account. It does not open here.', 'temporary');
    /* The address was never proven before. Whoever made the account with a password may not have owned it, so that password and its logins end now. */
    if (!u.verified_at) await tx(async (t) => { await t('update users set pass = null, verified_at = now() where id = $1', [u.id]); await t('delete from sessions where user_id = $1', [u.id]); });
    if (o.sub) await q('update users set google_sub = $2 where id = $1 and google_sub is null', [u.id, o.sub]); await startSession(u.id); return { user: publicUser(entitle({ ...u, has_pass: u.verified_at ? u.has_pass : false })), next: o.next, dropped: !u.verified_at && !!u.has_pass };
  }
  if (o.email === demoAccount()?.email) throw new HttpError(403, 'This is a test account. It does not open here.', 'temporary');
  if (!(await site()).flags.signups) throw new HttpError(403, 'New accounts are closed at the moment.', 'closed'); const token = randomBytes(32).toString('base64url');
  await q('delete from signin_firsts where expires_at < now()'); await q(`insert into signin_firsts (token_hash, email, name, google_sub, next, expires_at) values ($1,$2,$3,$4,$5, now() + interval '30 minutes')`, [sha(token), o.email, (o.name ?? '').slice(0, 80), o.sub ?? null, o.next]); (await cookies()).set(FIRST, token, cookie(1800)); return { first: true, name: o.name ?? '', next: o.next };
}
/* Forgot password. The page says the same for every address. The email does not, because only the owner of the mailbox reads it. */
export async function sendReset(req: Request, email: string, next: string): Promise<{ id: string; shown?: string }> {
  if (personOf(email)) return sendSignIn(req, { email, next, purpose: 'reset' }); if (!canVerify()) throw new HttpError(503, 'This site cannot send emails yet. Write to us and we will help you.', 'not_configured'); const [u] = await q('select 1 from users where email = $1', [email]); if (u) return sendSignIn(req, { email, next, purpose: 'reset' });
  /* No account. The same limits and the same kind of answer, and an email that explains why there is nothing to change. */ await shared(`code-ip:${ip(req)}`, 30, 3600, 'Too many codes from this connection.'); await shared(`code:${email}`, 6, 1800, 'Too many codes for this address.');
  try { await postNote(email, 'There is no Letterplate account with this address', 'Somebody asked for a new password for this address, but no account uses it. If that was you, try the address that you signed up with, or start a new account.\n\nIf it was not you, you can ignore this email.', `${PUBLIC_URL || new URL(req.url).origin}/signup`, 'Start an account'); } catch (e) { console.error('[gr8r-mail]', (e as Error).message); throw new HttpError(502, 'The code could not be sent. Try again in a minute.', 'provider'); }
  const [r] = await q<{ id: string }>(`insert into signin_codes (purpose, email, code_hash, link_hash, expires_at) values ('reset',$1,$2,$3, now() + make_interval(mins => $4)) returning id`, [email, sha(randomBytes(32).toString('hex')), sha(randomBytes(32).toString('hex')), MINUTES]); return { id: r.id };
}
/** The code of a forgotten password was right. It is used up now, and a key that only this page knows opens the last step, for ten more minutes. */
export async function openReset(id: string, code: string): Promise<{ token: string }> { const r = await useCode(id, code, 'reset'), token = randomBytes(32).toString('base64url'); await q(`insert into signin_codes (purpose, email, code_hash, link_hash, next, expires_at) values ('reset',$1,$2,$3,$4, now() + make_interval(mins => $5))`, [r.email, sha(randomBytes(32).toString('hex')), sha(token), r.next, MINUTES]); return { token }; }
/** Sets the new password for whoever holds the code or the link. The password is looked at first, so a weak one does not use the code up. It ends every login that is open, and tells the owner. */
export async function resetPassword(proof: { id: string; code: string } | { token: string }, password: string) {
  const [w] = 'token' in proof ? await q<{ email: string }>(`select email from signin_codes where link_hash = $1 and purpose = 'reset'`, [sha(proof.token)]) : await q<{ email: string }>(`select email from signin_codes where id = $1 and purpose = 'reset'`, [proof.id]);
  const bad = passwordProblem(password, { email: w?.email }); if (bad) throw new HttpError(400, `${bad}.`, 'weak'); const r = 'token' in proof ? await useLink(proof.token, 'reset') : await useCode(proof.id, proof.code, 'reset');
  /* A sample account has nothing to change. It opens, like after a real change. */ const person = personOf(r.email); if (person) return { user: publicUser(await startPerson(person)), next: r.next };
  const [u] = await q<User>(`select ${userCols()} from users where email = $1`, [r.email]); if (!u) throw new HttpError(400, 'This link no longer works. Ask for a new one.', 'expired'); if (u.suspended_at) throw new HttpError(403, 'This account is suspended. Write to support to find out why.', 'suspended'); if (blocked(u)) throw new HttpError(403, 'This is a test account. It does not open here.', 'temporary'); const pass = await hashPassword(password);
  await tx(async (t) => { await t('update users set pass = $2, temp_pass = false, verified_at = coalesce(verified_at, now()) where id = $1', [u.id, pass]); await t('delete from sessions where user_id = $1', [u.id]); await t(`update signin_codes set used_at = now() where email = $1 and purpose in ('enter','reset') and used_at is null`, [r.email]); }); await startSession(u.id);
  await postNote(u.email, 'Your Letterplate password was changed', 'Your account has a new password, and every other device was signed out.\n\nIf you did not do this, write to us right away.', `${PUBLIC_URL}/contact`, 'Contact us').catch((e) => console.error('[gr8r-mail]', (e as Error).message)); return { user: publicUser(entitle({ ...u, has_pass: true })), next: r.next };
}
/** Who is about to join, for the page that asks for the name. */
export async function firstOf() { const t = (await cookies()).get(FIRST)?.value; if (!t) return null; const [r] = await q<{ email: string; name: string; next: string; google_sub: string | null }>('select email, name, next, google_sub from signin_firsts where token_hash = $1 and expires_at > now()', [sha(t)]); return r ?? null; }
/** Makes the account, with the moment and the version of the terms that the person agreed to. */
export async function finish(name: string, version: string) {
  const c = await cookies(), t = c.get(FIRST)?.value, f = await firstOf(); if (!t || !f) throw new HttpError(400, 'That took too long. Start again with your email address.', 'expired'); if (!(await site()).flags.signups) throw new HttpError(403, 'New accounts are closed at the moment.', 'closed');
  const [u] = await q<User>(`insert into users (email, name, google_sub, verified_at, consented_at, consent_version) values ($1,$2,$3,now(),now(),$4) on conflict (email) do nothing returning ${userCols()}`, [f.email, name, f.google_sub, version]); await q('delete from signin_firsts where token_hash = $1', [sha(t)]); c.delete(FIRST);
  if (!u) throw new HttpError(409, 'This account was made a moment ago in another window. Sign in again.', 'exists'); await startSession(u.id); return { user: publicUser(entitle(u)), next: f.next };
}
/* Google. The answer comes straight from Google over a private connection, so its token needs no signature check, only the right audience, time and nonce. */
export async function googleStart(req: Request, next: string) {
  const g = google(); if (!g) throw new HttpError(503, 'Sign in with Google is not connected on this server yet.', 'not_configured'); const state = randomBytes(24).toString('base64url'), verifier = randomBytes(32).toString('base64url'), nonce = randomBytes(16).toString('base64url');
  (await cookies()).set(GSTATE, JSON.stringify({ state, verifier, nonce, next: safeNext(next) }), cookie(600));
  return `${g.auth}?${new URLSearchParams({ client_id: g.id, redirect_uri: back(req), response_type: 'code', scope: 'openid email profile', state, nonce, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account' })}`;
}
const back = (req: Request) => `${PUBLIC_URL || new URL(req.url).origin}/api/auth/google-callback`;
export async function googleBack(req: Request) {
  const g = google(), c = await cookies(), raw = c.get(GSTATE)?.value, p = new URL(req.url).searchParams; c.delete(GSTATE); if (!g || !raw) throw new HttpError(400, 'That took too long. Try again.', 'expired'); const s = JSON.parse(raw) as { state: string; verifier: string; nonce: string; next: string };
  if (p.get('error')) throw new HttpError(400, 'Google sign in was cancelled.', 'cancelled'); if (!p.get('state') || p.get('state') !== s.state || !p.get('code')) throw new HttpError(400, 'That sign in did not start here. Try again.', 'state');
  const r = await fetch(g.token, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: p.get('code')!, client_id: g.id, client_secret: g.secret, redirect_uri: back(req), grant_type: 'authorization_code', code_verifier: s.verifier }), signal: AbortSignal.timeout(15e3) }).then((x) => (x.ok ? x.json() : null), () => null) as { id_token?: string } | null;
  let t: { iss?: string; aud?: string; exp?: number; nonce?: string; sub?: string; email?: string; email_verified?: boolean; name?: string } = {}; try { t = JSON.parse(Buffer.from(r!.id_token!.split('.')[1], 'base64url').toString()); } catch { /* handled below */ }
  if (!/^(https:\/\/)?accounts\.google\.com$/.test(t.iss ?? '') || t.aud !== g.id || !t.exp || t.exp * 1000 < Date.now() || t.nonce !== s.nonce || !t.sub || !t.email) throw new HttpError(502, 'Google did not confirm the sign in. Try again.', 'provider'); if (!t.email_verified) throw new HttpError(403, 'Google has not confirmed this address. Use a code by email instead.', 'unverified');
  return arrive({ email: t.email.toLowerCase(), sub: t.sub, name: t.name, next: s.next });
}
/** Proves that the person at the screen owns the account: with the password when there is one, or with a code that was just sent. */
export async function moveAddress(u: User, email: string) { const [taken] = await q('select 1 from users where email = $1 and id <> $2', [email, u.id]); if (taken) throw new HttpError(409, 'This address belongs to another account of yours. Delete that one first, or keep this one.', 'exists'); await q('update users set email = $2, verified_at = now() where id = $1', [u.id, email]); if (canVerify()) await postNote(u.email, 'The address of your Letterplate account changed', `Your account now uses ${email}. If you did not do this, write to us right away.`, `${PUBLIC_URL}/contact`, 'Contact us').catch(() => { /* the old address may not exist any more */ }); }
