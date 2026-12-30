import { createHmac, timingSafeEqual } from 'node:crypto';
import type { DnsRecord } from '@/lib/audience';
import { HttpError } from './http';
/** The service behind our own sending. Everything else only knows this interface, so another service is one more object here. The nine platforms that people connect themselves are not touched by it. */
export interface Letter { id: string; from: string; replyTo: string; to: string; subject: string; html: string; text: string; unsubscribe: string }
export interface Happened { id: string; kind: 'delivered' | 'bounced' | 'complained' | 'failed' | 'other'; mail: string; remote: string; note: string }
export interface Mailer {
  /** Registers a domain, or finds the one that is there, and says which records it needs. */
  domain(name: string): Promise<{ id: string; records: DnsRecord[] }>;
  /** Looks at the DNS again and says whether the domain may send. */
  verify(id: string): Promise<{ ok: boolean; records: DnsRecord[]; note: string }>;
  forget(id: string): Promise<void>;
  /** Up to 100 letters in one go. The same key within a day never sends twice. */
  send(l: Letter[], key: string): Promise<string[]>;
  /** Checks the signature of a message from the service. Null when it is not from there. */
  read(body: string, headers: Headers): Happened | null;
}
/** Thrown when nobody knows whether the letters went out. The same letters with the same key are tried again. */
export class Unsure extends Error {}
type J = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const secret = () => process.env.SEND_WEBHOOK_SECRET ?? '', key = () => process.env.SEND_KEY ?? '';
async function re(path: string, o: { method?: string; json?: unknown; headers?: Record<string, string>; soft?: number[] } = {}): Promise<J> {
  let r: Response; try { r = await fetch((process.env.SEND_BASE ?? 'https://api.resend.com') + path, { method: o.method ?? (o.json ? 'POST' : 'GET'), headers: { Authorization: `Bearer ${key()}`, Accept: 'application/json', ...(o.json ? { 'Content-Type': 'application/json' } : {}), ...o.headers }, body: o.json ? JSON.stringify(o.json) : undefined, signal: AbortSignal.timeout(45e3), redirect: 'error' }); } catch { throw new Unsure('The mail service did not answer.'); }
  const j: J = await r.json().catch(() => ({})); if (r.ok || o.soft?.includes(r.status)) return j; if (r.status === 429 || r.status >= 500) throw new Unsure(`The mail service is busy (${r.status}).`); throw new HttpError(502, `The mail service said no (${r.status}). ${String(j?.message ?? '').slice(0, 200)}`.trim(), 'provider');
}
const DONE = ['verified', 'partially_verified'], host = (n: string, d: string) => (!n || n === '@' ? d : n.toLowerCase().endsWith(`.${d}`) || n.toLowerCase() === d ? n : `${n}.${d}`);
const records = (l: J, d: string): DnsRecord[] => (Array.isArray(l) ? l : []).filter((r) => ['SPF', 'DKIM'].includes(r.record)).map((r) => ({ what: r.record, type: r.type, name: host(r.name, d), value: String(r.value).replace(/^"|"$/g, ''), ...(r.priority !== undefined ? { priority: Number(r.priority) } : {}), state: r.status === 'verified' ? 'ok' : 'waiting' }));
const resend: Mailer = {
  async domain(name) {
    let d: J; try { d = await re('/domains', { json: { name } }); } catch (e) { if (e instanceof Unsure) throw new HttpError(503, `${e.message} Try again in a minute.`, 'provider');
      /* It can be there from an earlier try. The list comes in pages. */ let last = '', had: J; for (let i = 0; i < 20 && !had; i++) { const l = await re(`/domains?limit=100${last ? `&after=${last}` : ''}`), rows: J[] = l.data ?? []; had = rows.find((x) => x.name === name); if (!l.has_more || !rows.length) break; last = rows.at(-1).id; } if (!had) throw e; d = await re(`/domains/${had.id}`); }
    return { id: String(d.id), records: records(d.records, name) };
  },
  async verify(id) { await re(`/domains/${id}/verify`, { method: 'POST' }); const d = await re(`/domains/${id}`); return { ok: DONE.includes(d.status), records: records(d.records, d.name), note: String(d.status ?? '') }; },
  async forget(id) { await re(`/domains/${id}`, { method: 'DELETE', soft: [404] }); },
  async send(l, k) { const r = await re('/emails/batch', { json: l.map((m) => ({ from: m.from, to: [m.to], subject: m.subject, html: m.html, text: m.text, ...(m.replyTo ? { reply_to: m.replyTo } : {}), headers: { 'List-Unsubscribe': `<${m.unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }, tags: [{ name: 'mail', value: m.id }] })), headers: { 'Idempotency-Key': k } }), ids = (r.data ?? []).map((x: J) => String(x.id ?? '')); if (ids.length !== l.length) throw new Unsure('The mail service did not say what it took.'); return ids; },
  /* Signed the way Svix does it: id, time and body, with a secret that starts with whsec_. A message older than five minutes is refused. */
  read(body, h) {
    const id = h.get('svix-id') ?? '', at = h.get('svix-timestamp') ?? '', sign = createHmac('sha256', Buffer.from(secret().replace(/^whsec_/, ''), 'base64')).update(`${id}.${at}.${body}`).digest(); if (!secret() || !id || Math.abs(Date.now() / 1000 - Number(at)) > 300) return null;
    if (!(h.get('svix-signature') ?? '').split(' ').some((s) => { const b = Buffer.from(s.replace(/^v1,/, ''), 'base64'); return b.length === sign.length && timingSafeEqual(b, sign); })) return null; const e = JSON.parse(body) as J, d = e.data ?? {}, tags = Array.isArray(d.tags) ? Object.fromEntries(d.tags.map((t: J) => [t.name, t.value])) : (d.tags ?? {});
    const kind: Happened['kind'] = e.type === 'email.delivered' ? 'delivered' : e.type === 'email.complained' ? 'complained' : e.type === 'email.suppressed' || (e.type === 'email.bounced' && d.bounce?.type !== 'Transient') ? 'bounced' : e.type === 'email.failed' ? 'failed' : 'other'; return { id, kind, mail: String(tags.mail ?? ''), remote: String(d.email_id ?? ''), note: String(d.bounce?.message ?? d.suppressed?.message ?? d.failed?.reason ?? '').slice(0, 300) };
  },
};
/** The service that is set up on this server, or null. Without one the rest of the site works as before. */
export const mailer = (): Mailer | null => (key() && (process.env.SEND_PROVIDER ?? 'resend') === 'resend' ? resend : null);
export const needMailer = () => { const m = mailer(); if (!m) throw new HttpError(503, 'Sending with Letterplate is not switched on yet. You can send through a platform of your own under Integrations.', 'not_configured'); return m; };
