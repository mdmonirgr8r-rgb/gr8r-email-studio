import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { plain, Prose } from '@/components/site/text';
import { wrap } from '@/components/site/frame';
import { posts } from '@/lib/server/content';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
const find = async (p: P['params']) => { const { slug } = await p; return (await posts('blog')).find((x) => x.slug === slug); };
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await find(params); return p ? meta({ title: p.title, description: p.summary || plain(p.body), path: `/blog/${p.slug}` }) : { title: 'Page not found' }; }
export default async function Page({ params }: P) { const p = await find(params); if (!p) notFound(); return <article className={`${wrap} pt-10 sm:pt-16`}><nav aria-label="You are here" className="text-[15px] text-muted"><Link href="/blog" className="hover:text-ink">Blog</Link></nav><h1 className="site-h1 small mt-5 max-w-[20ch]">{p.title}</h1><p className="mt-5 text-muted">{[p.author, new Date(p.liveAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(', ')}</p><Prose text={p.body} className="mt-10 text-lg" /></article>; }
