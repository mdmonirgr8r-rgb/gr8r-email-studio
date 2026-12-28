import { q, tx } from './db';
import { HttpError } from './http';
import { canVerify, postNote } from './mail';
import { PUBLIC_URL } from './origin';
/** Messages to support. Each one is a ticket with a number, kept in the database, so nothing depends on a mail service. */
export interface Ticket { id: string; number: number; topic: string; subject: string; state: 'open' | 'waiting' | 'closed'; email: string; name: string; createdAt: string; updatedAt: string; unread: boolean; designId: string | null; ownerId: string | null; userId: string | null }
export interface Line { id: string; staff: boolean; author: string; body: string; createdAt: string }
export const ticketCols = `t.id, t.number, t.topic, t.subject, t.state, t.email, t.name, t.created_at as "createdAt", t.updated_at as "updatedAt", t.design_id as "designId", t.owner_id as "ownerId", t.user_id as "userId", exists (select 1 from ticket_messages m where m.ticket_id = t.id and m.staff and not m.internal and m.created_at > coalesce(t.read_at, t.created_at)) as unread`;
export async function openTicket(o: { user: string | null; email: string; name: string; topic: string; body: string; design?: string | null }) {
  const first = o.body.trim().split('\n')[0], subject = first.length > 80 ? `${first.slice(0, first.lastIndexOf(' ', 78) > 30 ? first.lastIndexOf(' ', 78) : 78)}…` : first;
  return tx(async (t) => { const [r] = await t<{ id: string; number: number }>('insert into tickets (user_id, email, name, topic, subject, design_id) values ($1,$2,$3,$4,$5,$6) returning id, number', [o.user, o.email, o.name, o.topic, subject, o.design ?? null]); await t('insert into ticket_messages (ticket_id, author, author_id, body) values ($1,$2,$3,$4)', [r.id, o.name, o.user, o.body.trim()]); return r; });
}
export const lines = (id: string) => q<Line>('select id, staff, author, body, created_at as "createdAt" from ticket_messages where ticket_id = $1 and not internal order by created_at, id', [id]);
export async function mineTicket(user: string, id: string) { const [t] = await q<Ticket>(`select ${ticketCols} from tickets t where t.id = $1 and t.user_id = $2`, [id, user]); if (!t) throw new HttpError(404, 'This message does not exist.', 'missing'); return t; }
/** An answer. From staff it goes out by email too, and it waits in the app in any case. */
export async function answer(ticket: Ticket, o: { staff: boolean; author: string; authorId: string; body: string }, t = q) {
  await t('insert into ticket_messages (ticket_id, staff, author, author_id, body) values ($1,$2,$3,$4,$5)', [ticket.id, o.staff, o.author, o.authorId, o.body.trim()]); await t('update tickets set state = $2, updated_at = now() where id = $1', [ticket.id, o.staff ? 'waiting' : 'open']);
  if (!o.staff) return { mailed: false }; if (ticket.userId) await t('insert into person_notes (user_id, body) values ($1,$2)', [ticket.userId, `Support answered your message ${ticket.number}.`]);
  return { mailed: canVerify() && (await postNote(ticket.email, `Re: ${ticket.subject} (${ticket.number})`, o.body.trim(), ticket.userId ? `${PUBLIC_URL}/support?open=${ticket.id}` : `${PUBLIC_URL}/contact`, ticket.userId ? 'Open the conversation' : 'Write back').then(() => true, () => false)) };
}
