import { z } from 'zod';
import { requireUser } from '@/lib/server/auth';
import { overview } from '@/lib/server/audience';
import { body, HttpError, json, limit, route } from '@/lib/server/http';
import { refuseSample } from '@/lib/server/sample';
import { addDomain, bestTime, checkDomain, domainsOf, dropDomain, health, report } from '@/lib/server/sending';
import { site } from '@/lib/server/site';
const no = (): never => { throw new HttpError(404, 'Nothing is here.', 'missing'); };
export const GET = route(async (req, x) => {
  const u = await requireUser(), { part } = await x.params, s = await site();
  if (part === 'state') { const [domains, h, best] = await Promise.all([domainsOf(u), health(u), bestTime(u)]); return json({ on: s.mailing, clock: s.clock, domains, health: h, best }); }
  /* The same shape as the options of a connected platform, so a campaign treats both alike. */
  if (part === 'options') { const [o, d] = await Promise.all([overview(u), domainsOf(u)]), say = (n: number) => `${n.toLocaleString('en')} ${n === 1 ? 'person' : 'people'}`; return json({ audiences: [{ id: 'all', name: 'Everyone', note: say(o.counts.active ?? 0) }, ...o.segments.map((g) => ({ id: `seg:${g.id}`, name: g.name, note: say(g.people) })), ...o.tags.map((t) => ({ id: `tag:${t.tag}`, name: `Tag “${t.tag}”`, note: say(t.n) }))], senders: d.filter((y) => y.ok).map((y) => ({ id: y.id, name: y.name, email: `@${y.name}` })), extra: null }); }
  if (part === 'report') { const id = new URL(req.url).searchParams.get('id') ?? ''; if (!z.uuid().safeParse(id).success) no(); return json({ report: await report(u, id) }); } return no();
});
export const POST = route(async (req, x) => {
  const u = await requireUser(); if ((await x.params).part !== 'domains') no(); await refuseSample(u.id, 'The sample workspace has no domains.'); if (!(await site()).mailing) throw new HttpError(503, 'Sending with Letterplate is not switched on yet.', 'not_configured'); const b = await body(req, z.union([z.object({ check: z.uuid() }), z.object({ name: z.string().trim().toLowerCase().max(200).transform((s) => s.replace(/^https?:\/\//, '').replace(/^.*@/, '').replace(/^www\./, '').replace(/\/.*$/, '')).refine((s) => /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(s), 'Write a domain like brand.com') })]));
  if ('check' in b) { limit(`domain:${u.id}`, 30, 600e3); return json({ domain: await checkDomain(u, b.check) }); } limit(`domain-add:${u.id}`, 10, 3600e3); if (/(^|\.)(gmail|googlemail|outlook|hotmail|live|yahoo|icloud|aol|proton|protonmail|gmx|mail)\.(com|net|me|de)$/.test(b.name)) throw new HttpError(400, `${b.name} belongs to a mail service, so nobody can send campaigns from it. Use a domain of your own.`, 'invalid'); return json({ domain: await addDomain(u, b.name) }, { status: 201 });
});
export const DELETE = route(async (req, x) => { const u = await requireUser(); if ((await x.params).part !== 'domains') no(); return json({ ok: await dropDomain(u, (await body(req, z.object({ id: z.uuid() }))).id) }); });
