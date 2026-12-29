import { resume, senders } from './sending';
import { z } from 'zod';
import { may, type Role } from '@/lib/admin';
import { htmlSample } from '@/lib/email/export';
import { COUNTS, EMAIL_LIMITS, type Count, type LimitChanges } from '@/lib/plans';
import { FAQ, HELP, HOME, TOPICS } from '@/lib/site/content';
import { LEGAL, LEGAL_IDS, NEEDED_TO_SELL } from '@/lib/site/legal';
import { DRAFTS, OPEN } from '@/lib/site/legal-drafts';
import { audit, change, type Admin } from './admin';
import { content, forgetContent } from './content';
import { q, tx } from './db';
import { parse } from './email';
import { fileStore, withFiles } from './files';
import { HttpError } from './http';
import { canVerify } from './mail';
import { canSeal } from './secrets';
import { google } from './signin';
import { forgetSite, put, site } from './site';
import { hasStripe, stripe, stripeReady } from './stripe';
import { answer, ticketCols, type Ticket } from './support';
/* What the admin area reads and writes, page by page. None of it opens somebody's email, except the one a person attached to a message. */
export const REAL = 'u.sample_of is null and not u.team_space';
const no = () => new HttpError(404, 'Not found.', 'missing'), like = (s: string) => `%${s.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`;
/* Overview */
export async function overview() {
  const [counts] = await q<Record<string, number>>(`select (select count(*)::int from users u where ${REAL}) as people, (select count(*)::int from users u where ${REAL} and u.created_at >= date_trunc('day', now())) as "newToday", (select count(*)::int from users u where ${REAL} and u.created_at > now() - interval '7 days') as "newPeople",
    (select count(*)::int from users u where ${REAL} and (u.last_login_at > now() - interval '7 days' or exists (select 1 from email_designs d where d.user_id = u.id and d.updated_at > now() - interval '7 days'))) as active, (select count(*)::int from users u where ${REAL} and u.plan = 'pro') as pro,
    (select coalesce(sum(amount), 0)::int from payments where state = 'paid' and at > now() - interval '30 days') as revenue, (select count(*)::int from payments where state = 'failed' and at > now() - interval '30 days') as "failedPayments", (select count(*)::int from tickets where state = 'open') as tickets, (select count(*)::int from submissions where state = 'review') as review,
    (select count(*)::int from email_designs d join users u on u.id = d.user_id where ${REAL} and d.kind = 'design' and d.deleted_at is null) as emails, (select count(*)::int from email_campaigns c join users u on u.id = c.user_id where ${REAL} and c.status = 'sent') as sent, (select count(*)::int from email_campaigns c join users u on u.id = c.user_id where ${REAL} and c.status = 'failed') as failed`);
  const days = await q<{ day: string; n: number }>(`select to_char(d, 'YYYY-MM-DD') as day, (select count(*)::int from users u where ${REAL} and u.created_at >= d and u.created_at < d + interval '1 day') as n from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d order by d`); return { counts, days };
}
export interface Need { what: string; who: string; since: string; go: string; href: string }
/** Everything that waits for somebody, oldest first. A role sees only what it can act on. */
export async function needsYou(role: Role): Promise<Need[]> {
  const l: Promise<Need[]>[] = [], add = (ok: boolean, sql: string, go: string, href: string) => { if (ok) l.push(q<{ what: string; who: string; since: string }>(sql).then((r) => r.map((x) => ({ ...x, go, href })))); };
  add(may(role, 'market.edit'), `select 'Template to review: ' || t.name as what, c.name as who, s.sent_at as since from submissions s join templates t on t.id = s.template_id join creators c on c.user_id = t.creator_id where s.state = 'review' order by s.sent_at limit 20`, 'Review', '/admin/market');
  add(may(role, 'market.edit'), `select 'Report about ' || t.name as what, 'A visitor' as who, r.created_at as since from reports r join templates t on t.id = r.template_id where r.state = 'open' order by r.created_at limit 20`, 'Read it', '/admin/market');
  if (may(role, 'support.edit')) l.push(q<{ id: string; what: string; who: string; since: string }>(`select t.id, 'Message ' || t.number || ': ' || t.subject as what, t.name as who, t.updated_at as since from tickets t where t.state = 'open' order by t.updated_at limit 20`).then((r) => r.map((x) => ({ ...x, go: 'Answer', href: `/admin/support?open=${x.id}` }))));
  add(may(role, 'money.view'), `select 'Payment failed' as what, p.email as who, p.at as since from payments p where p.state = 'failed' and p.at > now() - interval '30 days' and not exists (select 1 from payments o where o.user_id = p.user_id and o.state = 'paid' and o.at > p.at) order by p.at limit 20`, 'Look', '/admin/money');
  return (await Promise.all(l)).flat().sort((a, b) => Date.parse(a.since) - Date.parse(b.since)).slice(0, 25);
}
/* One account. Counts and dates, never what is written in an email. */
export async function person(id: string) {
  const [u] = await q(`select u.id, u.email, u.name, u.plan, u.plan_until as "planUntil", u.created_at as "createdAt", u.last_login_at as "lastLogin", u.verified_at as "verifiedAt", u.consented_at as "consentedAt", u.consent_version as "consentVersion", u.suspended_at as "suspendedAt", u.suspended_why as why, u.pass is not null as password, u.google_sub is not null as google, u.stripe_customer is not null as customer, (select role from admins a where a.user_id = u.id) as role,
    (select count(*)::int from email_designs d where d.user_id = u.id and d.kind = 'design' and d.deleted_at is null) as emails, (select coalesce(sum(size), 0)::bigint::text from email_assets a where a.user_id = u.id) as bytes, (select count(*)::int from email_campaigns c where c.user_id = u.id and c.status = 'sent') as campaigns, (select count(*)::int from ai_usage a where a.user_id = u.id and a.at >= date_trunc('month', now())) as jobs, (select count(*)::int from team_members m where m.user_id = u.id) as teams, (select state from creators c where c.user_id = u.id) as creator from users u where u.id = $1 and ${REAL}`, [id]); if (!u) throw no();
  const [tickets, payments] = await Promise.all([q(`select id, number, subject, state, updated_at as "updatedAt" from tickets where user_id = $1 order by updated_at desc limit 10`, [id]), q(`select id, amount, currency, state, at from payments where user_id = $1 order by at desc limit 10`, [id])]); return { person: u, tickets, payments };
}
/** Somebody asked us to delete what we hold. The address has to be typed, so the wrong row cannot be hit by accident. */
export async function deletePerson(a: Admin, b: { id: string; email: string; why: string }) {
  const [u] = await q<{ email: string; plan: string; stripe_customer: string | null; role: string | null; team: string | null }>(`select u.email, u.plan, u.stripe_customer, (select role from admins where user_id = u.id) as role, (select name from teams where owner_id = u.id limit 1) as team from users u where u.id = $1 and ${REAL}`, [b.id]); if (!u) throw no(); if (u.email !== b.email) throw new HttpError(400, 'Type the address of this account to delete it.', 'invalid');
  if (u.role) throw new HttpError(409, 'Take the admin role away first.', 'admin'); if (u.plan === 'pro' && u.stripe_customer) throw new HttpError(409, 'End the subscription first.', 'subscribed'); if (u.team) throw new HttpError(409, `This person owns the team “${u.team}”. It has to be handed over first.`, 'team');
  await withFiles(b.id, () => change(a, 'person.deleted', u.email, { why: b.why }, (t) => t('delete from users where id = $1', [b.id]))); return { ok: true };
}
/* Support */
export async function tickets(o: { state: string; text: string; page: number }) {
  const w = `($1 = '' or t.state = $1) and ($2 = '' or lower(t.subject || ' ' || t.email || ' ' || t.name || ' ' || t.number) like $3)`, v = [['open', 'waiting', 'closed'].includes(o.state) ? o.state : '', o.text, like(o.text)], [{ n }] = await q<{ n: number }>(`select count(*)::int as n from tickets t where ${w}`, v);
  return { found: n, tickets: await q(`select ${ticketCols}, (select name from users where id = t.owner_id) as owner from tickets t where ${w} order by (t.state = 'open') desc, t.updated_at desc limit 25 offset $4`, [...v, o.page * 25]), staff: await q(`select u.id, u.name from admins a join users u on u.id = a.user_id where a.role in ('super','admin','support') order by u.name`) };
}
const ticket = async (id: string) => { const [t] = await q<Ticket>(`select ${ticketCols} from tickets t where t.id = $1`, [id]); if (!t) throw no(); return t; };
export async function ticketOne(id: string) { const t = await ticket(id); return { ticket: t, lines: await q('select id, staff, author, body, internal, created_at as "createdAt" from ticket_messages where ticket_id = $1 order by created_at, id', [id]), others: await q(`select id, number, subject, state from tickets where id <> $1 and (user_id = $2 or email = $3) order by updated_at desc limit 10`, [id, t.userId, t.email]) }; }
/** An answer goes to the person. A note stays with the staff. Whoever writes first has the ticket. */
export async function answerTicket(a: Admin, b: { id: string; body: string; internal: boolean }) {
  const t = await ticket(b.id); let mailed = false; if (b.internal) await q('insert into ticket_messages (ticket_id, staff, internal, author, author_id, body) values ($1,true,true,$2,$3,$4)', [t.id, a.name, a.id, b.body]); else ({ mailed } = await answer(t, { staff: true, author: a.name, authorId: a.id, body: b.body }));
  await change(a, b.internal ? 'ticket.note' : 'ticket.answered', String(t.number), {}, (x) => x('update tickets set owner_id = coalesce(owner_id, $2) where id = $1', [t.id, a.id])); return { mailed, person: !!t.userId };
}
export async function takeTicket(a: Admin, b: { id: string; owner?: string | null; state?: 'open' | 'closed' }) {
  const t = await ticket(b.id); if (b.owner !== undefined) { const [o] = b.owner ? await q<{ name: string }>('select u.name from admins x join users u on u.id = x.user_id where u.id = $1', [b.owner]) : [{ name: 'nobody' }]; if (!o) throw no(); await change(a, 'ticket.given', String(t.number), { to: o.name }, (x) => x('update tickets set owner_id = $2 where id = $1', [t.id, b.owner])); }
  if (b.state && b.state !== t.state) await change(a, b.state === 'closed' ? 'ticket.closed' : 'ticket.opened', String(t.number), { before: t.state }, (x) => x('update tickets set state = $2, updated_at = now() where id = $1', [t.id, b.state])); return { ok: true };
}
/** The one email that staff may look at: the one that the person sent along with the message. */
export async function sharedLook(id: string, origin: string, dark: boolean) { const t = await ticket(id); if (!t.designId) throw new HttpError(404, 'No email was sent along with this message.', 'missing'); const [d] = await q<{ doc: unknown }>('select doc from email_designs where id = $1 and user_id = $2', [t.designId, t.userId]); if (!d) throw new HttpError(404, 'The email was deleted or moved.', 'missing'); return (await htmlSample(parse(d.doc), origin, dark)).html; }
/* Texts of the website */
const line = (max: number) => z.string().trim().max(max), TEXTS: Record<string, z.ZodType> = {
  home: z.object({ title: line(90).min(5, 'Write the headline'), lead: line(300).min(10, 'Write the sentence under it') }), faq: z.array(z.tuple([line(160).min(5, 'Write the question'), line(900).min(5, 'Write the answer')])).max(20), support: z.union([z.literal(''), z.email('This address is not valid').trim().toLowerCase()]),
  help: z.array(z.object({ slug: z.string().regex(/^[a-z0-9-]{3,60}$/, 'The address uses small letters, digits and dashes'), topic: z.enum(TOPICS), title: line(120).min(3, 'Give it a title'), body: z.string().trim().min(10, 'Write the article').max(20000) })).max(100),
  ...Object.fromEntries(LEGAL_IDS.map((k) => [`legal.${k}`, z.object({ body: z.string().trim().max(60000), final: z.boolean(), date: z.string().regex(/^\d{4}-\d\d-\d\d$/) }).refine((v) => !v.final || v.body.length > 300, 'A final text needs its words first').refine((v) => !v.final || !v.body.includes(OPEN), 'Decide every place marked OWNER TO DECIDE first')])),
};
export async function contentNow() { const c = await content(); return { home: c.home, faq: c.faq, support: c.support, help: c.help, legal: LEGAL_IDS.map((id) => ({ id, name: LEGAL[id].title, heads: LEGAL[id].heads, needed: NEEDED_TO_SELL.includes(id), draft: DRAFTS[id] ?? '', ...(c.legal[id] ?? { body: '', final: false, date: '' }) })), usual: { home: HOME, faq: FAQ, help: HELP.map((h) => h.slug) }, posts: await q(`select id, kind, slug, title, summary, body, live_at as "liveAt", updated_at as "updatedAt" from site_posts order by kind, coalesce(live_at, created_at) desc limit 300`) }; }
export async function saveText(a: Admin, b: { key: string; value?: unknown }) {
  const s = TEXTS[b.key]; if (!s) throw no(); if (b.key.startsWith('legal.') && !['super'].includes(a.role)) throw new HttpError(403, 'Only a super admin changes legal texts.', 'role'); const [was] = await q<{ value: unknown }>('select value from site_settings where key = $1', [`content.${b.key}`]);
  if (b.value === null) await change(a, 'text.reset', b.key, { before: short(was?.value) }, (t) => t('delete from site_settings where key = $1', [`content.${b.key}`]));
  else { const r = s.safeParse(b.value); if (!r.success) throw new HttpError(400, r.error.issues[0].message, 'invalid'); await change(a, 'text.changed', b.key, { before: short(was?.value) }, (t) => put(`content.${b.key}`, r.data, t)); } forgetContent(); forgetSite(); return { ok: true };
}
/** The old words, kept in the log so a change can be undone by hand. */
const short = (v: unknown) => (v === undefined ? 'the built in text' : (typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 4000));
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'post';
export async function savePost(a: Admin, b: { id?: string; kind: 'blog' | 'changelog'; title: string; summary: string; body: string; live: boolean }) {
  if (b.live && b.body.length < 20) throw new HttpError(400, 'Write the text before it goes live.', 'invalid');
  if (b.id) { const [was] = await q<{ title: string; body: string }>('select title, body from site_posts where id = $1', [b.id]); if (!was) throw no(); await change(a, 'post.changed', b.title, { before: short(`${was.title}\n${was.body}`) }, (t) => t('update site_posts set title = $2, summary = $3, body = $4, live_at = case when $5 then coalesce(live_at, now()) else null end, updated_at = now() where id = $1', [b.id, b.title, b.summary, b.body, b.live])); return { id: b.id }; }
  const base = slug(b.title), taken = new Set((await q<{ slug: string }>('select slug from site_posts where kind = $1 and slug like $2', [b.kind, `${base}%`])).map((r) => r.slug)); let s = base; for (let i = 2; taken.has(s); i++) s = `${base}-${i}`;
  return change(a, 'post.added', b.title, { kind: b.kind }, async (t) => (await t<{ id: string }>('insert into site_posts (kind, slug, title, summary, body, author, live_at) values ($1,$2,$3,$4,$5,$6, case when $7 then now() end) returning id', [b.kind, s, b.title, b.summary, b.body, a.name, b.live]))[0]);
}
export async function removePost(a: Admin, b: { id: string; why: string }) { const [was] = await q<{ title: string; body: string }>('select title, body from site_posts where id = $1', [b.id]); if (!was) throw no(); await change(a, 'post.removed', was.title, { why: b.why, before: short(was.body) }, (t) => t('delete from site_posts where id = $1', [b.id])); return { ok: true }; }
/* Plans, limits and coupons */
export async function planNow() { const s = await site(); return { prices: s.prices, share: s.share, least: s.least, hold: s.hold, days: s.days, limits: Object.fromEntries((['free', 'pro'] as const).map((p) => [p, Object.fromEntries((Object.keys(COUNTS) as Count[]).map((k) => [k, k === 'storage' ? EMAIL_LIMITS[p][k] / 1e6 : EMAIL_LIMITS[p][k]]))])) as Record<'free' | 'pro', Record<Count, number>>, selling: s.selling, stripe: hasStripe() }; }
const n = (min: number, max: number) => z.number().int('Use whole numbers').min(min).max(max), counts = z.object({ kits: n(1, 500), blocks: n(1, 5000), storage: n(10, 100000), ai: n(0, 100000) }), planShape = z.object({ prices: z.object({ pro: n(1, 1000), team: n(1, 1000), seats: n(2, 100), year: n(0, 10000), mail: n(0, 1000), jobs: n(0, 1000) }), share: z.number().min(.5, 'Creators keep at least half').max(1), least: n(100, 100000), hold: n(0, 90), days: z.string().trim().max(40).regex(/^[^<>]*$/, 'Plain words only'), limits: z.object({ free: counts, pro: counts }) });
export async function savePlans(a: Admin, raw: unknown) {
  const r = planShape.safeParse(raw); if (!r.success) throw new HttpError(400, `${r.error.issues[0].path.join(' ')}: ${r.error.issues[0].message}`, 'invalid'); const b = r.data, was = await planNow(), flat = (o: object, p = ''): [string, unknown][] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v ? flat(v, `${p}${k} `) : [[`${p}${k}`, v] as [string, unknown]])), old = new Map(flat({ prices: was.prices, share: was.share, least: was.least, hold: was.hold, days: was.days, limits: was.limits })), diff = flat(b).filter(([k, v]) => old.get(k) !== v); if (!diff.length) return { ok: true, changed: 0 };
  const limits: LimitChanges = { free: { ...b.limits.free, storage: b.limits.free.storage * 1e6 }, pro: { ...b.limits.pro, storage: b.limits.pro.storage * 1e6 } };
  await change(a, 'plans.changed', diff.map(([k]) => k).join(', '), Object.fromEntries(diff.flatMap(([k, v]) => [[k, v], [`${k} before`, old.get(k)]])), async (t) => { await put('plans.prices', b.prices, t); await put('plans.limits', limits, t); await put('market.share', b.share, t); await put('market.least', b.least, t); await put('market.hold', b.hold, t); await put('market.days', b.days, t); }); forgetSite(); return { ok: true, changed: diff.length };
}
interface Promo { id: string; code: string; active: boolean; times_redeemed: number; max_redemptions: number | null; coupon?: { percent_off: number | null; duration_in_months: number | null }; promotion?: { coupon?: { percent_off: number | null; duration_in_months: number | null } } }
/** Coupons live at Stripe, because Stripe takes the money. Without a key there are none. */
export async function coupons() { if (!hasStripe()) return null; try { return (await stripe<{ data: Promo[] }>('promotion_codes?limit=50')).data.map((c) => { const p = c.coupon ?? c.promotion?.coupon; return { id: c.id, code: c.code, active: c.active, used: c.times_redeemed, max: c.max_redemptions, percent: p?.percent_off ?? null, months: p?.duration_in_months ?? null }; }); } catch { return null; } }
export async function addCoupon(a: Admin, b: { code: string; percent: number; months: number; max: number | null }) {
  if (!hasStripe()) throw new HttpError(503, 'Payments are not connected yet. Set STRIPE_SECRET_KEY first.', 'billing_off');
  const c = await stripe<{ id: string }>('coupons', { percent_off: String(b.percent), duration: 'repeating', duration_in_months: String(b.months), name: b.code }), p = await stripe<{ id: string }>('promotion_codes', { coupon: c.id, code: b.code, ...(b.max ? { max_redemptions: String(b.max) } : {}) }); await tx((t) => audit(t, a, 'coupon.added', b.code, { percent: b.percent, months: b.months, max: b.max ?? 'no limit' })); return { id: p.id };
}
/** Gives the money of one plan payment back. The record changes only after Stripe said yes. */
export async function refundPlan(a: Admin, b: { id: string; why: string }) {
  const [p] = await q<{ amount: number; ref: string; email: string }>(`select amount, ref, email from payments where id = $1 and state = 'paid'`, [b.id]); if (!p) throw no(); if (!hasStripe()) throw new HttpError(503, 'Payments are not connected yet.', 'billing_off'); if (!p.ref) throw new HttpError(409, 'Stripe did not send the number of this payment. Refund it in the Stripe dashboard.', 'by_hand');
  await stripe('refunds', { [p.ref.startsWith('pi_') ? 'payment_intent' : 'charge']: p.ref, reason: 'requested_by_customer' }); await change(a, 'payment.refunded', p.email, { amount: p.amount, why: b.why }, (t) => t(`update payments set state = 'refunded', why = $2 where id = $1`, [b.id, b.why])); return { ok: true };
}
/* Money of the plans */
export const planMoney = async () => ({ stripe: stripeReady(), payments: await q(`select p.id, p.email, p.amount, p.currency, p.state, p.why, p.at from payments p order by p.at desc limit 100`), subscribers: await q(`select u.id, u.email, u.name, u.plan_until as "until", (select p.state from payments p where p.user_id = u.id order by p.at desc limit 1) as last from users u where ${REAL} and u.plan = 'pro' and u.stripe_customer is not null order by u.plan_until desc nulls last limit 200`) });
/* The assistant */
export async function usageNow() {
  const [[t], days, by, top] = await Promise.all([q(`select count(*)::int as jobs, count(distinct user_id)::int as people, count(*) filter (where not ok)::int as failed, count(*) filter (where not own)::int as ours, coalesce(sum(tokens), 0)::bigint::text as tokens from ai_usage where at >= date_trunc('month', now())`), q(`select to_char(d, 'YYYY-MM-DD') as day, (select count(*)::int from ai_usage a where a.at >= d and a.at < d + interval '1 day') as n from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d order by d`),
    q(`select provider, model, own, count(*)::int as jobs, count(*) filter (where not ok)::int as failed, coalesce(sum(tokens), 0)::bigint::text as tokens from ai_usage where at >= date_trunc('month', now()) group by 1, 2, 3 order by 4 desc limit 30`), q(`select u.id, u.email, u.plan, count(*)::int as jobs, coalesce(sum(a.tokens), 0)::bigint::text as tokens from ai_usage a join users u on u.id = a.user_id where a.at >= date_trunc('month', now()) and not a.own group by 1, 2, 3 order by 4 desc limit 20`)]); return { total: t, days, by, top, limits: { free: EMAIL_LIMITS.free.ai, pro: EMAIL_LIMITS.pro.ai } };
}
/* Sending */
export async function sendingNow() {
  const [own, by, failed, tests] = await Promise.all([senders(), q(`select case when c.settings->>'via' = 'gr8r' then 'gr8r' else coalesce(k.provider, 'removed') end as provider, count(*) filter (where c.status = 'sent')::int as sent, count(*) filter (where c.status in ('failed','paused'))::int as failed, count(*) filter (where c.status in ('sending','scheduled'))::int as waiting from email_campaigns c left join connections k on k.id = c.connection_id join users u on u.id = c.user_id where ${REAL} and c.status <> 'draft' and c.updated_at > now() - interval '30 days' group by 1 order by 2 desc`), q(`select c.id, u.email, c.message, c.updated_at as at from email_campaigns c join users u on u.id = c.user_id where ${REAL} and c.status in ('failed','paused') and c.updated_at > now() - interval '30 days' order by c.updated_at desc limit 50`), q(`select status, count(*)::int as n from email_tests where created_at > now() - interval '30 days' group by 1`).catch(() => [])]); return { by, failed, tests, own, on: (await site()).mailing, clock: (await site()).clock, mail: canVerify() };
}
/** Starts a workspace again that was stopped for spam marks or dead addresses. */
export async function startSender(a: Admin, b: { id: string; why: string }) { const [u] = await q<{ email: string }>('select email from users where id = $1', [b.id]); if (!u || !(await resume(b.id))) throw no(); await change(a, 'sender.resumed', u.email, { why: b.why }, async () => null); return { ok: true }; }
/** What only the owner of the site can do. Names of settings, never their values. */
export async function setup() {
  const e = process.env, s = await site(), { legal, support } = await content(), row = (name: string, ok: boolean, why: string, set: string) => ({ name, ok, why, set });
  return [row('Address of the site', !!e.APP_URL, 'Links in emails and search results use it', 'APP_URL'), row('Mail of the site', canVerify(), 'Sign in codes, answers of support and tests to yourself', 'MAIL_KEY, MAIL_FROM'), row('Sign in with Google', !!google(), 'The Google button on the sign in page', 'GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET'), row('Built in assistant', !!(e.AI_PROVIDER && e.AI_KEY && e.AI_MODEL), 'Free jobs for everyone each month', 'AI_PROVIDER, AI_KEY, AI_MODEL'), row('Sending', s.mailing && !!e.SEND_WEBHOOK_SECRET, 'Campaigns to an own audience. Bounces and spam marks arrive at /api/webhooks/send', 'SEND_PROVIDER, SEND_KEY, SEND_WEBHOOK_SECRET'), row('Scheduler', s.clock, 'Something that opens /api/cron/send every five minutes with CRON_SECRET, for set times and large campaigns', 'CRON_SECRET'),
    row('Payments', stripeReady(), 'Selling Pro', 'STRIPE_SECRET_KEY, STRIPE_PRICE_ID, STRIPE_WEBHOOK_SECRET'), row('Team plan', stripeReady() && !!process.env.STRIPE_TEAM_PRICE_ID, 'A price for each person', 'STRIPE_TEAM_PRICE_ID'), row('Legal texts', NEEDED_TO_SELL.every((k) => legal[k]?.final), 'Nothing is sold before Terms, Privacy and Refunds are final', 'Website, then Legal'), row('Paid templates', s.buying, 'The switch, the texts for the marketplace and the payments together. Creators outside your country need an answer of Stripe first', 'System, then Switches'), row('Sale of Pro', s.selling, 'The switch, the texts and the payments together', 'System, then Switches'), row('Address for support', !!support, 'Shown on the contact page', 'Website, or SUPPORT_EMAIL'),
    row('Pictures', fileStore() !== 'db', fileStore() === 'db' ? 'Uploads are kept in the database for now' : 'Uploads have a store of their own', 'BLOB_STORE_ID'), row('Own address for pictures', !!e.ASSET_BASE_URL, 'Pictures in emails load from your domain', 'ASSET_BASE_URL'), row('Encryption', canSeal(), 'Keys of customers are stored sealed', 'CREDENTIALS_KEY'), row('Daily job', !!e.CRON_SECRET, 'Empties the trash and reads results', 'CRON_SECRET')];
}
