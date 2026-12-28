import { z } from 'zod';
import { body, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { ownDesign } from '@/lib/server/email';
import { openDesign } from '@/lib/server/share';
import { decide, decisions, verdict } from '@/lib/server/teams';
export const GET = route(async (req) => { const { d } = await openDesign(new URL(req.url).searchParams.get('design') ?? '', 'comment'); return json({ rev: d.rev, name: d.name, decisions: await decisions(d.id) }); });
export const POST = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ design: z.uuid(), ...verdict })); limit(`decide:${u.real ?? u.id}`, 60, 600e3); return json(await decide(u, await ownDesign(u, b.design), b), { status: 201 }); });
