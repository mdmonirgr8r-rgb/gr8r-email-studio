import type { MetadataRoute } from 'next';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
import { content, posts } from '@/lib/server/content';
import { PUBLIC_URL } from '@/lib/server/origin';
import { publicPages } from '@/lib/server/creators';
import { site } from '@/lib/server/site';
import { GUIDES } from '@/lib/site/guides';
import { LEGAL, LEGAL_IDS } from '@/lib/site/legal';
import { ALL_PAGES, KINDS } from '@/lib/site/map';
export const dynamic = 'force-dynamic';
/** Every page of the website under the address of this site. Hidden templates, empty pages and legal placeholders stay out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = PUBLIC_URL || 'http://localhost:3000', [c, s, blog] = await Promise.all([content(), site().catch(() => null), posts('blog')]), hidden = s?.hidden ?? [], made = s?.flags.market ? await publicPages() : null;
  const of = (p: string, priority: number) => ({ url: base + p, changeFrequency: 'weekly' as const, priority }), high = new Set(['/features', '/templates', '/pricing']);
  return [of('/', 1), ...ALL_PAGES.map((p) => of(p.path, high.has(p.path) ? .9 : /^\/(features|for)\//.test(p.path) ? .8 : .5)), ...(made ? ['/sell', '/sell/rules'].map((p) => of(p, .5)) : []), ...KINDS.map((k) => of(k.path, .8)), ...TEMPLATE_META.filter((t) => !hidden.includes(t.id)).map((t) => of(`/templates/${t.id}`, .7)), ...(made ? [...made.templates.map((t) => of(`/templates/${t.slug}`, .6)), ...made.creators.map((x) => of(`/creators/${x.slug}`, .4))] : []), ...c.help.map((a) => of(`/help/${a.slug}`, .4)), ...[...new Set([...blog.map((p) => p.slug), ...GUIDES.map((g) => g.slug)])].map((x) => of(`/blog/${x}`, .5)), ...LEGAL_IDS.filter((k) => c.legal[k]?.final && (k !== 'creators' || made)).map((k) => of(LEGAL[k].path, .2))];
}
