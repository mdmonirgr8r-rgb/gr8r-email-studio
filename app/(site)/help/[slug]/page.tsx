import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Answer } from '@/components/site/parts/learn';
import { plain } from '@/components/site/text';
import { content } from '@/lib/server/content';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { slug } = await params, a = (await content()).help.find((x) => x.slug === slug); return a ? meta({ title: a.title, description: plain(a.body), path: `/help/${slug}`, image: 'help' }) : { title: 'Page not found' }; }
export default async function Page({ params }: P) { const { slug } = await params, { help } = await content(), a = help.find((x) => x.slug === slug); if (!a) notFound(); return <Answer a={a} more={help.filter((x) => x.topic === a.topic && x.slug !== slug).slice(0, 6)} />; }
