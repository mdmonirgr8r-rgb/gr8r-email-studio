import { z } from 'zod';
import { appUrl, body, HttpError, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { own, using } from '@/lib/server/connections';
import { credsOf } from '@/lib/server/connect-check';
import { ADAPTERS } from '@/lib/server/send';
import { docSchema, nameSchema } from '@/lib/server/email';
import { allow, htmlFor } from '@/lib/email/export';
import { senderInfo, type SendId } from '@/lib/email/connect';
/** Saves the design as a template on the platform, in the platform's own merge tag syntax. */
export const POST = route(async (req, x) => { const u = await requireUser(); limit(`push:${u.id}`, 40, 600e3); const c = await own(u, (await x.params).id, 'send'), b = await body(req, z.object({ doc: docSchema, name: nameSchema })), a = ADAPTERS[c.provider as SendId]; allow(b.doc, u.plan); if (!a.template) throw new HttpError(400, senderInfo(c.provider)?.limits ?? 'This platform has no templates.', 'invalid'); const h = await htmlFor(b.doc, appUrl(req), c.provider as SendId), s = b.doc.sender, r = await using(c, `Save template “${b.name}”`, () => a.template!(credsOf(c), { name: b.name, subject: h.subject, preheader: h.preheader, html: h.html, text: h.text, from: { name: s.name, email: s.email }, replyTo: s.replyTo })); return json({ ...r, missing: h.missing }); });
