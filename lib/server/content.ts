import { FAQ, HELP, HOME, type Article } from '@/lib/site/content';
import { LEGAL_IDS, NEEDED_TO_SELL, type LegalId } from '@/lib/site/legal';
import { q } from './db';
/** The words of the website with what staff changed on top. Read on every public page, so each server keeps them for a few seconds. */
export interface LegalText { body: string; final: boolean; date: string }
export interface Content { home: typeof HOME; faq: [string, string][]; support: string; legal: Partial<Record<LegalId, LegalText>>; help: Article[] }
export interface Post { slug: string; title: string; summary: string; body: string; author: string; liveAt: string }
const g = globalThis as { gr8rContent?: { at: number; v: Content } | null };
export const forgetContent = () => { g.gr8rContent = null; };
const str = (v: unknown, d: string) => (typeof v === 'string' && v.trim() ? v : d);
export async function content(): Promise<Content> {
  const had = g.gr8rContent; if (had && Date.now() - had.at < 10e3) return had.v; let m = new Map<string, unknown>(); try { m = new Map((await q<{ key: string; value: unknown }>(`select key, value from site_settings where key like 'content.%'`)).map((r) => [r.key.slice(8), r.value])); } catch { /* a server without a database still shows the website */ }
  const home = (m.get('home') ?? {}) as Partial<typeof HOME>, faq = m.get('faq'), extra = (Array.isArray(m.get('help')) ? m.get('help') : []) as Article[];
  const v: Content = { home: { title: str(home.title, HOME.title), lead: str(home.lead, HOME.lead) }, faq: Array.isArray(faq) && faq.length ? (faq as [string, string][]) : FAQ, support: str(m.get('support') ?? process.env.SUPPORT_EMAIL, ''), legal: Object.fromEntries(LEGAL_IDS.flatMap((k) => (m.has(`legal.${k}`) ? [[k, m.get(`legal.${k}`)]] : []))), help: [...HELP.map((a) => extra.find((x) => x.slug === a.slug) ?? a), ...extra.filter((x) => !HELP.some((a) => a.slug === x.slug))] };
  g.gr8rContent = { at: Date.now(), v }; return v;
}
/** Nothing is sold before the texts that a buyer agrees to are final. */
export const legalReady = async (need: readonly LegalId[] = NEEDED_TO_SELL) => { const { legal } = await content(); return need.every((k) => legal[k]?.final); };
/** Which text a person agreed to. */
export const legalVersion = async () => { const { legal } = await content(); return legal.terms?.final && legal.privacy?.final ? `${legal.terms.date}/${legal.privacy.date}` : 'placeholder'; };
export const posts = (kind: 'blog' | 'changelog') => q<Post>(`select slug, title, summary, body, author, live_at as "liveAt" from site_posts where kind = $1 and live_at <= now() order by live_at desc limit 200`, [kind]).catch(() => [] as Post[]);
