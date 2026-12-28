import { HttpError } from './http';
const env = (k: string) => process.env[k];
/** One request to Stripe. What Stripe says in an error goes to the log, never to a visitor. */
export async function stripe<T>(path: string, form?: Record<string, string>, /** The same key within a day never does it twice. */ key?: string, say = 'Stripe could not process that. You were not charged.'): Promise<T> {
  const r = await fetch(`${env('STRIPE_BASE') || 'https://api.stripe.com'}/v1/${path}`, { method: form ? 'POST' : 'GET', headers: { Authorization: `Bearer ${env('STRIPE_SECRET_KEY')}`, ...(form && { 'Content-Type': 'application/x-www-form-urlencoded' }), ...(key && { 'Idempotency-Key': key }) }, body: form && new URLSearchParams(form), signal: AbortSignal.timeout(20e3) });
  const d = await r.json().catch(() => ({})); if (!r.ok) { console.error('[stripe]', d.error?.message); throw new HttpError(502, say, 'billing'); } return d;
}
export const hasStripe = () => !!env('STRIPE_SECRET_KEY');
export const stripeReady = () => hasStripe() && !!env('STRIPE_PRICE_ID') && !!env('STRIPE_WEBHOOK_SECRET');
