import { z } from 'zod';
import { appUrl, body, HttpError, json, limit, route } from '@/lib/server/http';
import { refuseSample } from '@/lib/server/sample';
import { requireUser } from '@/lib/server/auth';
/** A test goes to the person, also inside a team. */
const person = async () => { const u = await requireUser(); return u.real ? { ...u, id: u.real } : u; };
import { docSchema } from '@/lib/server/email';
import { sendSelf, testState, testStatus } from '@/lib/server/mail';
import { allow, htmlSample } from '@/lib/email/export';
import { fillSamples } from '@/lib/email/tags';
import { toText } from '@/lib/email/text';
/** A test to your own confirmed address, sent by Letterplate. There is no field for another address. */
export const GET = route(async (req) => { const u = await person(), id = new URL(req.url).searchParams.get('id'); if (id) { limit(`self-status:${u.id}`, 120, 600e3); return json({ test: await testStatus(u, z.uuid().parse(id)) }); } return json(await testState(u)); });
export const POST = route(async (req) => {
  const u = await person(); await refuseSample(u.id); limit(`self-test:${u.id}`, 6, 60e3); const b = await body(req, z.object({ doc: docSchema, design: z.uuid().optional() })); allow(b.doc, u.plan); if (!b.doc.sections.length) throw new HttpError(400, 'The email is empty.', 'invalid'); if (!b.doc.subject.trim()) throw new HttpError(400, 'Write a subject line first.', 'invalid');
  const h = await htmlSample(b.doc, appUrl(req)); return json({ test: await sendSelf(u, { doc: b.doc, subject: h.subject, html: h.html, text: fillSamples(toText(b.doc)), design: b.design }) }, { status: 201 });
});
