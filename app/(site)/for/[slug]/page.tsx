import { notFound } from 'next/navigation';
import { isWho, Who } from '@/components/site/parts/who';
import { WHO } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => Object.keys(WHO).map((slug) => ({ slug }));
export const dynamicParams = false;
export async function generateMetadata({ params }: P) { const { slug } = await params; return isWho(slug) ? meta({ ...WHO[slug], image: `for-${slug}` }) : { title: 'Page not found' }; }
export default async function Page({ params }: P) { const { slug } = await params; if (!isWho(slug)) notFound(); return <Who id={slug} />; }
