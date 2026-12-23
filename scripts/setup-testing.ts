/** Prepares Pro for testing on this computer: npm run setup:testing -- [owner@example.com] [--new-password]. Writes .env.local, which git ignores, and shows the demo password once. */
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
if (process.env.CI || process.env.VERCEL || process.env.NODE_ENV === 'production') { console.error('This only runs on a developer computer.'); process.exit(1); }
const file = join(process.cwd(), '.env.local'), args = process.argv.slice(2), owner = args.find((a) => !a.startsWith('--'))?.toLowerCase();
if (owner && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(owner)) { console.error(`${owner} is not an email address.`); process.exit(1); }
let text = existsSync(file) ? readFileSync(file, 'utf8') : '';
const get = (k: string) => new RegExp(`^${k}=(.*)$`, 'm').exec(text)?.[1].trim() ?? '', put = (k: string, v: string) => { const r = new RegExp(`^${k}=.*$`, 'm'); text = r.test(text) ? text.replace(r, () => `${k}=${v}`) : `${text}${text && !text.endsWith('\n') ? '\n' : ''}${k}=${v}\n`; };
if (owner) put('OWNER_EMAIL', owner); if (!get('DEMO_PRO_EMAIL')) put('DEMO_PRO_EMAIL', 'demo-pro@localhost.test');
const fresh = !get('DEMO_PRO_PASSWORD') || args.includes('--new-password'); if (fresh) put('DEMO_PRO_PASSWORD', randomBytes(18).toString('base64url'));
writeFileSync(file, text, { mode: 0o600 }); chmodSync(file, 0o600);
console.log(`Owner        ${get('OWNER_EMAIL') || 'not set. Sign in and choose Test as Pro on the account page, or run this with your address'}
Demo email   ${get('DEMO_PRO_EMAIL')}
Password     ${fresh ? `${get('DEMO_PRO_PASSWORD')}   (temporary, shown only now)` : 'unchanged, kept in .env.local. Add --new-password for another one'}

The demo account is made the first time it signs in. Both are saved in .env.local on this computer and ignored by git.
In production the temporary password is refused and nobody gets Pro without a subscription.`);
