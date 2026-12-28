import { z } from 'zod';
import { realUser, requireReal } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { body, HttpError, ip, json, route } from '@/lib/server/http';
import { canVerify } from '@/lib/server/mail';
import { shared } from '@/lib/server/rate';
import { answer, lines, mineTicket, openTicket, ticketCols, type Ticket } from '@/lib/server/support';
type C = { params: Promise<{ action: string }> };
const topic = z.enum(['help', 'bug', 'plan', 'market', 'privacy', 'other']).catch('other'), text = z.string().trim().min(10, 'Write a little more, so we can help').max(5000);
export const GET = route<C>(async (req, { params }) => {
  const { action } = await params, u = await requireReal(); if (action === 'list') return json({ tickets: await q<Ticket>(`select ${ticketCols} from tickets t where t.user_id = $1 order by t.updated_at desc limit 100`, [u.id]) });
  if (action === 'one') { const t = await mineTicket(u.id, z.uuid().parse(new URL(req.url).searchParams.get('id'))); await q('update tickets set read_at = now() where id = $1', [t.id]); return json({ ticket: t, lines: await lines(t.id) }); } throw new HttpError(404, 'Not found.');
});
export const POST = route<C>(async (req, { params }) => {
  switch ((await params).action) {
    case 'new': {
      const b = await body(req, z.object({ name: z.string().trim().min(1, 'Enter your name').max(80), email: z.string().trim().toLowerCase().max(200).pipe(z.email('Enter a valid email address')), topic, body: text, website: z.string().max(200).optional(), design: z.uuid().optional() })); await shared(`ticket:${ip(req)}`, 8, 3600, 'Too many messages from this connection.');
      /* Only programs fill in the field that people cannot see. They get a friendly answer, and nothing is kept. */
      if (b.website) return json({ number: 0, mail: false }, { status: 201 }); const u = await realUser(), own = u && !u.email.endsWith('.gr8r.invalid') && u.email === b.email ? u.id : null;
      const design = b.design && own ? ((await q<{ id: string }>('select id from email_designs where id = $1 and user_id = $2', [b.design, own]))[0]?.id ?? null) : null, t = await openTicket({ user: own, email: b.email, name: b.name, topic: b.topic, body: b.body, design }); return json({ number: t.number, id: own ? t.id : undefined, mail: canVerify() }, { status: 201 });
    }
    case 'reply': { const u = await requireReal(), b = await body(req, z.object({ id: z.uuid(), body: z.string().trim().min(1, 'Write something first').max(5000) })); await shared(`reply:${u.id}`, 30, 3600); const t = await mineTicket(u.id, b.id); await answer(t, { staff: false, author: u.name, authorId: u.id, body: b.body }); return json({ lines: await lines(t.id) }); }
    case 'close': { const u = await requireReal(), b = await body(req, z.object({ id: z.uuid() })), t = await mineTicket(u.id, b.id); await q(`update tickets set state = 'closed', updated_at = now() where id = $1`, [t.id]); return json({ ok: true }); }
  }
  throw new HttpError(404, 'Not found.');
});
