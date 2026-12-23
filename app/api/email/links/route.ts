import { z } from 'zod';
import { body, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { checkLinks } from '@/lib/server/links';
export const POST = route(async (req) => { const u = await requireUser(); limit(`links:${u.id}`, 20, 600e3); const b = await body(req, z.object({ urls: z.array(z.string().max(2000).regex(/^https?:\/\//i)).max(40) })); return json({ links: await checkLinks([...new Set(b.urls)]) }); });
