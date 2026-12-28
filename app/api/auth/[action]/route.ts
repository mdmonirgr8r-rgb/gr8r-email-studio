import { z } from 'zod';
import { body, HttpError, ip, json, limit, route } from '@/lib/server/http';
import { blocked, checkPassword, currentUser, endSession, entitle, hashPassword, publicUser, putDemo, requireReal, realUser, startGuest, startSession, userCols, type User } from '@/lib/server/auth';
import { site } from '@/lib/server/site';
import { NO_STORAGE, q, storageMode } from '@/lib/server/db';
import { demoAccount, GUESTS, isDemoPassword, testStage } from '@/lib/server/testing';
type C = { params: Promise<{ action: string }> };
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')), password = z.string().min(8, 'Use at least 8 characters').max(200), name = z.string().trim().min(1, 'Enter your name').max(80);
export const GET = route<C>(async (_r, { params }) => { if ((await params).action !== 'me') throw new HttpError(404, 'Not found.'); const u = await currentUser(); return json({ user: u && publicUser(u) }); });
export const POST = route<C>(async (req, { params }) => {
  switch ((await params).action) {
    case 'register': {
      limit(`reg:${ip(req)}`, 10, 3600e3);
      if (storageMode() === 'demo') throw new HttpError(503, NO_STORAGE, 'storage'); // An account made here would vanish.
      if (!(await site()).flags.signups) throw new HttpError(403, 'New accounts are closed at the moment.', 'closed'); const b = await body(req, z.object({ email, password, name })); if (b.email.endsWith(GUESTS) || b.email.endsWith('.gr8r.invalid')) throw new HttpError(400, 'Enter a valid email address.', 'invalid'); if (b.email === demoAccount()?.email) throw new HttpError(409, 'That email already has an account. Sign in instead.', 'exists');
      const [u] = await q<User>(`insert into users (email,name,pass) values ($1,$2,$3) on conflict (email) do nothing returning ${userCols()}`, [b.email, b.name, await hashPassword(b.password)]);
      if (!u) throw new HttpError(409, 'That email already has an account. Sign in instead.', 'exists');
      await startSession(u.id); return json({ user: publicUser(entitle(u)) }, { status: 201 });
    }
    case 'login': {
      const b = await body(req, z.object({ email, password: z.string().max(200) }));
      limit(`login:${ip(req)}:${b.email}`, 8, 600e3);
      const demo = demoAccount(); // Made on its first sign in, so nothing has to open the database from outside.
      if (demo && b.email === demo.email && isDemoPassword(b.password)) await putDemo();
      const [u] = await q<User & { pass: string }>(`select ${userCols()},pass from users where email = $1`, [b.email]);
      // Hash either way so response time does not reveal which emails exist.
      const ok = u ? await checkPassword(b.password, u.pass) : (await hashPassword(b.password), false);
      if (!ok) throw new HttpError(401, 'Email or password is incorrect.', 'credentials');
      if (u.suspended_at) throw new HttpError(403, 'This account is suspended. Write to support to find out why.', 'suspended');
      if (blocked(u)) throw new HttpError(403, 'This password was made for testing. Change it in the test environment before you use the account here.', 'temporary');
      await startSession(u.id, !!demo && b.email === demo.email && !!u.temp_pass); return json({ user: publicUser(entitle(u)) });
    }
    /* Everything open, without an email or a password. Only a test server answers. */
    case 'demo': { if (!testStage()) throw new HttpError(404, 'Not found.'); limit(`demo:${ip(req)}`, 30, 3600e3); const now = await realUser(); return json({ user: publicUser(now?.plan === 'pro' ? now : await startGuest()) }); }
    case 'logout': await endSession(); return json({ ok: true });
    case 'profile': { const u = await requireReal(), b = await body(req, z.object({ name })); const [n] = await q<User>(`update users set name = $2 where id = $1 returning ${userCols()}`, [u.id, b.name]); return json({ user: publicUser(entitle(n)) }); }
    /* Marks the signed in account as the owner's test account. Only a server on this computer answers. */
    case 'test-pro': {
      const u = await requireReal(), b = await body(req, z.object({ on: z.boolean() })), host = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').replace(/:\d+$/, '');
      if (testStage() !== 'local' || !['localhost', '127.0.0.1', '[::1]'].includes(host)) throw new HttpError(404, 'Not found.');
      await q(b.on ? 'insert into test_access (user_id) values ($1) on conflict do nothing' : 'delete from test_access where user_id = $1', [u.id]); return json({ user: publicUser((await realUser())!) });
    }
    case 'password': {
      const u = await requireReal(); limit(`pw:${u.id}`, 8, 600e3);
      const b = await body(req, z.object({ current: z.string().max(200), password })), [r] = await q<{ pass: string }>('select pass from users where id = $1', [u.id]);
      if (!(await checkPassword(b.current, r.pass))) throw new HttpError(403, 'Your current password is incorrect.', 'credentials');
      await q('update users set pass = $2, temp_pass = false where id = $1', [u.id, await hashPassword(b.password)]); await q('delete from sessions where user_id = $1', [u.id]); await startSession(u.id); return json({ ok: true });
    }
    case 'delete': {
      const u = await requireReal(); limit(`pw:${u.id}`, 8, 600e3); const b = await body(req, z.object({ password: z.string().max(200) })), [r] = await q<{ pass: string }>('select pass from users where id = $1', [u.id]);
      if (!(await checkPassword(b.password, r.pass))) throw new HttpError(403, 'Your password is incorrect.', 'credentials');
      if (u.plan === 'pro' && u.stripe_customer) throw new HttpError(409, 'Cancel your subscription first, then delete the account.', 'subscribed');
      const [t] = await q<{ name: string }>('select name from teams where owner_id = $1 limit 1', [u.id]); if (t) throw new HttpError(409, `You own the team “${t.name}”. Hand it over or delete it first.`, 'team');
      await endSession(); await q('delete from users where id = $1', [u.id]); return json({ ok: true });
    }
  }
  throw new HttpError(404, 'Not found.');
});
