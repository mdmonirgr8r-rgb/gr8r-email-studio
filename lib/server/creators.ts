import { randomBytes } from 'node:crypto';
import { CATEGORIES, TEMPLATE_META } from '@/lib/email/templates/meta';
import { slugify, type CState, type Offer } from '@/lib/market';
import { slugOf } from '@/lib/site/content';
import { change, type Admin } from './admin';
import type { User } from './auth';
import { q, type Db } from './db';
import type { MailKind } from '@/lib/notices';
import { HttpError } from './http';
import { canVerify, postNote } from './mail';
import { FROM, OFFER } from './market';
import { PUBLIC_URL } from './origin';
import { refuseSample } from './sample';
import { flagsFor, site } from './site';
/** Creators: how somebody becomes one, the pages everyone can open, and what staff and creators write to each other. */
export interface Creator { name: string; about: string; site: string; work: string; picture: string; slug: string | null; state: CState; answer: string; share: number | null; shareUntil: string | null; stripeAccount: string | null; stripeOk: boolean }
const COLS = `name, about, site, work, picture, slug, state, answer, case when share_until > now() then share end as share, case when share_until > now() then share_until end as "shareUntil", stripe_account as "stripeAccount", stripe_ok as "stripeOk"`;
export const creatorOf = async (user: string) => (await q<Creator>(`select ${COLS} from creators where user_id = $1`, [user]))[0] ?? null;
/** What this person keeps of one sale: the share that staff agreed with them, or the one of the site. */
export const shareFor = async (creator: string) => (await q<{ share: number }>('select share from creators where user_id = $1 and share is not null and share_until > now()', [creator]))[0]?.share ?? (await site()).share;
const TAKEN = new Set([...TEMPLATE_META.map((t) => t.id), ...CATEGORIES.map(slugOf)]);
/** A free address made from a name. It stays the same afterwards, so links keep working. */
export async function freeSlug(t: Db['q'], table: 'templates' | 'creators', name: string): Promise<string> { const base = slugify(name) || (table === 'creators' ? 'creator' : 'template'); for (let i = 0; i < 6; i++) { const s = i ? `${base}-${i < 4 ? i + 1 : randomBytes(3).toString('hex')}` : base; if (!(table === 'templates' && TAKEN.has(s)) && !(await t(`select 1 from ${table} where slug = $1`, [s])).length) return s; } return `${base}-${randomBytes(6).toString('hex')}`; }
/** A short message about the marketplace: always in the app, and by email when this site can send any. Mail that fails never stops the work. */
export async function tellPerson(id: string, text: string, m?: { subject: string; path: string; label: string; /** The person can turn this kind of email off. */ kind?: MailKind }) {
  await q('insert into person_notes (user_id, body) select id, $2 from users where id = $1 and not team_space union all select user_id, $2 from team_members where team_id = $1', [id, text.slice(0, 400)]); if (!m || !canVerify()) return;
  const to = await q<{ email: string }>(`select email from users where id = $1 and not team_space and not ($2 = any(mail_off)) union select u.email from team_members m join users u on u.id = m.user_id where m.team_id = $1 and m.role in ('owner','admin') and not ($2 = any(u.mail_off))`, [id, m.kind ?? '']); await Promise.all(to.slice(0, 5).map((x) => postNote(x.email, m.subject, text, `${PUBLIC_URL}${m.path}`, m.label, !!m.kind).catch((e) => console.error('[gr8r-mail]', (e as Error).message))));
}
export interface Profile { name: string; about: string; site: string; work: string; picture?: string }
/** Asks to sell, or changes the profile of somebody who already does. People who were invited, and everyone while submissions are open, start at once. The rest wait for a person. */
export async function apply(u: User, p: Profile): Promise<{ state: CState }> {
  await refuseSample(u.id); const c = await creatorOf(u.id), s = await site(); if (c?.state === 'closed') throw new HttpError(403, 'This creator account was closed. Write to us if that is wrong.', 'closed'); const in_ = c?.state === 'active' || c?.state === 'invited' || s.flags.creators; if (!in_ && !(await flagsFor(u)).market) throw new HttpError(403, 'Selling templates is not open yet.', 'closed'); if (!in_ && p.work.trim().length < 10) throw new HttpError(400, 'Show us one or two of your designs, with a link.', 'invalid');
  const state: CState = in_ ? 'active' : 'applied', slug = c?.slug ?? (state === 'active' ? await freeSlug(q, 'creators', p.name) : null);
  await q(`insert into creators (user_id, name, about, site, work, picture, state, slug, applied_at) values ($1,$2,$3,$4,$5,$6,$7,$8,now()) on conflict (user_id) do update set name = excluded.name, about = excluded.about, site = excluded.site, work = case when excluded.work <> '' then excluded.work else creators.work end, picture = case when $9 then excluded.picture else creators.picture end, state = excluded.state, slug = excluded.slug, applied_at = coalesce(case when creators.state <> 'refused' then creators.applied_at end, now())`, [u.id, p.name, p.about, p.site, p.work, p.picture ?? '', state, slug, p.picture !== undefined]); return { state };
}
export async function decideCreator(a: Admin, b: { id: string; ok: boolean; why: string }) {
  const [c] = await q<{ name: string; slug: string | null }>(`select name, slug from creators where user_id = $1 and state = 'applied'`, [b.id]); if (!c) throw new HttpError(409, 'Somebody decided this already.', 'done'); if (!b.ok && b.why.length < 10) throw new HttpError(400, 'Say why, so the person knows what to do next.', 'invalid');
  await change(a, b.ok ? 'creator.accepted' : 'creator.refused', c.name, { why: b.why }, async (t) => t('update creators set state = $2, answer = $3, slug = $4 where user_id = $1', [b.id, b.ok ? 'active' : 'refused', b.why, c.slug ?? (b.ok ? await freeSlug(t, 'creators', c.name) : null)]));
  await tellPerson(b.id, b.ok ? 'You can sell templates now. Open one of your emails and choose Share, then Publish to the marketplace.' : `Your application to sell templates was not accepted: ${b.why}`, { subject: b.ok ? 'You can sell templates now' : 'About your application to sell templates', path: '/creator', label: b.ok ? 'Open your creator page' : 'Read it in the app' });
}
export async function setShare(a: Admin, b: { id: string; percent: number | null; months: number; why: string }) { const [c] = await q<{ name: string }>('select name from creators where user_id = $1', [b.id]); if (!c) throw new HttpError(404, 'Not found.', 'missing'); await change(a, 'creator.share', c.name, { percent: b.percent ?? 'the usual', months: b.months, why: b.why }, (t) => t(`update creators set share = $2, share_until = case when $2::real is null then null else now() + make_interval(months => $3) end where user_id = $1`, [b.id, b.percent === null ? null : b.percent / 100, b.months])); }
/* Pages that everyone can open */
/** One look at a template counts once a day for each address. The numbers live in the memory of a server, so nothing about a visitor is kept. */
const seen = new Map<string, number>(); export async function countView(id: string, from: string) { const k = `${id}:${from}`, day = Math.floor(Date.now() / 864e5); if (!from || seen.get(k) === day) return; if (seen.size > 5000) seen.clear(); seen.set(k, day); await q('update templates set views = views + 1 where id = $1', [id]); }
export async function offerBy(slug: string): Promise<(Offer & { about: string; picture: string; creatorId: string }) | null> { return (await q<Offer & { about: string; picture: string; creatorId: string }>(`select ${OFFER}, c.about, c.picture, t.creator_id as "creatorId" ${FROM} where t.slug = $1 and t.state = 'live' and c.state = 'active'`, [slug]))[0] ?? null; }
export async function creatorBy(slug: string) { const [c] = await q<{ id: string; name: string; about: string; site: string; picture: string; since: string }>(`select user_id as id, name, about, site, picture, created_at as since from creators where slug = $1 and state = 'active'`, [slug]); if (!c) return null; return { ...c, templates: await q<Offer>(`select ${OFFER} ${FROM} where t.creator_id = $1 and t.state = 'live' order by v.live_at desc limit 100`, [c.id]) }; }
/** Addresses for the sitemap. */
export const publicPages = async () => ({ templates: await q<{ slug: string }>(`select t.slug from templates t join creators c on c.user_id = t.creator_id where t.state = 'live' and c.state = 'active' and t.slug is not null order by t.updated_at desc limit 5000`), creators: await q<{ slug: string }>(`select slug from creators c where state = 'active' and slug is not null and exists (select 1 from templates t where t.creator_id = c.user_id and t.state = 'live') limit 2000`) });
/* What staff and a creator write to each other about one submission */
export interface Note { id: string; staff: boolean; body: string; createdAt: string }
export const notesOf = (submission: string) => q<Note>('select id, staff, body, created_at as "createdAt" from submission_notes where submission_id = $1 order by created_at limit 200', [submission]);
export async function addNote(submission: string, by: { id: string; staff: boolean }, body: string) {
  const [s] = await q<{ name: string; creator: string }>(`select t.name, t.creator_id as creator from submissions s join templates t on t.id = s.template_id where s.id = $1 ${by.staff ? '' : 'and t.creator_id = $2'}`, by.staff ? [submission] : [submission, by.id]); if (!s) throw new HttpError(404, 'Not found.', 'missing');
  await q('insert into submission_notes (submission_id, user_id, staff, body) values ($1,$2,$3,$4)', [submission, by.staff ? by.id : null, by.staff, body]); if (by.staff) await tellPerson(s.creator, `A reviewer wrote about “${s.name}”: ${body.slice(0, 220)}`, { subject: `A question about ${s.name}`, path: '/creator', label: 'Answer it', kind: 'selling' });
}
