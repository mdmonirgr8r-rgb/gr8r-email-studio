import { saleEvent } from '@/lib/server/sales';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { appUrl, body, HttpError, json, route } from '@/lib/server/http';
import { requireReal, requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { log } from '@/lib/server/log';
import { site } from '@/lib/server/site';
import { buyPack, packEvent } from '@/lib/server/packs';
import { stripe, stripeReady } from '@/lib/server/stripe';
import { payForTeam, teamEvent, teamPortal } from '@/lib/server/team-plan';
type C = { params: Promise<{ action: string }> };
const env = (k: string) => process.env[k];
const ready = () => { if (!stripeReady()) throw new HttpError(503, 'Payments are not connected on this deployment yet. No charge was made.', 'billing_off'); };
/** What this person paid for plans so far. */
export const GET = route<C>(async (_, { params }) => { if ((await params).action !== 'payments') throw new HttpError(404, 'Not found.', 'missing'); const u = await requireReal(); return json({ payments: await q('select id, amount, currency, state, at from payments where user_id = $1 order by at desc limit 60', [u.id]) }); });
export const POST = route<C>(async (req, { params }) => {
  const { action } = await params;
  if (action === 'webhook') return webhook(req);
  const origin = req.headers.get('origin'); if (origin && new URL(origin).host !== (req.headers.get('x-forwarded-host') ?? req.headers.get('host'))) throw new HttpError(403, 'Cross-origin request refused.');
  const u = await requireReal(); ready(); const url = appUrl(req), s = await site();
  if (action === 'team' || action === 'team-portal') { const b = await body(req, z.object({ team: z.uuid() })); return json({ url: (await (action === 'team' ? payForTeam : teamPortal)(u, b.team, url)).url }); }
  if (action === 'pack') { const b = await body(req, z.object({ kind: z.enum(['mail', 'jobs']), n: z.number().int().min(1).max(50) })); return json({ url: (await buyPack(await requireUser(), u, b.kind, b.n, url)).url }); }
  if (action === 'checkout') { const every = /[?&]every=year\b/.test(req.url) ? 'year' : 'month', price = env(every === 'year' ? 'STRIPE_YEAR_PRICE_ID' : 'STRIPE_PRICE_ID')!, cost = every === 'year' ? s.offer.year : s.prices.pro;
    if (u.plan === 'pro' && !u.testing) throw new HttpError(409, 'You already have Pro.', 'already');
    if (!s.selling || !cost) throw new HttpError(503, 'Pro is not on sale yet. No charge was made.', 'not_selling');
    /* The page says one price and Stripe takes another: nobody pays until the two agree. */
    const p = await stripe<{ unit_amount: number; currency: string; active: boolean }>(`prices/${price}`); if (!p.active || p.currency !== 'usd' || p.unit_amount !== Math.round(cost * 100)) { log('error', 'price_differs', { stripe: p.unit_amount, currency: p.currency, site: cost }); throw new HttpError(503, 'The price is being updated. You were not charged. Try again later.', 'price'); }
    const c = await stripe<{ url: string }>('checkout/sessions', { mode: 'subscription', 'line_items[0][price]': price, 'line_items[0][quantity]': '1', client_reference_id: u.id, allow_promotion_codes: 'true', ...(u.stripe_customer ? { customer: u.stripe_customer } : { customer_email: u.email }), success_url: `${url}/billing?upgraded=1`, cancel_url: `${url}/pricing` });
    return json({ url: c.url });
  }
  if (action === 'portal') { if (!u.stripe_customer) throw new HttpError(409, 'There is no subscription to manage.', 'none'); return json({ url: (await stripe<{ url: string }>('billing_portal/sessions', { customer: u.stripe_customer, return_url: `${url}/billing` })).url }); }
  throw new HttpError(404, 'Not found.');
}, { crossOrigin: true });
/** Plans change only here, from events carrying a valid Stripe signature. */
async function webhook(req: Request) {
  const secret = env('STRIPE_WEBHOOK_SECRET'); if (!secret) throw new HttpError(503, 'Webhook secret is not set.', 'billing_off');
  const raw = await req.text(), sig = (req.headers.get('stripe-signature') ?? '').split(',').map((x) => x.split('=')), t = sig.find(([k]) => k === 't')?.[1];
  const want = createHmac('sha256', secret).update(`${t}.${raw}`).digest();
  const ok = t && Math.abs(Date.now() / 1000 - +t) < 300 && sig.some(([k, v]) => { if (k !== 'v1' || !v) return false; const b = Buffer.from(v, 'hex'); return b.length === want.length && timingSafeEqual(b, want); });
  if (!ok) throw new HttpError(400, 'Invalid signature.', 'signature');
  const ev = JSON.parse(raw), o = ev.data.object;
  if ((await q('select 1 from stripe_events where id = $1', [ev.id])).length) return json({ received: true });
  if (ev.type === 'checkout.session.completed' && o.mode !== 'payment' && o.client_reference_id && o.payment_status !== 'unpaid') { await q(`update users set plan='pro', stripe_customer=$2 where id=$1`, [o.client_reference_id, o.customer]); /* The invoice can arrive before this message does. */ await q('update payments set user_id = $1 where user_id is null and email <> $3 and email = (select email from users where id = $1) and $2::text is not null', [o.client_reference_id, o.customer, '']); }
  if (ev.type === 'customer.subscription.updated' || ev.type === 'customer.subscription.deleted') {
    const live = ev.type.endsWith('updated') && ['active', 'trialing', 'past_due'].includes(o.status), end = o.current_period_end ?? o.items?.data?.[0]?.current_period_end;
    await q(`update users set plan=$2, plan_until=$3 where stripe_customer=$1`, [o.customer, live ? 'pro' : 'free', end ? new Date(end * 1000) : null]);
  }
  /* Every payment of a plan is kept, so staff see what came in and what failed. */
  if (ev.type === 'invoice.paid' || ev.type === 'invoice.payment_failed') { const paid = ev.type === 'invoice.paid', pay = o.payments?.data?.[0]?.payment, [who] = await q<{ id: string }>('select id from users where stripe_customer = $1 union all select owner_id from teams where stripe_customer = $1 limit 1', [o.customer]); if (paid ? o.amount_paid > 0 : o.amount_due > 0) await q(`insert into payments (id, user_id, email, amount, currency, state, ref, why) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (id) do update set state = excluded.state, amount = excluded.amount, ref = excluded.ref, why = excluded.why, at = now() where payments.state <> 'refunded'`, [o.id, who?.id ?? null, o.customer_email ?? '', paid ? o.amount_paid : o.amount_due, o.currency ?? 'usd', paid ? 'paid' : 'failed', o.payment_intent ?? pay?.payment_intent ?? o.charge ?? pay?.charge ?? '', paid ? '' : 'The card was declined']); }
  if (ev.type === 'charge.refunded') await q(`update payments set state = 'refunded' where ref <> '' and ref = any($1)`, [[o.payment_intent, o.id].filter(Boolean)]);
  await teamEvent(ev.type, o); await packEvent(ev.type, o); await saleEvent(ev.type, o);
  // Recorded last, so a failed update is retried by Stripe.
  await q('insert into stripe_events (id) values ($1) on conflict do nothing', [ev.id]);
  return json({ received: true });
}
