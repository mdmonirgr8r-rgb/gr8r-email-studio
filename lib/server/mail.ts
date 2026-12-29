import { createHash, randomInt } from 'node:crypto';
import type { EmailDoc } from '@/lib/email/schema';
import { q, tx } from './db';
import { HttpError } from './http';
import { PUBLIC_URL } from './origin';
import { ADAPTERS } from './send';
import { refuseSample } from './sample';
import { isOwner } from './testing';
/** The sender of Gr8r itself. It does two things: it proves that an account address belongs to the person, and it sends that person a test of their own email. Campaigns never go through it. */
const provider = (): 'resend' | 'brevo' => (process.env.MAIL_PROVIDER === 'brevo' ? 'brevo' : 'resend'), key = () => process.env.MAIL_KEY || (provider() === 'resend' ? process.env.MAIL_RESEND_KEY : '') || '', from = () => { const v = (process.env.MAIL_FROM ?? '').trim(), m = /^(.*?)\s*<([^<>\s]+@[^<>\s]+)>$/.exec(v); return m ? { name: m[1].replace(/^"|"$/g, '') || 'Gr8r Email Studio', email: m[2] } : /^\S+@\S+\.\S+$/.test(v) ? { name: 'Gr8r Email Studio', email: v } : null; };
export const canVerify = () => !!key() && !!from();
const NOT_SET = 'Test sending is not ready yet. Connect your own platform.';
/** What the owner of the site has to do. Nobody else sees it. */
const detail = (u: { email: string }) => (canVerify() || !isOwner(u) ? '' : `Only you see this. Missing on this server: ${[!key() && 'MAIL_KEY', !from() && 'MAIL_FROM'].filter(Boolean).join(' and ')}.`);
const post = async (to: string, m: { subject: string; html: string; text: string; replyTo?: string; fromName?: string }) => { const f = from()!, r = await ADAPTERS[provider()].test!({ key: key() }, { name: 'Gr8r', subject: m.subject, preheader: '', html: m.html, text: m.text, from: { name: m.fromName ?? f.name, email: f.email }, replyTo: m.replyTo ?? '', audience: '' }, [to]); const id = typeof r === 'string' ? '' : r.ids[0]; if (!id) throw new HttpError(502, 'The mail service answered without a message id, so nobody can tell whether it was sent.', 'provider'); return id; };
/** A short message with one link, for invitations and mentions. */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), P = 'font:16px/1.5 Helvetica,Arial,sans-serif', OFF = 'Choose which emails you get';
export const postNote = (to: string, subject: string, text: string, link: string, label: string, /** The person can turn this kind of email off, and the email says where. */ off = false) => post(to, { subject: subject.replace(/[\r\n]+/g, ' '), text: `${text}\n\n${label}: ${link}${off ? `\n\n${OFF}: ${PUBLIC_URL}/notifications` : ''}`, html: `${text.split('\n\n').map((p) => `<p style="${P}">${esc(p)}</p>`).join('')}<p style="${P}"><a href="${esc(link)}">${esc(label)}</a></p>${off ? `<p style="font:13px/1.5 Helvetica,Arial,sans-serif;color:#666"><a style="color:#666" href="${esc(PUBLIC_URL)}/notifications">${OFF}</a></p>` : ''}` });
/** The code and the link for signing in. */
export async function postSignIn(to: string, m: { code: string; what: string; minutes: number; link: string; /** What the link does. */ label?: string }) {
  const lead = `Enter this code to ${m.what}:`, rest = `It works once, for ${m.minutes} minutes.`, not = 'If you did not ask for this, you can ignore this email. Nobody gets in without the code.', label = m.label ?? 'Or sign in with this link';
  const html = `<div style="max-width:480px;margin:0 auto;padding:32px 24px"><p style="${P}">${lead}</p><p style="font:700 36px/1.2 Menlo,Consolas,monospace;letter-spacing:6px;margin:24px 0">${m.code}</p><p style="${P}">${rest}</p>${m.link ? `<p style="${P}"><a href="${esc(m.link)}" style="color:#d92d06">${label}</a></p>` : ''}<p style="${P};color:#696a70">${not}</p></div>`;
  try { await post(to, { subject: `${m.code} is your Gr8r Email Studio code`, text: `${lead}\n\n${m.code}\n\n${rest}${m.link ? `\n\n${label}: ${m.link}` : ''}\n\n${not}`, html }); } catch (e) { console.error('[gr8r-mail]', (e as Error).message); throw new HttpError(502, 'The code could not be sent. Try again in a minute.', 'provider'); }
}
const sha = (id: string, c: string) => createHash('sha256').update(`${id}:${c}`).digest('hex');
export const isVerified = async (id: string) => !!(await q<{ v: string | null }>('select verified_at as v from users where id = $1', [id]))[0]?.v;
export async function sendCode(u: { id: string; email: string }) {
  await refuseSample(u.id);
  if (!canVerify()) throw new HttpError(503, NOT_SET, 'not_configured'); const code = String(randomInt(1e5, 1e6)), text = `Enter ${code} in Gr8r Email Studio to confirm this address. It works for 15 minutes.\n\nIf you did not ask for it, ignore this email.`;
  try { await post(u.email, { subject: `${code} is your Gr8r Email Studio code`, text, html: `<p style="font:16px/1.5 Helvetica,Arial,sans-serif">${text.replace(/\n\n/g, '</p><p style="font:16px/1.5 Helvetica,Arial,sans-serif">')}</p>` }); } catch (e) { console.error('[gr8r-mail]', (e as Error).message); throw new HttpError(502, 'The code could not be sent. Try again in a minute.', 'provider'); }
  await q(`insert into email_codes (user_id, hash, tries, expires_at) values ($1,$2,0, now() + interval '15 minutes') on conflict (user_id) do update set hash = excluded.hash, tries = 0, expires_at = excluded.expires_at`, [u.id, sha(u.id, code)]);
}
export async function checkCode(id: string, code: string) {
  const [c] = await q<{ hash: string; tries: number }>('update email_codes set tries = tries + 1 where user_id = $1 and expires_at > now() returning hash, tries', [id]); if (!c || c.tries > 6) throw new HttpError(400, 'That code is no longer valid. Ask for a new one.', 'expired'); if (c.hash !== sha(id, code)) throw new HttpError(400, 'That code is not right.', 'invalid');
  await q('update users set verified_at = now() where id = $1', [id]); await q('delete from email_codes where user_id = $1', [id]);
}
/* Tests to oneself */
export const DAILY = 20;
export interface TestRow { id: string; address: string; subject: string; status: 'queued' | 'delivered' | 'bounced' | 'failed'; reason: string; createdAt: string }
const COLS = 'id, address, subject, status, reason, created_at as "createdAt"', USED = `select count(*)::int as n from email_tests where user_id = $1 and status <> 'failed' and created_at > now() - interval '1 day'`;
export async function testState(u: { id: string; email: string; plan: 'free' | 'pro' }) { const [[{ n }], verified, last] = await Promise.all([q<{ n: number }>(USED, [u.id]), isVerified(u.id), q<TestRow>(`select ${COLS} from email_tests where user_id = $1 order by created_at desc limit 5`, [u.id])]); return { configured: canVerify(), why: canVerify() ? '' : NOT_SET, detail: detail(u), address: u.email, verified, max: DAILY, left: Math.max(0, DAILY - n), last }; }
/** One email to the person who asks, and to nobody else. The place in the daily limit is taken before anything is sent. */
export async function sendSelf(u: { id: string; email: string; plan: 'free' | 'pro' }, m: { doc: EmailDoc; subject: string; html: string; text: string; design?: string }): Promise<TestRow> {
  await refuseSample(u.id);
  if (!canVerify()) throw new HttpError(503, NOT_SET, 'not_configured'); if (!(await isVerified(u.id))) throw new HttpError(403, 'Confirm your own address first.', 'verify'); const subject = `[Test] ${m.subject}`.slice(0, 300);
  const row = await tx(async (t) => { await t('select id from users where id = $1 for update', [u.id]); const [{ n }] = await t<{ n: number }>(USED, [u.id]); if (n >= DAILY) throw new HttpError(429, `You have used your ${DAILY} tests for today. The next one is free again within 24 hours.`, 'limit'); const own = m.design ? (await t('select 1 from email_designs where id = $1 and user_id = $2', [m.design, u.id])).length : 0; const [r] = await t<TestRow>(`insert into email_tests (user_id, design_id, address, subject, provider) values ($1,$2,$3,$4,$5) returning ${COLS}`, [u.id, own ? m.design : null, u.email, subject, provider()]); return r; });
  try { const id = await post(u.email, { subject, html: m.html, text: m.text, replyTo: u.email, fromName: m.doc.sender.name ? `${m.doc.sender.name}, test` : undefined }); await q('update email_tests set message_id = $2 where id = $1', [row.id, id]); return row; }
  catch (e) { const why = (e as Error).message.slice(0, 400); await q(`update email_tests set status = 'failed', reason = $2 where id = $1`, [row.id, why]); throw e; }
}
/** Asks the mail service what happened, and keeps its answer. Without one the test stays queued. */
export async function testStatus(u: { id: string }, id: string): Promise<TestRow> {
  const [r] = await q<TestRow & { message_id: string | null; provider: 'resend' | 'brevo' }>(`select ${COLS}, message_id, provider from email_tests where id = $1 and user_id = $2`, [id, u.id]); if (!r) throw new HttpError(404, 'That test does not exist.', 'missing'); const { message_id, provider: p, ...out } = r; if (r.status !== 'queued' || !message_id) return out;
  const d = await ADAPTERS[p].delivery!({ key: key() }, message_id), status = d.state === 'delivered' ? 'delivered' : d.state === 'failed' ? 'bounced' : 'queued'; await q('update email_tests set status = $2, reason = $3, checked_at = now() where id = $1', [id, status, d.note ?? '']); return { ...out, status, reason: d.note ?? '' };
}
