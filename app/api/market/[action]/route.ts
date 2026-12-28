import { z } from 'zod';
import { appUrl, body, HttpError, json, limit, route } from '@/lib/server/http';
import { currentUser, requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { ownDesign } from '@/lib/server/email';
import { metaInput, decline, docOf, myTemplates, newer, offer, offers, prepare, previewHtml, rate, ratings, retire, runChecks, send, skipNewer, takeNewer, useTemplate, versionsOf } from '@/lib/server/market';
import { addNote, apply, countView, creatorOf, notesOf, shareFor } from '@/lib/server/creators';
import { askRefund, checkStripe, earningsOf, joinStripe, purchases, take } from '@/lib/server/sales';
import { connected } from '@/lib/server/payments';
import { describeFor, findFor, firstLook } from '@/lib/server/ai/market';
import { HOUSE } from '@/lib/server/ai/house';
import { forSale, marked } from '@/lib/email/places';
import { after } from 'next/server';
import { flagsFor, site } from '@/lib/server/site';
import { BUMPS, REPORTS, type Bump } from '@/lib/market';
import { worksIn } from '@/lib/email/works';
export const maxDuration = 60;
const ai = z.object({ connection: z.union([z.uuid(), z.literal(HOUSE)]), model: z.string().max(200).default('') }).optional(), from = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
const id = z.uuid(), no = () => new HttpError(404, 'Not found.', 'missing'), note = z.string().trim().min(5, 'Say what this version changes').max(600), keys = <T extends string>(o: object) => z.enum(Object.keys(o) as [T, ...T[]]);
export const GET = route(async (req, x) => {
  const p = new URL(req.url).searchParams, u = await currentUser(); switch ((await x.params).action) {
    case 'list': return json({ templates: await offers(p.get('q') ?? '') });
    case 'item': { const t = await offer(p.get('id') ?? '', u); if (!t.mine && t.state === 'live') await countView(t.id, from(req)); return json({ template: t, works: worksIn(await docOf(t.versionId)).map((w) => ({ name: w.name, ok: w.ok, notes: w.lines.map((l) => l.what) })), versions: (await versionsOf(t.id)).filter((v, i, l) => i >= l.findIndex((y) => y.id === t.versionId)), ratings: await ratings(t.id), pay: (await site()).buying, brand: !!u && (await q('select 1 from email_brands where user_id = $1 and active', [u.id])).length > 0 }); }
    case 'preview': { limit(`market-look:${u?.id ?? req.headers.get('x-forwarded-for') ?? ''}`, 200, 600e3); const t = await offer(p.get('id') ?? '', u), v = p.get('version'); if (v && !(await versionsOf(t.id)).some((y) => y.id === v)) throw no(); return json({ html: await previewHtml({ version: v ?? t.versionId, user: u, brand: p.has('brand'), dark: p.has('dark'), origin: appUrl(req) }) }); }
    case 'mine': { const me = await requireUser(), [c, s, f] = await Promise.all([creatorOf(me.id), site(), flagsFor(me)]); return json({ creator: c, market: f.market || !!c, direct: s.flags.creators, templates: c ? await myTemplates(me) : [], share: await shareFor(me.id), least: s.least, days: s.days, buying: s.buying, payouts: !!connected() }); }
    case 'money': return json(await earningsOf(await requireUser()));
    case 'stripe': return json({ ok: await checkStripe(await requireUser()) });
    case 'purchases': return json({ list: await purchases(await requireUser()) });
    case 'notes': { const me = await requireUser(), sid = id.parse(p.get('submission')); if (!(await q('select 1 from submissions s join templates t on t.id = s.template_id where s.id = $1 and t.creator_id = $2', [sid, me.id])).length) throw no(); return json({ notes: await notesOf(sid) }); }
    case 'owned': { const me = await requireUser(); return json({ templates: await q(`select t.id, t.name, t.category, t.state, c.name as creator, l.created_at as "createdAt" from licenses l join templates t on t.id = l.template_id join creators c on c.user_id = t.creator_id where l.user_id = $1 and l.ended_at is null order by l.created_at desc`, [me.id]) }); }
    case 'newer': return json({ next: await newer(await requireUser(), p.get('design') ?? '') });
  } throw no();
});
export const POST = route(async (req, x) => {
  const action = (await x.params).action;
  /* Finding a template needs no account. Only the assistant does. */
  if (action === 'find') { const me = await currentUser(); limit(`market-find:${me?.id ?? from(req)}`, 40, 600e3); const b = await body(req, z.object({ say: z.string().trim().min(3, 'Write a few words').max(600), ai })); return json(await findFor(me, b.say, b.ai)); }
  const u = await requireUser(), who = u.real ?? u.id; switch (action) {
    case 'creator': { limit(`creator:${who}`, 20, 3600e3); const b = await body(req, z.object({ name: z.string().trim().min(2, 'Write the name people see').max(60), about: z.string().trim().max(300).default(''), site: z.union([z.literal(''), z.url({ protocol: /^https$/, error: 'Use an address that starts with https' })]).default(''), work: z.string().trim().max(1000).default(''), picture: z.union([z.literal(''), z.string().max(60_000, 'Use a smaller picture').regex(/^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/, 'Use a PNG, JPG or WebP picture')]).optional() })); return json(await apply(u, b)); }
    case 'check': { limit(`market-check:${who}`, 30, 600e3); const b = await body(req, z.object({ design: id, template: id.optional() })), d = await ownDesign(u, b.design), c = forSale(d.doc); return json({ checks: await runChecks(u, c.doc, appUrl(req), b.template), took: c.took, places: marked(d.doc).length }); }
    case 'describe': { limit(`market-describe:${who}`, 30, 600e3); const b = await body(req, z.object({ design: id, ai })), d = await ownDesign(u, b.design); return json(await describeFor(u, d.doc, d.name, b.ai)); }
    case 'prepare': { limit(`market-prepare:${who}`, 40, 3600e3); const b = await body(req, z.object({ design: id, template: id.optional(), meta: metaInput.optional(), bump: keys<Bump>(BUMPS).optional(), note })); return json(await prepare(u, { ...b, via: 'app' }), { status: 201 }); }
    case 'send': { limit(`market-send:${who}`, 20, 3600e3); const b = await body(req, z.object({ submission: id, own: z.boolean().default(false) })); const r = await send(u, b.submission, appUrl(req), b.own); /* The reviewer finds a first look of the assistant next to it, when this site has one. */ if (r.state === 'review' && (await site()).ai) after(() => firstLook(b.submission).catch((e) => console.error('[gr8r-look]', (e as Error).message))); return json(r); }
    case 'note': { limit(`market-note:${who}`, 30, 3600e3); const b = await body(req, z.object({ submission: id, body: z.string().trim().min(2, 'Write a message').max(2000) })); await addNote(b.submission, { id: u.id, staff: false }, b.body); return json({ ok: true }, { status: 201 }); }
    case 'stripe': { limit(`market-stripe:${who}`, 10, 3600e3); const b = await body(req, z.object({ country: z.string().regex(/^[A-Z]{2}$/, 'Choose your country') })); return json(await joinStripe(u, b.country, `${appUrl(req)}/creator?tab=payouts`)); }
    case 'refund': { limit(`market-refund:${who}`, 20, 3600e3); const b = await body(req, z.object({ order: id, reason: z.string().trim().min(10, 'Say in a sentence what is wrong').max(1000) })); await askRefund(u, b.order, b.reason); return json({ ok: true }, { status: 201 }); }
    case 'decline': await decline(u, (await body(req, z.object({ submission: id }))).submission); return json({ ok: true });
    case 'retire': { const b = await body(req, z.object({ id, on: z.boolean() })); await retire(u, b.id, b.on); return json({ ok: true }); }
    case 'take': { limit(`market-take:${who}`, 60, 3600e3); const b = await body(req, z.object({ id })); return json(await take(u, b.id, `${appUrl(req)}/market/${b.id}`)); }
    case 'use': { limit(`design:${u.id}`, 120, 3600e3); const b = await body(req, z.object({ id })); return json({ design: await useTemplate(u, b.id) }, { status: 201 }); }
    case 'rate': { limit(`market-rate:${who}`, 20, 3600e3); const b = await body(req, z.object({ id, stars: z.number().int().min(1).max(5), text: z.string().trim().max(1000).default('') })); await rate(u, b.id, b.stars, b.text); return json({ ok: true }); }
    case 'report': { limit(`market-report:${who}`, 10, 3600e3); const b = await body(req, z.object({ id, kind: keys<keyof typeof REPORTS>(REPORTS), text: z.string().trim().max(1000).default('') })), t = await offer(b.id, u); await q('insert into reports (template_id, user_id, kind, body) values ($1,$2,$3,$4)', [t.id, who, b.kind, b.text]); return json({ ok: true }, { status: 201 }); }
    case 'newer': { const b = await body(req, z.object({ design: id, to: id, take: z.union([z.literal('all'), z.array(z.string().max(40)).max(200)]) })); if (Array.isArray(b.take) && !b.take.length) { await skipNewer(u, b.design, b.to); return json({ ok: true }); } return json({ design: await takeNewer(u, b.design, b.take, b.to) }); }
  } throw no();
});
