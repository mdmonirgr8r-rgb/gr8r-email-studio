import { EMAIL_LIMITS, type Plan } from '@/lib/plans';
import { own, type Conn } from '../connections';
import { q } from '../db';
import { HttpError } from '../http';
import { extra } from '../packs';
import { site } from '../site';
/** The assistant that comes with an account. It runs on the server with the key of this site and is counted for each workspace, up to the number of the plan. A key of the person's own is never counted against it. */
export const HOUSE = 'house';
export async function aiConn(u: { id: string }, id: string): Promise<Conn> {
  if (id !== HOUSE) return own(u, id, 'ai'); if (!(await site()).ai) throw new HttpError(409, 'The assistant of Letterplate is switched off right now. Connect a key of your own under Integrations.', 'ai_off');
  return { id: HOUSE, user_id: u.id, kind: 'ai', provider: process.env.AI_PROVIDER!, name: 'Letterplate AI', config: { house: true, ...(process.env.AI_URL ? { baseUrl: process.env.AI_URL } : {}), freeOnly: false }, secret: null, status: 'ok', message: '', checked_at: null };
}
/** The model that really runs. For the assistant of the site, that is a setting of the site. */
export const modelOf = (c: Conn, wanted: string) => (c.config.house ? process.env.AI_MODEL! : wanted);
/** A team shares one pot, with the number of the plan for every person in it. */
export async function allowance(id: string, plan: Plan): Promise<number> { const [{ n }] = await q<{ n: number }>('select count(*)::int as n from team_members where team_id = $1', [id]); return EMAIL_LIMITS[plan].ai * Math.max(1, n) + (await extra(id, 'jobs')); }
const MONTH = `at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'`;
export const nextMonth = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)); };
export async function usedNow(id: string): Promise<number> { const [{ n }] = await q<{ n: number }>(`select count(*)::int as n from ai_usage where user_id = $1 and not own and ok and ${MONTH}`, [id]); return n; }
export interface Job { end: (tokens: number, ok: boolean) => Promise<void> }
/** Writes a job down before it starts, so ten at once cannot get past the limit. A job that fails does not count. */
export async function startJob(userId: string, c: Conn, o: { kind: string; model: string; pro: boolean; design?: string | null }): Promise<Job> {
  const [r] = await q<{ id: string }>('insert into ai_usage (user_id, kind, provider, model, own, tokens, ok, design_id) values ($1,$2,$3,$4,$5,0,true,(select id from email_designs where id = $6 and user_id = $1)) returning id', [userId, o.kind, c.provider, o.model.slice(0, 200), !c.config.house, o.design ?? null]);
  const end = async (tokens: number, ok: boolean) => { await q('update ai_usage set tokens = $2, ok = $3 where id = $1', [r.id, tokens, ok]).catch(() => undefined); };
  if (c.config.house) { const [max, n] = await Promise.all([allowance(userId, o.pro ? 'pro' : 'free'), usedNow(userId)]); if (n > max) { await q('delete from ai_usage where id = $1', [r.id]); throw new HttpError(402, `All ${max} jobs of this month are used. New ones come on ${nextMonth().toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' })}.${o.pro ? '' : ` Pro has ${EMAIL_LIMITS.pro.ai} a month.`} A key of your own has no limit here.`, 'ai_limit'); } }
  return { end };
}
/** Everything the usage page shows. */
export async function usageOf(u: { id: string; plan: Plan }) {
  const [s, limit, used, days, kinds, emails, own] = await Promise.all([site(), allowance(u.id, u.plan), usedNow(u.id),
    q<{ day: string; n: number }>(`select to_char(d, 'YYYY-MM-DD') as day, (select count(*)::int from ai_usage a where a.user_id = $1 and a.ok and a.at >= d and a.at < d + interval '1 day') as n from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') d order by d`, [u.id]),
    q<{ kind: string; n: number }>(`select kind, count(*)::int as n from ai_usage where user_id = $1 and ok and ${MONTH} group by 1 order by 2 desc`, [u.id]), q<{ id: string; name: string; n: number }>(`select d.id, d.name, count(*)::int as n from ai_usage a join email_designs d on d.id = a.design_id where a.user_id = $1 and a.ok and a.${MONTH} and d.deleted_at is null group by 1, 2 order by 3 desc limit 8`, [u.id]), q<{ n: number }>(`select count(*)::int as n from ai_usage where user_id = $1 and own and ok and ${MONTH}`, [u.id])]);
  return { on: s.ai, used: Math.min(used, limit), limit, resets: nextMonth().toISOString(), own: own[0].n, days, kinds, emails };
}
