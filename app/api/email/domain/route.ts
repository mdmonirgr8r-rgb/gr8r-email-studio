import { z } from 'zod';
import { json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { domainHealth } from '@/lib/server/domain';
export const GET = route(async (req) => { const u = await requireUser(); limit(`domain:${u.id}`, 40, 600e3); const d = z.string().trim().toLowerCase().max(200).regex(/^(?=.{4,200}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/, 'That is not a domain').parse(new URL(req.url).searchParams.get('d')); return json({ health: await domainHealth(d) }); });
