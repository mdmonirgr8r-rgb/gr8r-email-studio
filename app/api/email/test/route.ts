import { z } from 'zod';
import { appUrl, body, HttpError, json, limit, route } from '@/lib/server/http';
import { refuseSample } from '@/lib/server/sample';
import { needPro, requireUser } from '@/lib/server/auth';
import { own, using } from '@/lib/server/connections';
import { canVerify, isVerified } from '@/lib/server/mail';
import { credsOf } from '@/lib/server/connect-check';
import { ADAPTERS } from '@/lib/server/send';
import { docSchema } from '@/lib/server/email';
import { allow, htmlSample } from '@/lib/email/export';
import { senderInfo, type SendId } from '@/lib/email/connect';
import { fillSamples } from '@/lib/email/tags';
import { toText } from '@/lib/email/text';
/** Five addresses at most and ten tests an hour, so this can never stand in for a campaign. */
export const POST = route(async (req) => {
  const u = await requireUser(); await refuseSample(u.id); const b = await body(req, z.object({ doc: docSchema, connection: z.uuid(), to: z.array(z.email('That is not an email address')).min(1, 'Enter at least one address').max(5, 'A test goes to 5 addresses at most'), from: z.email('Enter the sender address'), extra: z.string().max(60).optional() })); allow(b.doc, u.plan);
  /* Free accounts test to their own confirmed address. Pro can add colleagues. */
  const others = b.to.filter((t) => t.toLowerCase() !== u.email.toLowerCase()); if (others.length && u.plan !== 'pro') throw needPro('Sending tests to other addresses'); if (others.length < b.to.length && canVerify() && !(await isVerified(u.id))) throw new HttpError(403, 'Confirm your own address first.', 'verify');
  limit(`send-test:${u.id}`, 10, 3600e3); if (!b.doc.subject.trim()) throw new HttpError(400, 'Write a subject line first.', 'invalid');
  const c = await own(u, b.connection, 'send'), a = ADAPTERS[c.provider as SendId]; if (!a.test) throw new HttpError(400, `${senderInfo(c.provider)?.name} has no way to send a test through its API.`, 'invalid'); const k = credsOf(c), origin = appUrl(req);
  const message = await using(c, `Test to ${b.to.length} ${b.to.length === 1 ? 'address' : 'addresses'}`, async () => { const h = await htmlSample(b.doc, origin), s = (await a.senders(k).catch(() => null))?.find((x) => x.email === b.from), aud = c.provider === 'mailchimp' ? (await a.audiences(k))[0]?.id : ''; if (c.provider === 'mailchimp' && !aud) throw new HttpError(409, 'Mailchimp needs at least one audience before it can send a test.', 'provider'); return a.test!(k, { name: `${h.subject}`.slice(0, 80), subject: `[Test] ${h.subject}`, preheader: '', html: h.html, text: fillSamples(toText(b.doc)), from: { name: b.doc.sender.name, email: b.from, id: s?.id }, replyTo: b.doc.sender.replyTo, audience: aud ?? '', extra: b.extra }, b.to); }); const sent = typeof message === 'string' ? { note: message, ids: [] } : message; return json({ message: sent.note, ids: sent.ids });
});
