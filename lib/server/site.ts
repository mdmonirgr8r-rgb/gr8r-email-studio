import { mailer } from './mailer';
import { FLAGS, type Flag } from '@/lib/admin';
import { applyLimits, PRICES, type LimitChanges, type Prices } from '@/lib/plans';
import { applyOrder } from '@/lib/email/templates/facets';
import { applyShelf, type TemplateChanges } from '@/lib/email/templates/meta';
import { CREATOR_SHARE, MIN_PRICE } from '@/lib/market';
import { legalReady } from './content';
import { q } from './db';
/** Switches, hidden templates and notices of the site. Read on many pages, so each server keeps them for a few seconds. */
export interface Site { flags: Record<Flag, boolean>; hidden: string[]; notices: { id: string; body: string; tone: 'info' | 'warn' }[]; prices: Prices; /** Pro can be bought right now: the switch is on, the legal texts are final and payments are connected. */ selling: boolean; /** The assistant of the site works: the switch is on and its key is set. */ ai: boolean; /** Our own sending works: the switch is on and a mail service is set up. */ mailing: boolean; /** Something wakes the queue every few minutes, so a set time is kept. */ clock: boolean; /** What creators keep, and the lowest price of a paid template in cents. */ share: number; least: number; /** What staff changed about plans and templates. The browser puts it in place too. */ limits: LimitChanges; shelf: TemplateChanges; first: string[] }
/** People who have a switch before everyone else, by address. This never leaves the server. */
type Early = Partial<Record<Flag, string[]>>;
/** Pages and answers of one server are separate bundles. They share what was read here, so a change counts for all of them at once. */
const g = globalThis as { gr8rSite?: { at: number; v: Site; early: Early } | null }; let applied: Site | null = null;
/** The switches the way one person has them. */
export async function flagsFor(u: { email: string } | null): Promise<Site['flags']> { const s = await site(); return u ? (Object.fromEntries((Object.keys(FLAGS) as Flag[]).map((k) => [k, s.flags[k] || !!g.gr8rSite?.early[k]?.includes(u.email)])) as Site['flags']) : s.flags; }
/** One switch as it is saved, for the admin area. */
export const rawFlag = async (k: Flag) => ({ on: (await site()).flags[k], first: g.gr8rSite?.early[k] ?? [] });
export const forgetSite = () => { g.gr8rSite = null; };
const place = (v: Site) => { if (applied !== v) { applied = v; applyLimits(v.limits); applyShelf(v.shelf); applyOrder(v.first); } return v; };
export async function site(): Promise<Site> {
  const had = g.gr8rSite; if (had && Date.now() - had.at < 10e3) return place(had.v); const [rows, notices] = await Promise.all([q<{ key: string; value: unknown }>('select key, value from site_settings'), q<Site['notices'][number]>('select id, body, tone from site_notices where ends_at is null or ends_at > now() order by created_at desc limit 3')]), m = new Map(rows.map((r) => [r.key, r.value]));
  const v: Site = { flags: Object.fromEntries((Object.keys(FLAGS) as Flag[]).map((k) => [k, m.has(`flag.${k}`) ? m.get(`flag.${k}`) === true : FLAGS[k].on])) as Site['flags'], hidden: Array.isArray(m.get('templates.hidden')) ? (m.get('templates.hidden') as string[]) : []
    , notices, prices: { ...PRICES, ...((m.get('plans.prices') as Partial<Prices>) ?? {}) }, selling: false, ai: false, mailing: false, clock: typeof m.get('send.tick') === 'number' && Date.now() - (m.get('send.tick') as number) < 15 * 60e3, share: typeof m.get('market.share') === 'number' ? (m.get('market.share') as number) : CREATOR_SHARE, least: typeof m.get('market.least') === 'number' ? (m.get('market.least') as number) : MIN_PRICE, limits: (m.get('plans.limits') as LimitChanges) ?? {}, shelf: (m.get('templates.shelf') as TemplateChanges) ?? {}, first: (m.get('templates.first') as string[]) ?? [] };
  const early: Early = Object.fromEntries((Object.keys(FLAGS) as Flag[]).map((k) => [k, (m.get(`flag.${k}.first`) as string[]) ?? []]));
  const how = process.env.AI_PROVIDER ?? ''; v.ai = v.flags.assistant && !!process.env.AI_KEY && !!process.env.AI_MODEL && (['openai', 'anthropic', 'gemini'].includes(how) || (how === 'compatible' && !!process.env.AI_URL));
  v.mailing = v.flags.mailing && !!mailer();
  v.selling = v.flags.sales && !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_PRICE_ID && !!process.env.STRIPE_WEBHOOK_SECRET && (await legalReady()); g.gr8rSite = { at: Date.now(), v, early }; return place(v);
}
export const put = async (key: string, value: unknown, t = q) => { await t('insert into site_settings (key, value) values ($1,$2::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()', [key, JSON.stringify(value)]); };
