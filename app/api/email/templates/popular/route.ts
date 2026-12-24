import { json, route } from '@/lib/server/http';
import { q } from '@/lib/server/db';
/** How many people used each template in the last seven days. Only totals leave the server, and only when there are enough of them to mean something. */
const PEOPLE = 20, KINDS = 5;
export const GET = route(async () => { const [{ n }] = await q<{ n: number }>(`select count(distinct user_id)::int as n from email_designs where user_id not in (select id from users where sample_of is not null) and template_id is not null and created_at > now() - interval '7 days'`), l = n < PEOPLE ? [] : await q<{ id: string; n: number }>(`select template_id as id, count(distinct user_id)::int as n from email_designs where user_id not in (select id from users where sample_of is not null) and template_id is not null and created_at > now() - interval '7 days' group by 1`); return json({ used: l.length < KINDS ? {} : Object.fromEntries(l.map((r) => [r.id, r.n])) }); });
