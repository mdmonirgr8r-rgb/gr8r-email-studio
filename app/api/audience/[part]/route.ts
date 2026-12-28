import { z } from 'zod';
import { formSchema, rulesSchema, tagName } from '@/lib/audience';
import { add, countOf, formsOf, lookAhead, overview, ownSegment, saveForm, where } from '@/lib/server/audience';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { body, HttpError, json, limit, route } from '@/lib/server/http';
import { refuseSample } from '@/lib/server/sample';
const no = () => { throw new HttpError(404, 'Nothing is here.', 'missing'); }, short = z.string().max(500), name = z.string().trim().min(1).max(80);
const row = z.object({ email: z.string().max(254), first_name: short.optional(), last_name: short.optional(), company: short.optional(), tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(), consent: z.iso.datetime().optional(), data: z.record(z.string().regex(/^[a-z][a-z0-9_]{0,39}$/), short).optional() });
export const POST = route(async (req, x) => {
  const u = await requireUser(), { part } = await x.params; await refuseSample(u.id, 'The sample workspace has invented people only.');
  if (part === 'look') { const b = await body(req, z.object({ emails: z.array(z.string().max(254)).max(100_000) })); return json(await lookAhead(u, b.emails)); }
  /* A file comes in parts. The person says for each file where consent came from, and that the list was not bought. */
  if (part === 'import') { limit(`import:${u.id}`, 600, 3600e3); const b = await body(req, z.object({ people: z.array(row).min(1).max(1000), file: z.string().trim().max(120).default(''), where: z.string().trim().min(3, 'Say where these people asked for your emails').max(160), at: z.iso.datetime().optional(), tag: tagName.optional(), asked: z.literal(true, 'Confirm that these people asked for your emails') })); return json(await add(u, b.tag ? b.people.map((p) => ({ ...p, tags: [...new Set([...(p.tags ?? []), b.tag!])] })) : b.people, { source: 'import', note: b.file ? `${b.where}, ${b.file}` : b.where, at: b.at })); }
  if (part === 'count') { const b = await body(req, z.object({ rules: rulesSchema })), p: unknown[] = [u.id]; const w = where(b.rules, p); return json({ people: (await q<{ n: number }>(`select count(*)::int as n from contacts c where c.user_id = $1 and c.status = 'active' and ${w}`, p))[0].n }); }
  if (part === 'segments') { const b = await body(req, z.object({ id: z.uuid().optional(), name, rules: rulesSchema })); if (b.id) { await ownSegment(u, b.id); await q('update segments set name = $2, rules = $3::jsonb where id = $1', [b.id, b.name, JSON.stringify(b.rules)]); } else { if ((await q('select 1 from segments where user_id = $1', [u.id])).length >= 100) throw new HttpError(409, 'A workspace has up to 100 segments.', 'limit'); b.id = (await q<{ id: string }>('insert into segments (user_id, name, rules) values ($1,$2,$3::jsonb) returning id', [u.id, b.name, JSON.stringify(b.rules)]))[0].id; } return json({ id: b.id, people: await countOf(u, `seg:${b.id}`) }); }
  if (part === 'forms') { const b = await body(req, z.object({ id: z.uuid().optional(), name, live: z.boolean().default(false), data: formSchema })), id = await saveForm(u, b); return json({ form: (await formsOf(u)).find((f) => f.id === id) }); } return no();
});
export const GET = route(async (_r, x) => { const u = await requireUser(); if ((await x.params).part !== 'overview') no(); return json(await overview(u)); });
export const DELETE = route(async (req, x) => { const u = await requireUser(), { part } = await x.params, b = await body(req, z.object({ id: z.uuid() })), t = part === 'segments' ? 'segments' : part === 'forms' ? 'signup_forms' : null; if (!t) return no(); await q(`delete from ${t} where id = $1 and user_id = $2`, [b.id, u.id]); return json({ ok: true }); });
