import type { User } from './auth';
import { q } from './db';
import { HttpError } from './http';
import { site } from './site';
import { stripe } from './stripe';
import { PACK, type PackKind } from '@/lib/plans';
import { runs } from '@/lib/teams';
/** What a workspace bought on top of its plan this month. It ends with the month, like everything in a plan. */
export async function extra(id: string, kind: PackKind): Promise<number> { const [r] = await q<{ n: number }>(`select coalesce(sum(amount), 0)::int as n from packs where user_id = $1 and kind = $2 and state = 'paid' and paid_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'`, [id, kind]); return r?.n ?? 0; }
/** Only while plans are sold and staff set a price. The price comes from here and never from the page. */
export async function buyPack(u: User, me: User, kind: PackKind, n: number, url: string) {
  const s = await site(), cents = Math.round(s.offer[kind] * 100); if (!s.selling || !cents) throw new HttpError(503, 'This is not on sale. No charge was made.', 'not_selling'); if (u.team && !runs(u.team.role)) throw new HttpError(403, 'Ask the owner or an admin of the team.', 'role'); if (u.plan !== 'pro') throw new HttpError(402, 'Get Pro first. It has more, and it costs less.', 'pro');
  const [p] = await q<{ id: string }>('insert into packs (user_id, buyer, kind, amount, cents) values ($1,$2,$3,$4,$5) returning id', [u.id, me.id, kind, n * PACK[kind].size, cents * n]);
  return stripe<{ url: string }>('checkout/sessions', { mode: 'payment', 'line_items[0][quantity]': String(n), 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(cents), 'line_items[0][price_data][product_data][name]': `${PACK[kind].size.toLocaleString('en')} ${PACK[kind].name}`, 'metadata[pack]': p.id, 'payment_intent_data[metadata][pack]': p.id, ...(me.stripe_customer ? { customer: me.stripe_customer } : { customer_email: me.email }), success_url: `${url}/billing?more=1`, cancel_url: `${url}/billing` });
}
type Obj = { id: string; mode?: string; payment_status?: string; payment_intent?: string; amount_total?: number; currency?: string; refunded?: boolean; metadata?: { pack?: string } };
/** Reads one message of Stripe that was already checked. */
export async function packEvent(type: string, o: Obj) {
  if (/^checkout\.session\.(completed|async_payment_succeeded)$/.test(type) && o.metadata?.pack && o.payment_status !== 'unpaid') { const [p] = await q<{ buyer: string; cents: number }>(`update packs set state = 'paid', ref = $2, paid_at = now() where id = $1 and state = 'open' returning buyer, cents`, [o.metadata.pack, o.payment_intent ?? '']); if (p) await q(`insert into payments (id, user_id, amount, currency, state, ref) values ($1,$2,$3,$4,'paid',$5) on conflict (id) do nothing`, [o.id, p.buyer, o.amount_total ?? p.cents, o.currency ?? 'usd', o.payment_intent ?? '']); }
  if (type === 'charge.refunded' && o.payment_intent && o.refunded !== false) await q(`update packs set state = 'refunded' where ref = $1 and ref <> ''`, [o.payment_intent]);
}
