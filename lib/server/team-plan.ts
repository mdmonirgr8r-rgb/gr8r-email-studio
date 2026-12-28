import type { User } from './auth';
import { q } from './db';
import { HttpError } from './http';
import { log, reason } from './log';
import { site } from './site';
import { stripe } from './stripe';
import { needTeam } from './teams';
/** The plan of a team: one price for each person, with a smallest number of people. It is off until STRIPE_TEAM_PRICE_ID is set and Pro is on sale. */
interface Row { id: string; name: string; own: boolean; paid: boolean; until: string | null; customer: string | null; sub: string | null; seats: number; people: number }
const read = async (id: string) => (await q<Row>('select t.id, t.name, t.own_plan as own, t.paid, t.paid_until as until, t.stripe_customer as customer, t.stripe_sub as sub, t.seats, (select count(*)::int from team_members m where m.team_id = t.id) as people from teams t where t.id = $1', [id]))[0];
export async function teamPlan(id: string) { const t = await read(id), s = await site(); return t && { own: t.own, paid: t.paid, until: t.until, billing: !!t.customer, seats: Math.max(s.prices.seats, t.people), price: s.prices.team, least: s.prices.seats, selling: s.sellingTeam }; }
/** Nobody is invited into a team that waits for its plan. */
export async function needPlan(id: string) { const t = await read(id); if (t?.own && !t.paid) throw new HttpError(402, 'Start the Team plan first. Then you can invite people.', 'team_plan'); }
export async function payForTeam(u: User, id: string, url: string): Promise<{ url: string }> {
  await needTeam(u.id, id, (r) => r === 'owner'); const s = await site(), t = await read(id); if (!s.sellingTeam) throw new HttpError(503, 'The Team plan is not on sale yet. No charge was made.', 'not_selling'); if (t.paid) throw new HttpError(409, 'This team has its plan already.', 'already');
  /* The page says one price and Stripe takes another: nobody pays until the two agree. */
  const price = process.env.STRIPE_TEAM_PRICE_ID!, p = await stripe<{ unit_amount: number; currency: string; active: boolean }>(`prices/${price}`); if (!p.active || p.currency !== 'usd' || p.unit_amount !== Math.round(s.prices.team * 100)) { log('error', 'price_differs', { stripe: p.unit_amount, currency: p.currency, site: s.prices.team }); throw new HttpError(503, 'The price is being updated. You were not charged. Try again later.', 'price'); }
  return stripe<{ url: string }>('checkout/sessions', { mode: 'subscription', 'line_items[0][price]': price, 'line_items[0][quantity]': String(Math.max(s.prices.seats, t.people)), 'metadata[team]': id, 'subscription_data[metadata][team]': id, allow_promotion_codes: 'true', ...(t.customer ? { customer: t.customer } : { customer_email: u.email }), success_url: `${url}/team?paid=1`, cancel_url: `${url}/team` });
}
export async function teamPortal(u: User, id: string, url: string) { await needTeam(u.id, id, (r) => r === 'owner'); const t = await read(id); if (!t.customer) throw new HttpError(409, 'There is no subscription to manage.', 'none'); return stripe<{ url: string }>('billing_portal/sessions', { customer: t.customer, return_url: `${url}/team` }); }
/** Pays for as many people as the team has. When Stripe does not answer, the daily job tries again, and the change of people stands. */
export async function syncSeats(id: string) {
  const t = await read(id); if (!t?.paid || !t.sub) return; const n = Math.max((await site()).prices.seats, t.people); if (n === t.seats) return;
  try { const s = await stripe<{ items: { data: { id: string }[] } }>(`subscriptions/${t.sub}`); await stripe(`subscription_items/${s.items.data[0].id}`, { quantity: String(n) }); await q('update teams set seats = $2 where id = $1', [id, n]); } catch (e) { log('error', 'team_seats', { team: id, ...reason(e) }); }
}
export async function syncAll() { const l = await q<{ id: string }>('select t.id from teams t where t.paid and t.stripe_sub is not null and t.seats <> greatest($1::int, (select count(*)::int from team_members m where m.team_id = t.id)) limit 200', [(await site()).prices.seats]); for (const t of l) await syncSeats(t.id); return l.length; }
/** Before a team is deleted, its subscription stops. When that fails, the team stays, so nobody pays for something that is gone. */
export async function stopPlan(id: string) { const t = await read(id); if (t?.sub && t.paid) await stripe(`subscriptions/${t.sub}`, { cancel_at_period_end: 'true' }, undefined, 'Stripe could not end the subscription of this team, so nothing was deleted. Try again.'); }
type Obj = { id: string; mode?: string; customer?: string; subscription?: string; status?: string; payment_status?: string; metadata?: { team?: string }; current_period_end?: number; items?: { data?: { quantity?: number; current_period_end?: number }[] } };
/** Reads one message of Stripe that was already checked. */
export async function teamEvent(type: string, o: Obj) {
  const id = /^[\da-f-]{36}$/i.test(o.metadata?.team ?? '') ? o.metadata!.team! : null;
  if (type === 'checkout.session.completed' && id && o.mode === 'subscription' && o.payment_status !== 'unpaid') await q('update teams set paid = true, stripe_customer = $2, stripe_sub = $3 where id = $1', [id, o.customer ?? null, o.subscription ?? null]);
  if (/^customer\.subscription\.(created|updated|deleted)$/.test(type)) { const it = o.items?.data?.[0], end = o.current_period_end ?? it?.current_period_end, live = !type.endsWith('deleted') && ['active', 'trialing', 'past_due'].includes(o.status ?? ''); await q('update teams set paid = $2, paid_until = $3, seats = coalesce($4, seats), stripe_sub = coalesce(stripe_sub, $1), stripe_customer = coalesce($6, stripe_customer) where stripe_sub = $1 or (id = $5 and stripe_sub is null)', [o.id, live, end ? new Date(end * 1000) : null, it?.quantity ?? null, id, o.customer ?? null]); }
}
