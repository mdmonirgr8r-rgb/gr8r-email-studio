import { z } from 'zod';
import { STATUSES, tagName } from '@/lib/audience';
import { add, change, csv, find, overview, remove } from '@/lib/server/audience';
import { requireUser } from '@/lib/server/auth';
import { body, json, limit, route } from '@/lib/server/http';
const ids = z.array(z.uuid()).min(1).max(500), text = z.string().trim().max(120).default('');
/** The people of the workspace, one page at a time. `?all` adds tags, segments and forms, and `?file` gives everything as CSV. */
export const GET = route(async (req) => {
  const u = await requireUser(), at = new URL(req.url).searchParams, g = (k: string) => at.get(k)?.trim() || undefined; if (at.has('file')) { limit(`audience-file:${u.id}`, 10, 3600e3); return new Response(await csv(u), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="audience.csv"', 'Cache-Control': 'no-store' } }); }
  const f = z.object({ text: z.string().max(120).optional(), status: z.enum(Object.keys(STATUSES) as [string]).optional(), tag: z.string().max(40).optional(), segment: z.uuid().optional(), page: z.coerce.number().int().min(0).max(4000).default(0) }).parse({ text: g('q'), status: g('status'), tag: g('tag'), segment: g('segment'), page: g('page') }); return json({ ...(await find(u, f)), ...(at.has('all') ? { overview: await overview(u) } : {}) });
});
export const POST = route(async (req) => { const u = await requireUser(); const b = await body(req, z.object({ email: z.string().max(254), first_name: text, last_name: text, company: text, tags: z.array(tagName).max(20).default([]), note: z.string().trim().min(3, 'Say where this person asked for your emails').max(200) })); return json(await add(u, [b], { source: 'hand', note: b.note }), { status: 201 }); });
export const PATCH = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ ids, tag: tagName.optional(), untag: tagName.optional(), status: z.literal('left').optional(), person: z.object({ first_name: text, last_name: text, company: text, tags: z.array(tagName).max(20) }).optional() })); return json({ changed: await change(u, b.ids, b) }); });
export const DELETE = route(async (req) => { const u = await requireUser(); return json({ removed: await remove(u, (await body(req, z.object({ ids }))).ids) }); });
