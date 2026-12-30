import { KINDS } from '@/lib/notices';
import { z } from 'zod';
import { appUrl, body, HttpError, ip, json, limit, route } from '@/lib/server/http';
import { blocked, checkPassword, currentUser, endSession, entitle, hashPassword, publicUser, putDemo, requireReal, realUser, startGuest, startSession, userCols, type User } from '@/lib/server/auth';
import { site } from '@/lib/server/site';
import { NO_STORAGE, q, storageMode } from '@/lib/server/db';
import { demoAccount, GUESTS, isDemoPassword, testStage } from '@/lib/server/testing';
import { withFiles } from '@/lib/server/files';
import { canVerify } from '@/lib/server/mail';
import { shared } from '@/lib/server/rate';
import { arrive, finish, firstOf, googleBack, googleStart, moveAddress, openReset, resetPassword, safeNext, sendReset, sendSignIn, useCode, useLink, ways } from '@/lib/server/signin';
import { LONG, passwordProblem, SHORT } from '@/lib/password';
import { legalVersion } from '@/lib/server/content';
import { PEOPLE_WORD, personOf, startPerson } from '@/lib/server/people';
import { JOBS, SIZES } from '@/lib/about';
import { SENDS } from '@/lib/email/first-use';
import { PLATFORMS } from '@/lib/email/tags';
type C = { params: Promise<{ action: string }> };
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')), password = z.string().min(SHORT, `Use at least ${SHORT} characters`).max(LONG), code = z.string().trim().regex(/^\d{6}$/, 'The code has six digits'), id = z.uuid(), name = z.string().trim().min(1, 'Enter your name').max(80);
/** A new password has to follow the rules that the form shows. */
const strong = (p: string, o: { email?: string; name?: string }) => { const bad = passwordProblem(p, o); if (bad) throw new HttpError(400, `${bad}.`, 'weak'); };
/** Proof that the person at the screen owns the account, before something that cannot be undone. */
const proof = z.object({ password: z.string().max(200).optional(), id: id.optional(), code: code.optional(), typed: z.string().max(200).optional() });
async function prove(u: User, b: z.infer<typeof proof>) {
  const [r] = await q<{ pass: string | null }>('select pass from users where id = $1', [u.id]); await shared(`prove:${u.id}`, 10, 900);
  if (r.pass) { if (!b.password || !(await checkPassword(b.password, r.pass))) throw new HttpError(403, 'Your password is incorrect.', 'credentials'); return; }
  if (canVerify()) { if (!b.id || !b.code) throw new HttpError(403, 'Enter the code that we sent you.', 'code'); await useCode(b.id, b.code, 'confirm', u.id); return; }
  if (b.typed?.trim().toLowerCase() !== u.email) throw new HttpError(403, 'Type your email address to confirm.', 'typed');
}
export const GET = route<C>(async (req, { params }) => {
  switch ((await params).action) {
    case 'me': { const u = await currentUser(); return json({ user: u && publicUser(u) }); }
    case 'first': { const f = await firstOf(); return json({ first: f && { email: f.email, name: f.name, next: f.next } }); }
    case 'google': { await shared(`google:${ip(req)}`, 30, 3600); return Response.redirect(await googleStart(req, new URL(req.url).searchParams.get('next') ?? ''), 303); }
    /* Back from Google. A mistake is explained on the page, because nobody sees the answer of this address. */
    case 'google-callback': { const home = appUrl(req); try { const r = await googleBack(req); return Response.redirect(r.first ? `${home}/signin/name` : `${home}${r.next || '/app'}`, 303); } catch (e) { return Response.redirect(`${home}/signin?why=${encodeURIComponent(e instanceof HttpError ? e.code : 'provider')}`, 303); } }
  }
  throw new HttpError(404, 'Not found.');
});
export const POST = route<C>(async (req, { params }) => {
  switch ((await params).action) {
    case 'code': { const b = await body(req, z.object({ email, next: z.string().max(600).optional() })); if (storageMode() === 'demo') throw new HttpError(503, NO_STORAGE, 'storage'); return json(await sendSignIn(req, { email: b.email, next: b.next })); }
    case 'enter': { const b = await body(req, z.object({ id, code })); await shared(`enter:${ip(req)}`, 40, 900); const r = await useCode(b.id, b.code); return json(await arrive({ email: r.email, next: r.next })); }
    case 'link': { const b = await body(req, z.object({ token: z.string().min(20).max(100) })); await shared(`enter:${ip(req)}`, 40, 900); const r = await useLink(b.token); return json(await arrive({ email: r.email, next: r.next })); }
    /* Forgot password: a code to the address, then the new password together with that code or with the link of the email. */
    case 'forgot': { const b = await body(req, z.object({ email, next: z.string().max(600).optional() })); if (storageMode() === 'demo') throw new HttpError(503, NO_STORAGE, 'storage'); return json(await sendReset(req, b.email, safeNext(b.next))); }
    case 'reset-code': { const b = await body(req, z.object({ id, code })); await shared(`enter:${ip(req)}`, 40, 900); return json(await openReset(b.id, b.code)); }
    case 'reset': { const b = await body(req, z.union([z.object({ id, code, password }), z.object({ token: z.string().min(20).max(100), password })])); await shared(`enter:${ip(req)}`, 40, 900); return json(await resetPassword(b, b.password)); }
    case 'finish': { const b = await body(req, z.object({ name, consent: z.literal(true, 'Agree to the Terms and the Privacy policy to go on') })); return json(await finish(b.name, await legalVersion()), { status: 201 }); }
    /* The way in while neither codes nor Google are connected. It closes by itself as soon as one of them is, before it looks at the address, so nobody can use it to find out who has an account. Only the tests on a local server may keep it open, never a deployment. */
    case 'register': {
      limit(`reg:${ip(req)}`, 10, 3600e3); if (!ways().password && !(process.env.GR8R_QA === '1' && !process.env.VERCEL_ENV)) throw new HttpError(403, 'New accounts start with your email address. No password is needed.', 'passwordless');
      if (storageMode() === 'demo') throw new HttpError(503, NO_STORAGE, 'storage'); // An account made here would vanish.
      if (!(await site()).flags.signups) throw new HttpError(403, 'New accounts are closed at the moment.', 'closed'); const b = await body(req, z.object({ email, password, name, consent: z.literal(true).optional() })); if (b.email.endsWith(GUESTS) || b.email.endsWith('.gr8r.invalid')) throw new HttpError(400, 'Enter a valid email address.', 'invalid'); if (b.email === demoAccount()?.email || personOf(b.email)) throw new HttpError(409, 'That did not work. If you have an account with this address, sign in instead.', 'exists');
      strong(b.password, b); const [u] = await q<User>(`insert into users (email,name,pass) values ($1,$2,$3) on conflict (email) do nothing returning ${userCols()}`, [b.email, b.name, await hashPassword(b.password)]);
      if (!u) throw new HttpError(409, 'That did not work. If you have an account with this address, sign in instead.', 'exists');
      if (b.consent) await q('update users set consented_at = now(), consent_version = $2 where id = $1', [u.id, await legalVersion()]); await startSession(u.id); return json({ user: publicUser(entitle(u)) }, { status: 201 });
    }
    case 'login': {
      const b = await body(req, z.object({ email, password: z.string().max(200) }));
      limit(`login:${ip(req)}:${b.email}`, 8, 600e3);
      const person = personOf(b.email); if (person && b.password === PEOPLE_WORD) return json({ user: publicUser(await startPerson(person)) });
      const demo = demoAccount(); // Made on its first sign in, so nothing has to open the database from outside.
      if (demo && b.email === demo.email && isDemoPassword(b.password)) await putDemo();
      const [u] = await q<User & { pass: string | null }>(`select ${userCols()},pass from users where email = $1`, [b.email]);
      // Hash either way so response time does not reveal which emails exist.
      const ok = u?.pass ? await checkPassword(b.password, u.pass) : (await hashPassword(b.password), false);
      if (!ok) throw new HttpError(401, 'Email or password is incorrect.', 'credentials');
      if (u.suspended_at) throw new HttpError(403, 'This account is suspended. Write to support to find out why.', 'suspended');
      if (blocked(u)) throw new HttpError(403, 'This password was made for testing. Change it in the test environment before you use the account here.', 'temporary');
      await startSession(u.id, !!demo && b.email === demo.email && !!u.temp_pass); return json({ user: publicUser(entitle(u)) });
    }
    /* Everything open, without an email or a password. Only a test server answers. */
    case 'demo': { if (!testStage()) throw new HttpError(404, 'Not found.'); limit(`demo:${ip(req)}`, 30, 3600e3); const now = await realUser(); return json({ user: publicUser(now?.plan === 'pro' ? now : await startGuest()) }); }
    case 'logout': await endSession(); return json({ ok: true });
    /* Every device, this one too. */
    case 'logout-all': { const u = await requireReal(); await q('delete from sessions where user_id = $1', [u.id]); await endSession(); return json({ ok: true }); }
    /* A code to the own address, before a change that cannot be undone. */
    case 'confirm-code': { const u = await requireReal(); return json(await sendSignIn(req, { email: u.email, purpose: 'confirm', user: u.id })); }
    case 'address': { const u = await requireReal(), b = await body(req, z.object({ email })); if (b.email === u.email) throw new HttpError(400, 'That is already your address.', 'invalid'); if (b.email.endsWith('.gr8r.invalid') || u.email.endsWith('.gr8r.invalid')) throw new HttpError(400, 'This account keeps its address.', 'invalid'); return json(await sendSignIn(req, { email: b.email, purpose: 'address', user: u.id })); }
    case 'address-confirm': { const u = await requireReal(), b = await body(req, z.object({ id, code })), r = await useCode(b.id, b.code, 'address', u.id); await moveAddress(u, r.email); return json({ user: publicUser((await realUser())!) }); }
    /* A small square picture, made in the browser. */
    case 'picture': { const u = await requireReal(), b = await body(req, z.object({ picture: z.string().max(60_000, 'Use a smaller picture').regex(/^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/, 'Use a PNG, JPG or WebP picture').nullable() })); await q('update users set avatar = $2 where id = $1', [u.id, b.picture]); return json({ user: publicUser((await realUser())!) }); }
    case 'mails': { const u = await requireReal(), b = await body(req, z.object({ off: z.array(z.enum(KINDS)).max(KINDS.length) })); const [n] = await q<User>(`update users set mail_off = $2 where id = $1 returning ${userCols()}`, [u.id, [...new Set(b.off)]]); return json({ user: publicUser(entitle(n)) }); }
    /* The answers from the start. One can come alone, and null takes it back. */
    case 'about': { const u = await requireReal(), { name: called, ...b } = await body(req, z.object({ name: name.optional(), job: z.enum(JOBS.map((j) => j[0])).nullable().optional(), size: z.enum(SIZES.map((j) => j[0])).nullable().optional(), company: z.string().trim().max(80).optional(), sends: z.enum(SENDS.map((s) => s.id)).nullable().optional(), platform: z.enum(PLATFORMS).nullable().optional(), step: z.number().int().min(0).max(9).optional(), done: z.literal(true).optional() })); const more = { ...b, ...(b.done ? { done: new Date().toISOString() } : {}) }, [n] = await q<User>(`update users set about = about || $2::jsonb, name = coalesce($3, name) where id = $1 returning ${userCols()}`, [u.id, JSON.stringify(more), called ?? null]); return json({ user: publicUser(entitle(n)) }); }
    case 'profile': { const u = await requireReal(), b = await body(req, z.object({ name })); const [n] = await q<User>(`update users set name = $2 where id = $1 returning ${userCols()}`, [u.id, b.name]); return json({ user: publicUser(entitle(n)) }); }
    /* Marks the signed in account as the owner's test account. Only a server on this computer answers. */
    case 'test-pro': {
      const u = await requireReal(), b = await body(req, z.object({ on: z.boolean() })), host = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').replace(/:\d+$/, '');
      if (testStage() !== 'local' || !['localhost', '127.0.0.1', '[::1]'].includes(host)) throw new HttpError(404, 'Not found.');
      await q(b.on ? 'insert into test_access (user_id) values ($1) on conflict do nothing' : 'delete from test_access where user_id = $1', [u.id]); return json({ user: publicUser((await realUser())!) });
    }
    case 'password': {
      const u = await requireReal(); limit(`pw:${u.id}`, 8, 600e3); const b = await body(req, z.object({ current: z.string().max(200).optional(), password, id: id.optional(), code: code.optional(), typed: z.string().max(200).optional() }));
      strong(b.password, u); try { await prove(u, { password: b.current, id: b.id, code: b.code, typed: b.typed }); } catch (e) { if (e instanceof HttpError && e.code === 'credentials') throw new HttpError(403, 'Your current password is incorrect.', 'credentials'); throw e; }
      await q('update users set pass = $2, temp_pass = false where id = $1', [u.id, await hashPassword(b.password)]); await q('delete from sessions where user_id = $1', [u.id]); await startSession(u.id); return json({ ok: true });
    }
    case 'delete': {
      const u = await requireReal(); limit(`pw:${u.id}`, 8, 600e3); await prove(u, await body(req, proof));
      if (u.plan === 'pro' && u.stripe_customer) throw new HttpError(409, 'Cancel your subscription first, then delete the account.', 'subscribed');
      const [t] = await q<{ name: string }>('select name from teams where owner_id = $1 limit 1', [u.id]); if (t) throw new HttpError(409, `You own the team “${t.name}”. Hand it over or delete it first.`, 'team');
      await endSession(); await withFiles(u.id, () => q('delete from users where id = $1', [u.id])); return json({ ok: true });
    }
  }
  throw new HttpError(404, 'Not found.');
});
