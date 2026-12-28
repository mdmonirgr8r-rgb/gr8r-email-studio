import { randomBytes, randomUUID } from 'node:crypto';
import { Resolver } from 'node:dns/promises';
import { after } from 'next/server';
import { judge, LEVELS, RATE, type DnsRecord, type Health, type SendDomain } from '@/lib/audience';
import { EMAIL_LIMITS, type Plan } from '@/lib/plans';
import { TAG } from '@/lib/email/tags';
import { block, countOf, reach } from './audience';
import { sha } from './auth';
import { q, tx } from './db';
import { HttpError } from './http';
import { log, reason } from './log';
import { extra } from './packs';
import { mailer, needMailer, Unsure, type Happened, type Letter } from './mailer';
/* Our own sending. A person approves a campaign once, then every reader gets one row in a queue, and the queue goes out in parts of a hundred. */
type U = { id: string; plan?: Plan };
const DAY = 864e5;
/* Domains */
async function txt(name: string): Promise<string[] | null> {
  if (process.env.SEND_DNS) { const r = (await (await fetch(`${process.env.SEND_DNS}?name=${encodeURIComponent(name)}&type=TXT`)).json()) as { Answer?: { data: string }[] }; return (r.Answer ?? []).map((a) => a.data.replace(/^"|"$/g, '').replace(/" "/g, '')); }
  try { return (await new Resolver({ timeout: 4000, tries: 2 }).resolveTxt(name)).map((x) => x.join('')); } catch (e) { return ['ENOTFOUND', 'ENODATA'].includes((e as { code?: string }).code ?? '') ? [] : null; }
}
interface DomainRow { id: string; user_id: string; name: string; remote_id: string | null; proof: string; records: DnsRecord[]; message: string; checked_at: string | null; verified_at: string | null }
const seen = (d: DomainRow): SendDomain => ({ id: d.id, name: d.name, records: d.records, ok: !!d.verified_at, message: d.message, checkedAt: d.checked_at });
export const domainsOf = async (u: U) => (await q<DomainRow>('select * from send_domains where user_id = $1 order by created_at', [u.id])).map(seen);
/** Two records are ours: the proof that the domain belongs to this workspace, and the rule for mail that pretends to come from it. */
const ours = (name: string, proof: string): DnsRecord[] => [{ what: 'Proof', type: 'TXT', name: `_gr8r.${name}`, value: `gr8r-verify=${proof}`, state: 'waiting' }, { what: 'DMARC', type: 'TXT', name: `_dmarc.${name}`, value: 'v=DMARC1; p=none;', state: 'waiting' }];
export async function addDomain(u: U, name: string): Promise<SendDomain> {
  const m = needMailer(); if ((await q('select 1 from send_domains where user_id = $1', [u.id])).length >= 10) throw new HttpError(409, 'A workspace has up to 10 domains.', 'limit'); const [had] = await q<DomainRow>('select * from send_domains where user_id = $1 and name = $2', [u.id, name]); if (had) return seen(had);
  if ((await q('select 1 from send_domains where name = $1 and verified_at is not null', [name])).length) throw new HttpError(409, 'Another workspace sends from this domain. Remove it there first, or use a subdomain such as news.' + name, 'taken');
  const r = await m.domain(name), proof = randomBytes(12).toString('hex'); return seen((await q<DomainRow>('insert into send_domains (user_id, name, remote_id, proof, records) values ($1,$2,$3,$4,$5::jsonb) returning *', [u.id, name, r.id, proof, JSON.stringify([...ours(name, proof), ...r.records.map((x) => ({ ...x, state: 'waiting' }))])]))[0]);
}
/** Reads the DNS now. The domain passes when it is proven, when the mail service has checked SPF and DKIM, and when there is a DMARC rule. */
export async function checkDomain(u: U, id: string): Promise<SendDomain> {
  const m = needMailer(), [d] = await q<DomainRow>('select * from send_domains where id = $1 and user_id = $2', [id, u.id]); if (!d) throw new HttpError(404, 'That domain is not in this workspace.', 'missing'); const org = d.name.split('.').slice(-2).join('.');
  const [proof, rule0, there] = await Promise.all([txt(`_gr8r.${d.name}`), txt(`_dmarc.${d.name}`), d.remote_id ? m.verify(d.remote_id).catch((e) => { throw e instanceof Unsure ? new HttpError(503, `${e.message} Try again in a minute.`, 'provider') : e; }) : null]), rule = rule0?.length || org === d.name ? rule0 : await txt(`_dmarc.${org}`);
  const state = (l: string[] | null, ok: (t: string) => boolean): DnsRecord['state'] => (l === null ? 'waiting' : l.some(ok) ? 'ok' : l.length ? 'different' : 'missing'), mine = ours(d.name, d.proof); mine[0].state = state(proof, (t) => t.trim() === mine[0].value); mine[1].state = state(rule, (t) => /^v=DMARC1\s*;.*\bp=(none|quarantine|reject)/i.test(t));
  const theirs = (there?.records ?? []).map((r) => ({ ...r, state: r.state === 'ok' || there?.ok ? ('ok' as const) : ('missing' as const) })), ok = !!there?.ok && mine.every((r) => r.state === 'ok'), left = [...mine, ...theirs].filter((r) => r.state !== 'ok').length, message = ok ? '' : `${left} of ${mine.length + theirs.length} records are not there yet. New records can take a few minutes, in rare cases a day.`;
  try { return seen((await q<DomainRow>('update send_domains set records = $2::jsonb, message = $3, checked_at = now(), verified_at = case when $4 then coalesce(verified_at, now()) end where id = $1 returning *', [d.id, JSON.stringify([...mine, ...theirs]), message, ok]))[0]); } catch (e) { if ((e as { code?: string }).code === '23505') throw new HttpError(409, 'Another workspace sends from this domain.', 'taken'); throw e; }
}
export async function dropDomain(u: U, id: string) { const [d] = await q<DomainRow>('delete from send_domains where id = $1 and user_id = $2 returning *', [id, u.id]); if (d?.remote_id && !(await q('select 1 from send_domains where name = $1', [d.name])).length) await mailer()?.forget(d.remote_id).catch((e) => log('warn', 'domain_forget', reason(e))); return !!d; }
export const mayUse = async (u: U, email: string) => { const at = email.toLowerCase().split('@')[1] ?? ''; return (await q<{ name: string }>('select name from send_domains where user_id = $1 and verified_at is not null', [u.id])).some((d) => d.name === at); };
/* Limits */
const monthOf = async (u: U) => { const people = (await q<{ n: number }>('select count(*)::int as n from team_members where team_id = $1', [u.id]))[0]?.n || 1; return EMAIL_LIMITS[u.plan ?? 'pro'].sends * people + (await extra(u.id, 'mail')); };
/** How this workspace is doing. A step up needs a day in which at least half of the limit was used with good results. */
export async function health(u: U, t = q): Promise<Health> {
  const [s] = await t<{ level: number; level_at: string; stopped_at: string | null; reason: string }>(`insert into send_state (user_id) values ($1) on conflict (user_id) do update set level = send_state.level returning level, level_at, stopped_at, reason`, [u.id]);
  const [n] = await t<{ sent: number; bad: number; dead: number; today: number; month: number }>(`select count(*) filter (where m.sent_at > s.judged_from)::int as sent, count(*) filter (where m.complained_at is not null and m.sent_at > s.judged_from)::int as bad, count(*) filter (where m.bounced_at is not null and m.sent_at > s.judged_from)::int as dead, count(*) filter (where coalesce(m.sent_at, m.taken_at) > now() - interval '1 day')::int as today, count(*) filter (where coalesce(m.sent_at, m.taken_at) >= date_trunc('month', now()))::int as month from send_state s left join send_mail m on m.user_id = s.user_id and coalesce(m.sent_at, m.taken_at) > now() - interval '31 days' and m.state in ('sent','taken') where s.user_id = $1`, [u.id]);
  const j = judge(n.sent, n.bad, n.dead); let level = s.level; if (j.state === 'good' && !s.stopped_at && level < LEVELS.length - 1 && Date.now() - +new Date(s.level_at) > DAY) { const [{ used }] = await t<{ used: number }>('select count(*)::int as used from send_mail where user_id = $1 and sent_at > $2 and sent_at < now()', [u.id, s.level_at]); if (used * 2 >= LEVELS[level]) { level++; await t('update send_state set level = $2, level_at = now() where user_id = $1', [u.id, level]); } }
  const why = s.stopped_at ? s.reason : j.complaintRate >= RATE.warn ? 'Too many people mark these emails as spam. Write only to people who asked for them, and make it easy to leave.' : j.bounceRate >= RATE.bounceWarn ? 'Many addresses do not work. Remove old lists before the next campaign.' : '';
  return { sent: n.sent, complaints: n.bad, bounces: n.dead, complaintRate: j.complaintRate, bounceRate: j.bounceRate, state: s.stopped_at ? 'stopped' : j.state, reason: why, limit: LEVELS[Math.min(level, LEVELS.length - 1)], today: n.today, month: n.month, monthLimit: await monthOf(u) };
}
/** Stops everything that is on its way, before Google would. A person from our side looks at it and starts it again. */
async function watch(user: string) {
  const h = await health({ id: user }); if (h.state !== 'stopped') return; const why = h.complaintRate >= RATE.stop ? `${h.complaints} people marked these emails as spam. That is close to the 0.3% where Gmail blocks a sender.` : `${h.bounces} addresses do not work. A sender with this many loses its good name.`;
  await tx(async (t) => { const [s] = await t('update send_state set stopped_at = now(), reason = $2 where user_id = $1 and stopped_at is null returning 1 as x', [user, why]); if (s) await t(`update email_campaigns set status = 'paused', message = $2, updated_at = now() where user_id = $1 and mail is not null and status in ('sending','scheduled')`, [user, `Stopped by itself. ${why} Write to support, and we look at it together.`]); });
}
/** Staff looked at it. The count starts again from now, so the old numbers do not stop it right away. */
export async function resume(user: string) { return tx(async (t) => { const [s] = await t('update send_state set stopped_at = null, reason = \'\', judged_from = now(), level = greatest(level - 1, 0), level_at = now() where user_id = $1 and stopped_at is not null returning 1 as x', [user]); if (s) await t(`update email_campaigns set status = 'sending', message = '', updated_at = now() where user_id = $1 and mail is not null and status = 'paused'`, [user]); return !!s; }); }
/* One letter for one person */
export type Vars = Record<string, string>;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Fills in the marks of our own dialect. Conditions go first, from the inside out. */
export function fill(s: string, v: Vars, safe: (x: string) => string = (x) => x): string {
  for (let i = 0; i < 6; i++) { const n = s.replace(/\{\{\?([a-z][a-z0-9_.]*)(?:=([^{}]*))?\}\}((?:(?!\{\{\?)[\s\S])*?)\{\{\/\?\}\}/g, (_, k: string, is: string | undefined, x: string) => ((is === undefined ? !!v[k] : v[k] === decodeURIComponent(is)) ? x : '')); if (n === s) break; s = n; }
  return s.replace(TAG, (_, k: string, d = '') => (v[k] ? safe(v[k]) : safe(d.trim())));
}
export interface Mailing { subject: string; preheader: string; html: string; text: string; from: string; replyTo: string; address: string; links: string[]; base: string }
/** Takes the links out of the finished HTML, so a click can be counted before the reader goes on. Only addresses from this list are ever opened. */
export function trackable(html: string): { html: string; links: string[] } { const links: string[] = []; return { html: html.replace(/(<a\b[^>]*?\shref=")(https?:\/\/[^"]+)(")/gi, (_, a: string, u: string, z: string) => { const l = u.replace(/&amp;/g, '&'); let n = links.indexOf(l); if (n < 0) n = links.push(l) - 1; return `${a}{{go}}/${n}${z}`; }), links }; }
export const varsOf = (m: Mailing, token: string, email: string, v: Vars): Vars => ({ ...v, email, unsubscribe_url: `${m.base}/u/${token}`, preferences_url: `${m.base}/u/${token}`, view_url: `${m.base}/m/${token}`, sender_address: m.address, go: `${m.base}/c/${token}` });
export const pixel = (m: Mailing, token: string) => `<img src="${m.base}/c/${token}/o" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0">`;
export const htmlOf = (m: Mailing, v: Vars, end = '') => { const h = fill(m.html, v, esc); return /<\/body>/i.test(h) ? h.replace(/<\/body>/i, `${end}</body>`) : h + end; };
const letter = (m: Mailing, r: { id: string; email: string; vars: Vars; token: string }): Letter => { const v = varsOf(m, r.token, r.email, r.vars); return { id: String(r.id), from: m.from, replyTo: m.replyTo, to: r.email, subject: fill(m.subject, v).replace(/[\r\n]+/g, ' '), html: htmlOf(m, v, pixel(m, r.token)), text: fill(m.text, v), unsubscribe: `${m.base}/api/u/${r.token}` }; };
/* The queue */
/** Puts everyone into the queue, inside the same step that takes the campaign out of the hands of the person. */
export async function enqueue(t: typeof q, u: U, campaign: string, audience: string): Promise<number> {
  const p: unknown[] = [], w = await reach(u, audience, p); return (await t(`insert into send_mail (campaign_id, user_id, contact_id, email, vars, token) select $${p.push(campaign)}::uuid, c.user_id, c.id, c.email, c.data || jsonb_build_object('first_name', c.first_name, 'last_name', c.last_name, 'company', c.company), replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') from contacts c where ${w} on conflict (campaign_id, email) do nothing returning id`, p)).length;
}
interface Due { id: string; user_id: string; status: string; mail: Mailing; plan: Plan }
interface Item { id: string; email: string; vars: Vars; token: string; batch: string }
const PART = 100;
/** One part of one campaign. Says whether there is more to do right now. */
async function step(c: Due): Promise<boolean> {
  const m = needMailer(), u = { id: c.user_id, plan: c.plan }, say = (message: string) => q('update email_campaigns set message = $2 where id = $1 and message <> $2', [c.id, message]);
  /* A part that was tried before and has no answer yet goes first, with the same key, so nobody can get it twice. */
  let part = await q<Item>(`update send_mail set taken_at = now() where campaign_id = $1 and state = 'taken' and batch = (select batch from send_mail where campaign_id = $1 and state = 'taken' and taken_at < now() - interval '90 seconds' and batch is not null order by id limit 1) returning id, email, vars, token, batch`, [c.id]);
  if (!part.length) {
    const h = await health(u); if (h.state === 'stopped') { await watch(c.user_id); return false; } const free = Math.min(PART, h.limit - h.today, h.monthLimit - h.month); if (free <= 0) { const [{ n }] = await q<{ n: number }>(`select count(*)::int as n from send_mail where campaign_id = $1 and state = 'waiting'`, [c.id]); if (n) { await say(h.month >= h.monthLimit ? `The emails of this month are used. ${n.toLocaleString('en')} people wait until the first of next month.` : `The limit of ${h.limit.toLocaleString('en')} a day is reached. ${n.toLocaleString('en')} people wait, and it goes on by itself.`); return false; } }
    part = free > 0 ? await tx(async (t) => {
      /* One server at a time counts and takes. Whoever left after the approval is passed over. */ await t('select pg_advisory_xact_lock(hashtext($1))', [`send:${c.user_id}`]); await t(`update send_mail m set state = 'skipped', note = 'Left before it was sent' where m.campaign_id = $1 and m.state = 'waiting' and not exists (select 1 from contacts x where x.id = m.contact_id and x.status = 'active')`, [c.id]);
      return t<Item>(`update send_mail set state = 'taken', batch = $3, taken_at = now() where id in (select id from send_mail where campaign_id = $1 and state = 'waiting' order by id limit $2 for update skip locked) returning id, email, vars, token, batch`, [c.id, free, randomUUID()]); }) : [];
  }
  if (!part.length) { const [{ n }] = await q<{ n: number }>(`select count(*)::int as n from send_mail where campaign_id = $1 and state in ('waiting','taken')`, [c.id]); if (!n) { const [{ sent }] = await q<{ sent: number }>(`select count(*)::int as sent from send_mail where campaign_id = $1 and state = 'sent'`, [c.id]); await q(`update email_campaigns set status = 'sent', message = $2, updated_at = now() where id = $1 and status = 'sending'`, [c.id, `Sent to ${sent.toLocaleString('en')} ${sent === 1 ? 'person' : 'people'}.`]); } return false; }
  part.sort((a, b) => Number(a.id) - Number(b.id)); const ids = part.map((x) => x.id);
  try { const got = await m.send(part.map((x) => letter(c.mail, x)), part[0].batch); await q(`update send_mail m set state = 'sent', sent_at = now(), remote_id = x.r from unnest($1::bigint[], $2::text[]) as x(id, r) where m.id = x.id`, [ids, got]); await say('On its way.'); return true; }
  catch (e) { if (e instanceof Unsure) { log('warn', 'send_unsure', { campaign: c.id, ...reason(e) }); /* The key is good for a day. After that a second try could reach people twice, so it is given up. */ await q(`update send_mail set state = 'failed', note = 'The mail service never answered' where campaign_id = $1 and state = 'taken' and batch = $2 and id in (select id from send_mail where batch = $2) and exists (select 1 from email_campaigns k where k.id = $1 and k.approved_at < now() - interval '20 hours')`, [c.id, part[0].batch]); return false; }
    await q(`update send_mail set state = 'failed', note = $2 where id = any($1::bigint[])`, [ids, (e as Error).message.slice(0, 300)]); await q(`update email_campaigns set status = 'paused', message = $2, updated_at = now() where id = $1`, [c.id, `Stopped after a refusal. ${(e as Error).message}`]); log('error', 'send_refused', { campaign: c.id, ...reason(e) }); return false; }
}
let running = false;
/** Works on the queue until it is empty or the time is over. More than one server can do this at once. */
export async function work(ms = 200_000): Promise<{ parts: number; more: boolean }> {
  if (!mailer() || running) return { parts: 0, more: false }; running = true; const end = Date.now() + ms; let parts = 0;
  try {
    for (const done = new Set<string>(); Date.now() < end; ) {
      await q(`update email_campaigns set status = 'sending', message = 'On its way.', updated_at = now() where mail is not null and status = 'scheduled' and (settings->>'at')::timestamptz <= now()`); const l = (await q<Due>(`select c.id, c.user_id, c.status, c.mail, coalesce(o.plan, u.plan) as plan from email_campaigns c join users u on u.id = c.user_id left join teams g on g.id = c.user_id left join users o on o.id = g.owner_id where c.mail is not null and c.status = 'sending' and u.suspended_at is null order by c.approved_at limit 50`)).filter((c) => !done.has(c.id)); if (!l.length) return { parts, more: false };
      for (const c of l) { if (Date.now() >= end) return { parts, more: true }; try { if (await step(c)) parts++; else done.add(c.id); } catch (e) { done.add(c.id); log('error', 'send_step', { campaign: c.id, ...reason(e) }); } }
    } return { parts, more: true };
  } finally { running = false; }
}
/** Starts the work after the answer is sent. When the time of this server is over, the next one goes on. */
export function kick(origin: string) {
  after(async () => { try { const r = await work(); if (r.more && process.env.CRON_SECRET) await fetch(`${origin}/api/cron/send?more`, { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` }, signal: AbortSignal.timeout(3000) }).catch(() => { /* It runs there. Nobody waits for it here. */ }); } catch (e) { log('error', 'send_kick', reason(e)); } });
}
let poked = 0;
/** Visits also move the queue on, so it does not depend on the scheduler alone. At most once a minute on each server. */
export function poke(origin: string) { if (!mailer() || Date.now() - poked < 60e3) return; poked = Date.now(); after(async () => { try { if (await due()) kick(origin); } catch (e) { log('warn', 'send_poke', reason(e)); } }); }
export const due = async () => !!mailer() && (await q(`select 1 from email_campaigns where mail is not null and (status = 'sending' or (status = 'scheduled' and (settings->>'at')::timestamptz <= now())) limit 1`)).length > 0;
/** Takes a scheduled campaign back, or stops one that is going out. What was sent stays sent. */
export async function halt(u: U, id: string) {
  return tx(async (t) => { const [c] = await t<{ status: string }>(`select status from email_campaigns where id = $1 and user_id = $2 and mail is not null for update`, [id, u.id]); if (!c || !['scheduled', 'sending', 'paused'].includes(c.status)) throw new HttpError(409, 'This campaign is not on its way.', 'done'); const [{ n }] = await t<{ n: number }>(`select count(*)::int as n from send_mail where campaign_id = $1 and state in ('sent','taken')`, [id]);
    if (!n) { await t('delete from send_mail where campaign_id = $1', [id]); await t(`update email_campaigns set status = 'draft', mail = null, message = 'Taken back. Nobody got it.', approved_at = null, updated_at = now() where id = $1`, [id]); return; } await t(`update send_mail set state = 'skipped', note = 'Stopped by you' where campaign_id = $1 and state = 'waiting'`, [id]); await t(`update email_campaigns set status = 'sent', message = $2, updated_at = now() where id = $1`, [id, `Stopped by you after ${n.toLocaleString('en')} emails.`]); });
}
/* What comes back */
const byToken = async (token: string) => (/^[\da-f]{64}$/.test(token) ? (await q<{ id: string; user_id: string; contact_id: string | null; campaign_id: string; email: string; vars: Vars; mail: Mailing | null; left_at: string | null; name: string }>(`select m.id, m.user_id, m.contact_id, m.campaign_id, m.email, m.vars, m.left_at, c.mail, c.name from send_mail m join email_campaigns c on c.id = m.campaign_id where m.token = $1`, [token]))[0] : undefined);
export { byToken };
export async function happened(e: Happened) {
  if (!(await q('insert into send_events (id) values ($1) on conflict do nothing returning id', [e.id])).length || e.kind === 'other') return; const [m] = await q<{ id: string; user_id: string; contact_id: string | null; email: string }>(`select id, user_id, contact_id, email from send_mail where ${/^\d{1,18}$/.test(e.mail) ? 'id = $1::bigint' : 'remote_id = $1'}`, [/^\d{1,18}$/.test(e.mail) ? e.mail : e.remote]); if (!m) return;
  if (e.kind === 'delivered') { await q('update send_mail set delivered_at = coalesce(delivered_at, now()) where id = $1', [m.id]); return; } if (e.kind === 'failed') { await q(`update send_mail set state = 'failed', note = $2 where id = $1`, [m.id, e.note]); return; }
  const col = e.kind === 'bounced' ? 'bounced_at' : 'complained_at'; await tx(async (t) => { await t(`update send_mail set ${col} = coalesce(${col}, now()), note = $2 where id = $1`, [m.id, e.note]); await t(`update contacts set status = $3, updated_at = now() where user_id = $1 and email = $2`, [m.user_id, m.email, e.kind]); await t('delete from contact_blocks where user_id = $1 and hash = $2', [m.user_id, sha(m.email)]); await block(m.user_id, m.email, e.kind as 'bounced', t); }); await watch(m.user_id);
}
/** Leaving works at once and needs no account. It counts for everything this workspace sends. */
export async function leave(token: string, back = false): Promise<boolean> {
  const m = await byToken(token); if (!m) return false; await tx(async (t) => { if (back) { await t(`delete from contact_blocks where user_id = $1 and hash = $2 and reason in ('left','hand')`, [m.user_id, sha(m.email)]); await t(`update contacts set status = 'active', updated_at = now() where user_id = $1 and email = $2 and status = 'left'`, [m.user_id, m.email]); await t('update send_mail set left_at = null where id = $1', [m.id]); return; } await block(m.user_id, m.email, 'left', t); await t(`update contacts set status = 'left', updated_at = now() where user_id = $1 and email = $2 and status in ('active','waiting')`, [m.user_id, m.email]); await t('update send_mail set left_at = coalesce(left_at, now()) where id = $1', [m.id]); }); return true;
}
const APPS: [string, RegExp][] = [['Gmail', /GoogleImageProxy|ggpht/i], ['Yahoo', /YahooMailProxy/i], ['Outlook', /Outlook|Microsoft Office|ms-office/i], ['Apple Mail', /^Mozilla\/5\.0$|AppleWebKit(?!.*(Chrome|Safari))/i], ['Thunderbird', /Thunderbird/i]];
export async function opened(token: string, agent: string) { if (/^[\da-f]{64}$/.test(token)) await q(`update send_mail set opened_at = coalesce(opened_at, now()), opens = opens + 1, app = case when app = '' then $2 else app end where token = $1`, [token, APPS.find(([, re]) => re.test(agent))?.[0] ?? 'Other']); }
/** Where a link goes. A click also counts as an open, because somebody who clicks has seen the email. */
export async function clicked(token: string, n: number): Promise<string | null> { const m = await byToken(token), to = m?.mail?.links[n]; if (!m || !to) return null; await Promise.all([q('update send_mail set clicked_at = coalesce(clicked_at, now()), clicks = clicks + 1, opened_at = coalesce(opened_at, now()) where id = $1', [m.id]), q('insert into send_clicks (campaign_id, n, clicks) values ($1,$2,1) on conflict (campaign_id, n) do update set clicks = send_clicks.clicks + 1', [m.campaign_id, n])]); return fill(to, varsOf(m.mail!, token, m.email, m.vars), encodeURIComponent); }
/* Numbers */
export type Stats = Record<'total' | 'sent' | 'delivered' | 'opens' | 'clicks' | 'unsubscribes' | 'bounces' | 'complaints' | 'waiting' | 'failed', number>;
export async function statsOf(ids: string[]): Promise<Map<string, Stats>> {
  if (!ids.length) return new Map(); const l = await q<Stats & { id: string }>(`select campaign_id as id, count(*)::int as total, count(*) filter (where state = 'sent')::int as sent, count(delivered_at)::int as delivered, count(opened_at)::int as opens, count(clicked_at)::int as clicks, count(left_at)::int as unsubscribes, count(bounced_at)::int as bounces, count(complained_at)::int as complaints, count(*) filter (where state in ('waiting','taken'))::int as waiting, count(*) filter (where state = 'failed')::int as failed from send_mail where campaign_id = any($1::uuid[]) group by 1`, [ids]); return new Map(l.map(({ id, ...s }) => [id, s]));
}
export async function report(u: U, id: string) {
  const [c] = await q<{ id: string; name: string; status: string; mail: Mailing | null; approved_at: string | null; settings: Record<string, string>; design_id: string | null }>('select id, name, status, mail, approved_at, settings, design_id from email_campaigns where id = $1 and user_id = $2', [id, u.id]); if (!c?.mail) throw new HttpError(404, 'There is no report for this campaign.', 'missing');
  const [stats, [first], hours, apps, links, gone] = await Promise.all([statsOf([id]), q<{ at: string | null }>('select min(sent_at) as at from send_mail where campaign_id = $1', [id]), q<{ h: number; n: number }>(`select floor(extract(epoch from (m.opened_at - f.at)) / 3600)::int as h, count(*)::int as n from send_mail m, (select min(sent_at) as at from send_mail where campaign_id = $1) f where m.campaign_id = $1 and m.opened_at >= f.at and m.opened_at < f.at + interval '24 hours' group by 1`, [id]), q<{ name: string; n: number }>(`select app as name, count(*)::int as n from send_mail where campaign_id = $1 and app <> '' group by 1 order by 2 desc`, [id]), q<{ n: number; clicks: number }>('select n, clicks from send_clicks where campaign_id = $1 order by clicks desc limit 20', [id]), q<{ email: string; why: string }>(`select email, case when complained_at is not null then 'Marked it as spam' when bounced_at is not null then coalesce(nullif(note, ''), 'The address does not work') when state = 'failed' then coalesce(nullif(note, ''), 'Not sent') else 'Unsubscribed' end as why from send_mail where campaign_id = $1 and (complained_at is not null or bounced_at is not null or left_at is not null or state = 'failed') order by id limit 200`, [id])]);
  const h = new Map(hours.map((x) => [x.h, x.n])); return { id: c.id, name: c.name, status: c.status, design: c.design_id, subject: c.mail.subject, audience: c.settings.audienceName ?? '', sentAt: first?.at ?? c.approved_at, stats: stats.get(id)!, hours: Array.from({ length: 24 }, (_, i) => h.get(i) ?? 0), apps, links: links.map((l) => ({ label: c.mail!.links[l.n] ?? '', clicks: l.clicks })), gone };
}
/** The hour of the day and the day of the week in which people clicked most, from the workspace's own numbers. Null until there are enough of them. */
export async function bestTime(u: U): Promise<{ day: number; hour: number; clicks: number } | null> { const l = await q<{ d: number; h: number; n: number }>(`select extract(dow from clicked_at)::int as d, extract(hour from clicked_at)::int as h, count(*)::int as n from send_mail where user_id = $1 and clicked_at > now() - interval '180 days' group by 1, 2 order by 3 desc`, [u.id]), all = l.reduce((n, x) => n + x.n, 0); return all >= 50 ? { day: l[0].d, hour: l[0].h, clicks: all } : null; }
/** For the admin area: who sends, how it goes, and who was stopped. */
export const senders = () => q<{ id: string; email: string; level: number; stopped: string | null; reason: string; sent: number; bounces: number; complaints: number }>(`select s.user_id as id, u.email, s.level, s.stopped_at as stopped, s.reason, count(m.sent_at)::int as sent, count(m.bounced_at)::int as bounces, count(m.complained_at)::int as complaints from send_state s join users u on u.id = s.user_id left join send_mail m on m.user_id = s.user_id and m.sent_at > now() - interval '30 days' group by 1, 2, 3, 4, 5 order by (s.stopped_at is not null) desc, 8 desc, 6 desc limit 200`);
export { countOf };
