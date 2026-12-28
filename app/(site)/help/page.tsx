import Link from 'next/link';
import { Head } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { HelpSearch } from '@/components/site/help-search';
import { content } from '@/lib/server/content';
import { TOPICS } from '@/lib/site/content';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'Help center', path: '/help', description: 'How to make, save, test and send an email with Gr8r Email Studio, and how your account works.' });
export default async function Page() { const { help } = await content(), topics = [...new Set([...TOPICS, ...help.map((a) => a.topic)])]; return <><Head title="Help center"><HelpSearch list={help.map((a) => ({ slug: a.slug, title: a.title, text: a.body }))} /></Head><div className={`${wrap} grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3`}>{topics.map((t) => { const l = help.filter((a) => a.topic === t); return l.length ? <section key={t} aria-label={t}><h2 className="site-h3">{t}</h2><ul className="mt-3">{l.map((a) => <li key={a.slug}><Link href={`/help/${a.slug}`} className="block border-b border-line py-3 text-soft hover:text-ink">{a.title}</Link></li>)}</ul></section> : null; })}</div><p className={`${wrap} mt-16 text-soft`}>Not here? <Link href="/contact" className="underline underline-offset-4">Write to us</Link>.</p></>; }
