import { json, route } from '@/lib/server/http';
import { q } from '@/lib/server/db';
/** How often each template was really used. Only totals leave the server. */
export const GET = route(async () => json({ used: Object.fromEntries((await q<{ id: string; n: number }>('select template_id as id, count(*)::int as n from email_designs where template_id is not null group by 1')).map((r) => [r.id, r.n])) }));
