import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
/**
 * Pro for testing. The owner and a demo account can use every paid feature while the product is built.
 * It works on a developer's computer and on a private staging site that says so with GR8R_STAGE=staging.
 * It is off on every production deployment, and wherever live payments are connected. Stripe stays the only source of a real plan.
 */
export function testStage(): 'local' | 'staging' | null {
  const e = process.env; if (e.VERCEL_ENV === 'production' || /^(sk|rk)_live_/.test(e.STRIPE_SECRET_KEY ?? '')) return null;
  if (e.NODE_ENV !== 'production') return 'local'; return e.GR8R_STAGE === 'staging' ? 'staging' : null;
}
const mail = (v?: string) => (v ?? '').trim().toLowerCase();
/** The optional demo account. Its first password comes from the environment and is never in the code. A short one is ignored. */
export function demoAccount() { const email = mail(process.env.DEMO_PRO_EMAIL), password = process.env.DEMO_PRO_PASSWORD ?? ''; return testStage() && email && password.length >= 16 ? { email, password } : null; }
export const isDemoPassword = (p: string) => { const d = demoAccount(), h = (s: string) => createHash('sha256').update(s).digest(); return !!d && timingSafeEqual(h(p), h(d.password)); };
/** The demo login carries its own signature, so it outlives a test server that starts again with an empty database. The key is the temporary password, so a new password ends every demo login. */
const sign = (end: string) => createHmac('sha256', demoAccount()!.password).update(`demo-login:${end}`).digest('base64url');
export const demoToken = (days: number) => { const end = String(Date.now() + days * 864e5); return `demo.${end}.${sign(end)}`; };
export function demoTokenEnd(t: string): Date | null { const m = /^demo\.(\d{13})\.([\w-]{43})$/.exec(t); if (!m || !demoAccount() || +m[1] < Date.now()) return null; return timingSafeEqual(Buffer.from(sign(m[1])), Buffer.from(m[2])) ? new Date(+m[1]) : null; }
/**
 * One click demo, without an email or a password. Each visitor gets an account of their own, so nobody sees the work or the saved keys of somebody else.
 * The login carries the id of that account and a signature, so any test server can bring the account back. It exists only where testStage() says so.
 */
export const GUESTS = '@demo.gr8r.invalid';
const g = globalThis as unknown as { __gr8rGuestKey?: string }, guestKey = () => process.env.CREDENTIALS_KEY || process.env.DEMO_PRO_PASSWORD || (g.__gr8rGuestKey ??= randomBytes(32).toString('hex'));
const mark = (body: string) => createHmac('sha256', guestKey()).update(`demo-guest:${body}`).digest('base64url');
export function guestToken(days: number) { const id = randomUUID(), body = `${Date.now() + days * 864e5}.${id}`; return { id, token: `guest.${body}.${mark(body)}` }; }
export function guestOf(t: string): { id: string; end: Date } | null { const m = /^guest\.((\d{13})\.([\da-f-]{36}))\.([\w-]{43})$/.exec(t); if (!m || !testStage() || +m[2] < Date.now()) return null; return timingSafeEqual(Buffer.from(mark(m[1])), Buffer.from(m[4])) ? { id: m[3], end: new Date(+m[2]) } : null; }
/** The person who runs this site. Technical hints go to this account only. */
export const isOwner = (u: { email: string }) => !!mail(process.env.OWNER_EMAIL) && u.email.toLowerCase() === mail(process.env.OWNER_EMAIL);
/** `granted` is a row in test_access, which only a local server writes. */
export const hasTestPro = (u: { email: string; granted?: boolean }) => !!testStage() && (!!u.granted || u.email.endsWith(GUESTS) || u.email === mail(process.env.OWNER_EMAIL) || u.email === demoAccount()?.email);
