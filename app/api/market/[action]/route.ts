import { z } from 'zod';
import { appUrl, body, HttpError, json, limit, route } from '@/lib/server/http';
import { currentUser, requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { ownDesign } from '@/lib/server/email';
import { becomeCreator, creatorOf, decline, docOf, myTemplates, newer, offer, offers, prepare, previewHtml, rate, ratings, retire, runChecks, send, skipNewer, take, takeNewer, useTemplate, versionsOf } from '@/lib/server/market';
import { provider } from '@/lib/server/payments';
import { site } from '@/lib/server/site';
import { BUMPS, LICENSES, REPORTS, type Bump, type License } from '@/lib/market';
import { worksIn } from '@/lib/email/works';
import { CATEGORIES } from '@/lib/email/templates/meta';
export const maxDuration = 60;
const id = z.uuid(), no = () => new HttpError(404, 'Not found.', 'missing'), note = z.string().trim().min(5, 'Say what this version changes').max(600), keys = <T extends string>(o: object) => z.enum(Object.keys(o) as [T, ...T[]]);
const meta = z.object({ name: z.string().trim().min(3, 'Give the template a name').max(60), note: z.string().trim().min(10, 'Describe it in one sentence').max(160), category: z.enum(CATEGORIES), tags: z.array(z.string().trim().toLowerCase().regex(/^[\p{L}\p{N} -]{2,24}$/u, 'Tags are short words')).max(8).default([]), price: z.number().int().min(0).max(100000).refine((v) => v === 0 || v >= 100, 'The lowest price is $1'), license: keys<License>(LICENSES), ai: z.boolean().default(false) });
export const GET = route(async (req, x) => {
  const p = new URL(req.url).searchParams, u = await currentUser(); switch ((await x.params).action) {
    case 'list': return json({ templates: await offers(p.get('q') ?? '') });
    case 'item': { const t = await offer(p.get('id') ?? '', u); return json({ template: t, works: worksIn(await docOf(t.versionId)).map((w) => ({ name: w.name, ok: w.ok, notes: w.lines.map((l) => l.what) })), versions: (await versionsOf(t.id)).filter((v, i, l) => i >= l.findIndex((y) => y.id === t.versionId)), ratings: await ratings(t.id), pay: !!provider(), brand: !!u && (await q('select 1 from email_brands where user_id = $1 and active', [u.id])).length > 0 }); }
    case 'preview': { limit(`market-look:${u?.id ?? req.headers.get('x-forwarded-for') ?? ''}`, 200, 600e3); const t = await offer(p.get('id') ?? '', u), v = p.get('version'); if (v && !(await versionsOf(t.id)).some((y) => y.id === v)) throw no(); return json({ html: await previewHtml({ version: v ?? t.versionId, user: u, brand: p.has('brand'), dark: p.has('dark'), origin: appUrl(req) }) }); }
    case 'mine': { const me = await requireUser(), c = await creatorOf(me.id); return json({ creator: c, open: (await site()).flags.creators, templates: c ? await myTemplates(me) : [], pay: !!provider(), payouts: c ? await q('select id, amount, currency, note, created_at as "createdAt" from payouts where creator_id = $1 order by created_at desc limit 50', [me.id]) : [] }); }
    case 'owned': { const me = await requireUser(); return json({ templates: await q(`select t.id, t.name, t.category, t.state, c.name as creator, l.created_at as "createdAt" from licenses l join templates t on t.id = l.template_id join creators c on c.user_id = t.creator_id where l.user_id = $1 and l.ended_at is null order by l.created_at desc`, [me.id]) }); }
    case 'newer': return json({ next: await newer(await requireUser(), p.get('design') ?? '') });
  } throw no();
});
export const POST = route(async (req, x) => {
  const u = await requireUser(), who = u.real ?? u.id; switch ((await x.params).action) {
    case 'creator': { limit(`creator:${who}`, 20, 3600e3); const b = await body(req, z.object({ name: z.string().trim().min(2, 'Write the name people see').max(60), about: z.string().trim().max(300).default(''), site: z.union([z.literal(''), z.url({ protocol: /^https$/, error: 'Use an address that starts with https' })]).default('') })); await becomeCreator(u, b); return json({ ok: true }); }
    case 'check': { limit(`market-check:${who}`, 30, 600e3); const b = await body(req, z.object({ design: id, template: id.optional() })), d = await ownDesign(u, b.design); return json({ checks: await runChecks(u, d.doc, appUrl(req), b.template) }); }
    case 'prepare': { limit(`market-prepare:${who}`, 40, 3600e3); const b = await body(req, z.object({ design: id, template: id.optional(), meta: meta.optional(), bump: keys<Bump>(BUMPS).optional(), note })); return json(await prepare(u, { ...b, via: 'app' }), { status: 201 }); }
    case 'send': { limit(`market-send:${who}`, 20, 3600e3); const b = await body(req, z.object({ submission: id })); return json(await send(u, b.submission, appUrl(req))); }
    case 'decline': await decline(u, (await body(req, z.object({ submission: id }))).submission); return json({ ok: true });
    case 'retire': { const b = await body(req, z.object({ id, on: z.boolean() })); await retire(u, b.id, b.on); return json({ ok: true }); }
    case 'take': { limit(`market-take:${who}`, 60, 3600e3); const b = await body(req, z.object({ id })); return json(await take(u, b.id, `${appUrl(req)}/market/${b.id}`)); }
    case 'use': { limit(`design:${u.id}`, 120, 3600e3); const b = await body(req, z.object({ id })); return json({ design: await useTemplate(u, b.id) }, { status: 201 }); }
    case 'rate': { limit(`market-rate:${who}`, 20, 3600e3); const b = await body(req, z.object({ id, stars: z.number().int().min(1).max(5), text: z.string().trim().max(1000).default('') })); await rate(u, b.id, b.stars, b.text); return json({ ok: true }); }
    case 'report': { limit(`market-report:${who}`, 10, 3600e3); const b = await body(req, z.object({ id, kind: keys<keyof typeof REPORTS>(REPORTS), text: z.string().trim().max(1000).default('') })), t = await offer(b.id, u); await q('insert into reports (template_id, user_id, kind, body) values ($1,$2,$3,$4)', [t.id, who, b.kind, b.text]); return json({ ok: true }, { status: 201 }); }
    case 'newer': { const b = await body(req, z.object({ design: id, to: id, take: z.union([z.literal('all'), z.array(z.string().max(40)).max(200)]) })); if (Array.isArray(b.take) && !b.take.length) { await skipNewer(u, b.design, b.to); return json({ ok: true }); } return json({ design: await takeNewer(u, b.design, b.take, b.to) }); }
  } throw no();
});
