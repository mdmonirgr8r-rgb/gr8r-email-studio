import { q } from './db';
import { HttpError } from './http';
import { sha } from './auth';
/** A limit that every server shares, for sign in and public forms. `limit()` in http.ts counts on one server only. */
export async function shared(key: string, max: number, seconds: number, say = 'Too many tries.') {
  const [r] = await q<{ n: number; left: number }>(`insert into rate_limits (key, n, reset_at) values ($1, 1, now() + make_interval(secs => $2)) on conflict (key) do update set n = case when rate_limits.reset_at < now() then 1 else rate_limits.n + 1 end, reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end returning n, ceil(extract(epoch from reset_at - now()))::int as left`, [sha(key), seconds]);
  if (r.n > max) throw new HttpError(429, `${say} Try again in ${r.left > 90 ? `${Math.ceil(r.left / 60)} minutes` : `${r.left} seconds`}.`, 'rate_limited', { 'Retry-After': String(r.left) });
}
export const sweep = () => q('delete from rate_limits where reset_at < now()');
