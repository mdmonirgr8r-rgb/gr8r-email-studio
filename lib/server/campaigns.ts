import { needApproval } from './teams';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { senderInfo, type SendId } from '@/lib/email/connect';
import { htmlFor } from '@/lib/email/export';
import { allBlocks } from '@/lib/email/ops';
import type { EmailDoc } from '@/lib/email/schema';
import { checkEmail } from '@/lib/email/check';
import type { Issue } from '@/lib/email/validate';
import { sha } from './auth';
import { own, using } from './connections';
import { credsOf } from './connect-check';
import { q } from './db';
import { ownDesign } from './email';
import { checkLinks } from './links';
import { HttpError } from './http';
import { ADAPTERS, type Mail } from './send';
import { refuseSample } from './sample';
export const settings = z.object({ audience: z.string().max(200), audienceName: z.string().max(200), fromName: z.string().trim().max(120), fromEmail: z.string().trim().max(200), fromId: z.string().max(60), replyTo: z.string().trim().max(200), subject: z.string().trim().max(300), preheader: z.string().trim().max(300), extra: z.string().max(60), at: z.string().max(40), approval: z.never() }).omit({ approval: true }).partial();
export interface Row { id: string; user_id: string; design_id: string | null; connection_id: string | null; name: string; status: 'draft' | 'sending' | 'scheduled' | 'sent' | 'failed'; settings: Record<string, string> & { approval?: { hash: string; content: string; exp: number } | undefined }; remote_id: string | null; message: string; stats: Record<string, number> | null; approved_at: string | null; updated_at: string; provider?: string }
export const view = (r: Row) => { const { approval: _, ...s } = r.settings as Record<string, unknown>; return { id: r.id, designId: r.design_id, connectionId: r.connection_id, name: r.name, status: r.status, settings: s, remoteId: r.remote_id, message: r.message, stats: r.stats, updatedAt: r.updated_at, provider: r.provider }; };
export async function ownCampaign(u: { id: string }, id: string): Promise<Row> { const [r] = /^[\da-f-]{36}$/i.test(id) ? await q<Row>('select m.*, c.provider from email_campaigns m left join connections c on c.id = m.connection_id where m.id = $1 and m.user_id = $2', [id, u.id]) : []; if (!r) throw new HttpError(404, 'That campaign does not exist.', 'missing'); return r; }
const mail = (v?: string) => !!v && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v);
/** Builds the exact email that would go out, and everything that stands in its way. */
export async function build(u: { id: string }, r: Row, origin: string) {
  const s = r.settings, issues: Issue[] = []; const stop = (text: string, fix?: string) => issues.push({ level: 'error', text, fix }); if (!r.connection_id) throw new HttpError(400, 'Choose a platform first.', 'invalid'); if (!r.design_id) throw new HttpError(400, 'Choose a design first.', 'invalid');
  const c = await own(u, r.connection_id, 'send'), info = senderInfo(c.provider)!, d = await ownDesign(u, r.design_id), local = /^https?:\/\/(localhost|127\.|\[::1\])/.test(origin);
  const doc: EmailDoc = { ...d.doc, subject: s.subject || d.doc.subject, preheader: s.preheader || d.doc.preheader, sender: { name: s.fromName || d.doc.sender.name, email: s.fromEmail || d.doc.sender.email, replyTo: s.replyTo || d.doc.sender.replyTo } };
  const native = info.preheader ? { ...doc, preheader: '' } : doc, out = await htmlFor(native, origin, c.provider as SendId), full = await htmlFor(doc, origin, c.provider as SendId);
  if (!s.audience) stop('No audience is chosen.', 'Pick a list or segment.'); if (!mail(doc.sender.email)) stop('The sender address is missing or not valid.'); if (doc.sender.replyTo && !mail(doc.sender.replyTo)) stop('The reply address is not valid.'); if (c.status === 'error') stop(`${c.name} had a problem: ${c.message}`, 'Test it under Connections.');
  /* A platform that lists its verified senders has the last word on the address. */
  if (mail(doc.sender.email) && c.status !== 'error') { const l = await using(c, 'Read senders', () => ADAPTERS[c.provider as SendId].senders(credsOf(c))).catch(() => null), at = doc.sender.email.toLowerCase(); if (l && !l.some((x) => at === x.email.toLowerCase() || (x.email.startsWith('@') && (at.endsWith(x.email.toLowerCase()) || at.split('@')[1]?.endsWith(`.${x.email.slice(1).toLowerCase()}`))))) stop(`${doc.sender.email} is not verified in ${info.name}.`, `Verify the address or its domain there first.`); }
  if (local && allBlocks(doc).some((b) => (b.type === 'image' && b.src.startsWith('/')) || b.type === 'countdown')) stop('Images point to this computer, so readers would not see them.', 'Send from the published site.');
  for (const i of (await checkEmail(doc, { bytes: full.bytes, platform: c.provider as SendId, origin })).issues) if (!/^Sender name or address/.test(i.text)) issues.push(i); if (full.missing.includes('unsubscribe_url')) stop(`${info.name} cannot fill the unsubscribe link.`, 'Set a sender address, so the link can open an email to you.'); if (full.missing.length) issues.push({ level: 'warn', text: `${info.name} has no tag for ${full.missing.join(', ')}.`, fix: 'Readers see the fallback text instead.' });
  const m: Mail = { name: r.name, subject: full.subject, preheader: full.preheader, html: out.html, text: full.text, from: { name: doc.sender.name, email: doc.sender.email, id: s.fromId || undefined }, replyTo: doc.sender.replyTo, audience: s.audience ?? '', extra: s.extra };
  return { c, info, doc, mail: m, issues, bytes: full.bytes, content: sha(JSON.stringify([m, c.id, s.at ?? ''])) };
}
const hrefs = (html: string) => [...new Set([...html.matchAll(/href="(https?:\/\/[^"{}*|%<>\s]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&')))].filter((u) => !/fonts\.googleapis/.test(u)).slice(0, 40);
/** Review hands out a one-time approval that is tied to this exact email, audience, sender and time. Any change makes it void. */
export async function review(u: { id: string }, r: Row, origin: string) { const b = await build(u, r, origin); for (const l of await checkLinks(hrefs(b.mail.html))) if (!l.ok) b.issues.push({ level: 'warn', text: `A link may be broken: ${l.url.slice(0, 80)}`, fix: l.note }); const errors = b.issues.filter((i) => i.level === 'error').length; let token = ''; if (!errors) { token = randomBytes(24).toString('base64url'); await q(`update email_campaigns set settings = settings || $2::jsonb where id = $1`, [r.id, JSON.stringify({ approval: { hash: sha(token), content: b.content, exp: Date.now() + 15 * 60e3 } })]); } return { issues: b.issues, token, summary: { platform: b.c.name, audience: r.settings.audienceName || r.settings.audience || '', from: b.mail.from, replyTo: b.mail.replyTo || b.mail.from.email, subject: b.doc.subject, preheader: b.doc.preheader, bytes: b.bytes, at: r.settings.at ?? '', canSend: b.info.send, canSchedule: b.info.schedule, limits: b.info.limits ?? '' } }; }
/** The only code path that sends to an audience. It needs the approval from the review screen, and it runs once. */
export async function deliver(u: { id: string }, r: Row, origin: string, token: string, mode: 'send' | 'schedule' | 'draft') {
  if (r.design_id) await needApproval(u.id, r.design_id);
  await refuseSample(u.id);
  const b = await build(u, r, origin), a = r.settings.approval; if (b.issues.some((i) => i.level === 'error')) throw new HttpError(409, 'Something still has to be fixed before this can go out.', 'invalid'); if (!a || a.hash !== sha(token) || a.exp < Date.now()) throw new HttpError(409, 'The approval has expired. Review the campaign again.', 'approval'); if (a.content !== b.content) throw new HttpError(409, 'The campaign changed after you reviewed it. Review it again.', 'approval');
  if (mode === 'send' && !b.info.send) throw new HttpError(400, b.info.limits ?? 'This platform does not send through its API.', 'invalid'); const at = mode === 'schedule' ? new Date(r.settings.at ?? '') : null; if (at && (Number.isNaN(at.getTime()) || at.getTime() < Date.now() + 5 * 60e3)) throw new HttpError(400, 'Choose a time at least five minutes from now.', 'invalid');
  const [lock] = await q(`update email_campaigns set status = 'sending', settings = settings - 'approval', approved_at = now(), doc = $2::jsonb, message = '', updated_at = now() where id = $1 and status in ('draft','failed') and settings->'approval'->>'hash' = $3 returning id`, [r.id, JSON.stringify(b.doc), sha(token)]); if (!lock) throw new HttpError(409, 'This campaign is already on its way.', 'done');
  const ad = ADAPTERS[b.c.provider as SendId], creds = credsOf(b.c); let id = '', placed = false;
  try {
    const r2 = await using(b.c, mode === 'draft' ? `Create draft “${r.name}”` : mode === 'schedule' ? `Schedule “${r.name}”` : `Send “${r.name}”`, async () => { const d = await ad.draft(creds, b.mail); id = d.id; await q('update email_campaigns set remote_id = $2 where id = $1', [r.id, id]); if (mode === 'draft') return { note: d.note, at: undefined }; placed = true; const x = at ? await ad.schedule!(creds, id, at, b.mail) : await ad.send!(creds, id, b.mail); return { note: [d.note, x.note].filter(Boolean).join(' '), at: (x as { at?: Date }).at }; });
    const status = mode === 'draft' ? 'draft' : mode === 'schedule' ? 'scheduled' : 'sending', message = r2.note || (mode === 'draft' ? `The draft is in ${b.info.name}.` : mode === 'schedule' ? `${b.info.name} will send it on ${(r2.at ?? at!).toISOString().slice(0, 16).replace('T', ' at ')} UTC.` : `${b.info.name} accepted the campaign and is sending it.`); await q('update email_campaigns set status = $2, message = $3, updated_at = now() where id = $1', [r.id, status, message]); return ownCampaign(u, r.id);
  } catch (e) { const m = (e as Error).message; await q(`update email_campaigns set status = 'failed', message = $2, updated_at = now() where id = $1`, [r.id, placed ? `${m} A draft exists in ${b.info.name}. Check there before you try again, so nobody gets it twice.` : m]); throw e; }
}
export async function refresh(u: { id: string }, r: Row) { if (!r.remote_id || !r.connection_id) return r; const c = await own(u, r.connection_id, 'send'), s = await using(c, 'Read status', () => ADAPTERS[c.provider as SendId].status(credsOf(c), r.remote_id!, { name: r.name })); if (c.provider === 'mailgun' && r.status === 'scheduled' && Date.parse(r.settings.at ?? '') > Date.now()) s.status = 'scheduled'; if (r.status === 'sending' && s.status === 'draft') s.status = 'sending'; await q('update email_campaigns set status = $2, stats = coalesce($3::jsonb, stats), updated_at = now() where id = $1', [r.id, s.status, s.stats ? JSON.stringify(s.stats) : null]); return ownCampaign(u, r.id); }
