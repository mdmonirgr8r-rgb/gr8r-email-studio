import { json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
export const GET = route(async () => { const u = await requireUser(); return json({ log: await q(`select l.id, l.action, l.ok, l.message, l.created_at as "createdAt", c.name from connection_log l left join connections c on c.id = l.connection_id where l.user_id = $1 order by l.created_at desc, l.id desc limit 50`, [u.id]) }); });
