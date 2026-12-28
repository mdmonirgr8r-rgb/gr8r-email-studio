import { hasStripe, stripe } from './stripe';
import { site } from './site';
/** What a payment provider has to do for the marketplace. Another provider is added here and nowhere else. */
export interface Payments {
  name: string;
  /** Opens a checkout for one order and returns its address. The order becomes `paid` only through a signed message, see sales.ts. */
  checkout(o: { order: string; title: string; price: number; currency: string; email: string; back: string }): Promise<{ url: string; ref: string }>;
  refund(ref: string, amount: number, key: string): Promise<void>;
  /** Sends the share of a creator to their own account. The same key never sends twice. */
  payout(o: { account: string; amount: number; currency: string; key: string }): Promise<string>;
  /** Opens an account for a creator, or goes on with the one that is there, and returns the page where they finish it. */
  join(o: { account: string | null; email: string; country: string; back: string; key: string }): Promise<{ account: string; url: string }>;
  /** Whether money can be sent to this account now. */
  ready(account: string): Promise<boolean>;
}
export interface Account { capabilities?: { transfers?: string }; payouts_enabled?: boolean }
export const accountReady = (a: Account) => a.capabilities?.transfers === 'active' && !!a.payouts_enabled;
const card: Payments = {
  name: 'stripe',
  async checkout(o) {
    const s = await stripe<{ id: string; url: string }>('checkout/sessions', { mode: 'payment', customer_email: o.email, success_url: `${o.back}?paid=1`, cancel_url: o.back, 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': o.currency, 'line_items[0][price_data][unit_amount]': String(o.price), 'line_items[0][price_data][product_data][name]': o.title, 'metadata[order]': o.order, 'payment_intent_data[metadata][order]': o.order }, `order-${o.order}`); return { url: s.url, ref: s.id };
  },
  async refund(ref, amount, key) { await stripe('refunds', { payment_intent: ref, amount: String(amount), reason: 'requested_by_customer' }, key); },
  async payout(o) { return (await stripe<{ id: string }>('transfers', { amount: String(o.amount), currency: o.currency, destination: o.account }, o.key)).id; },
  /* An account in another country than ours can only receive money. Stripe decides which countries that covers. */
  async join(o) {
    const home = (process.env.STRIPE_COUNTRY || 'GB').toUpperCase(), account = o.account ?? (await stripe<{ id: string }>('accounts', { type: 'express', country: o.country, email: o.email, 'capabilities[transfers][requested]': 'true', ...(o.country !== home ? { 'tos_acceptance[service_agreement]': 'recipient' } : {}) }, o.key, 'Stripe does not open an account for that country from here. Write to us and we find another way.')).id;
    return { account, url: (await stripe<{ url: string }>('account_links', { account, type: 'account_onboarding', refresh_url: o.back, return_url: `${o.back}&joined=1` })).url };
  },
  async ready(account) { return accountReady(await stripe<Account>(`accounts/${encodeURIComponent(account)}`)); },
};
/** Connected, so refunds and payouts of what was sold work even when nothing new is on sale. */
export const connected = (): Payments | null => (hasStripe() && process.env.STRIPE_WEBHOOK_SECRET ? card : null);
/** People can buy right now: the switch is on, the legal texts are final and payments are connected. */
export const provider = async (): Promise<Payments | null> => ((await site()).buying ? connected() : null);
