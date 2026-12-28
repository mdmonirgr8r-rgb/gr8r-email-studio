import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { plain, Prose } from '@/components/site/text';
import { wrap } from '@/components/site/frame';
import { content } from '@/lib/server/content';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { slug } = await params, a = (await content()).help.find((x) => x.slug === slug); return a ? meta({ title: a.title, description: plain(a.body), path: `/help/${slug}` }) : { title: 'Page not found' }; }
export default async function Page({ params }: P) {
  const { slug } = await params, { help } = await content(), a = help.find((x) => x.slug === slug); if (!a) notFound(); const more = help.filter((x) => x.topic === a.topic && x.slug !== slug).slice(0, 5);
  return <article className={`${wrap} pt-10 sm:pt-14`}><nav aria-label="You are here" className="text-[15px] text-muted"><Link href="/help" className="hover:text-ink">Help center</Link><span aria-hidden className="mx-2">/</span>{a.topic}</nav><div className="mt-6 grid gap-14 lg:grid-cols-[1fr_300px]"><div><h1 className="site-h2 max-w-[22ch]">{a.title}</h1><Prose text={a.body} className="mt-7" /></div>{more.length > 0 && <aside aria-label="Related answers"><h2 className="site-h3">Related</h2><ul className="mt-3">{more.map((x) => <li key={x.slug}><Link href={`/help/${x.slug}`} className="block border-b border-line py-3 text-soft hover:text-ink">{x.title}</Link></li>)}</ul></aside>}</div></article>;
}
