/** Starts the production build on its own port with a throwaway database. Needs `npm run build` first and Playwright available. */
import { spawn } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
export const root = resolve(import.meta.dirname, '../..'), SECRET = 'whsec_local_test';
const port = () => new Promise<number>((ok) => { const s = createServer(); s.listen(0, () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); }); });
export async function serve(extra: Record<string, string> = {}, alive = '/api/health', dir = root) {
  const p = await port(), data = mkdtempSync(join(tmpdir(), 'gr8r-')), base = `http://localhost:${p}`;
  const child = spawn(process.execPath, [join(dir, 'node_modules/next/dist/bin/next'), 'start', '-p', String(p)], { cwd: dir, env: { ...process.env, GR8R_QA: '1', GR8R_DATA: data, DATABASE_URL: '', VERCEL: '', VERCEL_ENV: '', APP_URL: base, STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_SECRET_KEY: '', STRIPE_PRICE_ID: '', ...extra }, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; child.stdout.on('data', (d) => { log += d; }); child.stderr.on('data', (d) => { log += d; });
  for (let i = 0; ; i++) { if (i > 150 || child.exitCode !== null) throw new Error(`Server did not start.\n${log}`); try { if ((await fetch(`${base}${alive}`)).status < 600) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200)); }
  return { base, log: () => log, stop: async () => { child.kill(); await new Promise((r) => child.once('exit', r)); rmSync(data, { recursive: true, force: true }); } };
}
/** Minimal cookie-keeping client. */
export const client = (base: string) => { let cookie = ''; const f = async (path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}) => { const r = await fetch(`${base}/api/${path}`, { method, headers: { ...(body === undefined || body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' || body instanceof FormData ? body : JSON.stringify(body) }), set = r.headers.getSetCookie(); /* One value for each name, the way a browser keeps them. */ if (set.length) { const jar = new Map(cookie.split('; ').filter(Boolean).map((v) => [v.split('=')[0], v] as const)); for (const v of set) { const kv = v.split(';')[0], k = kv.split('=')[0]; if (/expires=Thu, 01 Jan 1970|max-age=0/i.test(v) || kv === `${k}=`) jar.delete(k); else jar.set(k, kv); } cookie = [...jar.values()].join('; '); } const text = await r.text(); let data: any = text; try { data = JSON.parse(text); } catch { /* not json */ } return { status: r.status, data, headers: r.headers, text }; }; return Object.assign(f, { cookie: () => cookie }); };
export const stripeEvent = (base: string, type: string, object: object, o: { secret?: string; age?: number; id?: string } = {}) => { const raw = JSON.stringify({ id: o.id ?? `evt_${randomUUID()}`, type, data: { object } }), t = Math.floor(Date.now() / 1000) - (o.age ?? 0); return fetch(`${base}/api/billing/webhook`, { method: 'POST', body: raw, headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', o.secret ?? SECRET).update(`${t}.${raw}`).digest('hex')}` } }); };
export const newUser = async (base: string) => { const c = client(base), email = `${randomUUID().slice(0, 8)}@example.com`, r = await c('auth/register', 'POST', { email, password: 'correct horse', name: 'Test Person' }, { 'x-forwarded-for': `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` }); return { c, email, id: r.data.user?.id as string, r, cookie: c.cookie }; };
export function playwright(): any { const req = createRequire(import.meta.url); try { return req('playwright'); } catch { throw new Error('Playwright is missing. Run: npm i -D playwright && npx playwright install chromium'); } }
/** A template with the sample links and placeholders replaced, the way a person would before a campaign. */
export const sendable = <T,>(doc: T): T => JSON.parse(JSON.stringify(doc).replace(/"\/email\/art\//g, '"https://pictures.brand.com/').replace(/https:\/\/([\w-]+\.)*example\.(com|org)/g, 'https://shop.brand.com').replace(/\d* ?Example (Street|City|Country)/g, 'Harbor Road 4').replace(/https:\/\/(www\.)?(instagram|linkedin|x|youtube|facebook|tiktok)\.com\/?"/g, 'https://$2.com/brand"'));
