import type { MetadataRoute } from 'next';
import { CATEGORIES, TEMPLATE_META } from '@/lib/email/templates/meta';
import { content, posts } from '@/lib/server/content';
import { PUBLIC_URL } from '@/lib/server/origin';
import { site } from '@/lib/server/site';
import { slugOf } from '@/lib/site/content';
import { LEGAL, LEGAL_IDS } from '@/lib/site/legal';
export const dynamic = 'force-dynamic';
/** Every page of the website under the address of this site. Hidden templates, empty pages and legal placeholders stay out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = PUBLIC_URL || 'http://localhost:3000', [c, s, blog, log] = await Promise.all([content(), site().catch(() => null), posts('blog'), posts('changelog')]), hidden = s?.hidden ?? [];
  const of = (p: string, priority: number) => ({ url: base + p, changeFrequency: 'weekly' as const, priority });
  return [of('/', 1), of('/templates', .9), of('/pricing', .8), of('/features', .8), ...['/help', '/contact', '/about', '/sell'].map((p) => of(p, .5)), ...CATEGORIES.map((x) => of(`/templates/${slugOf(x)}`, .8)), ...TEMPLATE_META.filter((t) => !hidden.includes(t.id)).map((t) => of(`/templates/${t.id}`, .7)), ...c.help.map((a) => of(`/help/${a.slug}`, .4)), ...(blog.length ? [of('/blog', .5), ...blog.map((p) => of(`/blog/${p.slug}`, .5))] : []), ...(log.length ? [of('/changelog', .4)] : []), ...LEGAL_IDS.filter((k) => c.legal[k]?.final).map((k) => of(LEGAL[k].path, .2))];
}
