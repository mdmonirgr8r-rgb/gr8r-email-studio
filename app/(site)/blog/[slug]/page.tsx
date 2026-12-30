import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GuidePage, PostPage } from '@/components/site/parts/learn';
import { plain } from '@/components/site/text';
import { posts } from '@/lib/server/content';
import { guideBy } from '@/lib/site/guides';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
/** What staff published comes first, so a guide can be replaced by a newer text at the same address. */
const find = async (p: P['params']) => { const { slug } = await p, post = (await posts('blog')).find((x) => x.slug === slug); return { post, guide: post ? undefined : guideBy(slug) }; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { post: p, guide: g } = await find(params); return p ? meta({ title: p.title, description: p.summary || plain(p.body), path: `/blog/${p.slug}`, image: 'blog' }) : g ? meta({ title: g.title, description: g.summary, path: `/blog/${g.slug}`, image: 'blog' }) : { title: 'Page not found' }; }
export default async function Page({ params }: P) { const { post, guide } = await find(params); if (post) return <PostPage p={post} />; if (!guide) notFound(); return <GuidePage g={guide} />; }
