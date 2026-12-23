/** Local entitlement switch: npm run plan -- you@example.com pro */
import { q } from '../lib/server/db';
const [email, plan] = process.argv.slice(2);
if (!email || !['free', 'pro'].includes(plan)) { console.error('Usage: npm run plan -- <email> <free|pro>'); process.exit(1); }
const r = await q('update users set plan = $2 where email = $1 returning id', [email.toLowerCase(), plan]);
console.log(r.length ? `${email} is now on ${plan}` : `No account for ${email}`); process.exit(r.length ? 0 : 1);
