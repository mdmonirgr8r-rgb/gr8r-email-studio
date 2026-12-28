import Link from 'next/link';
import { Head } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { posts } from '@/lib/server/content';
import { meta } from '@/lib/site/meta';
export const generateMetadata = async () => meta({ title: 'Blog', path: '/blog', description: 'Notes on designing and sending emails, from the people who make Gr8r Email Studio.', hide: !(await posts('blog')).length });
export default async function Page() { const l = await posts('blog'); return <><Head title="Blog" lead="Notes on designing and sending emails." /><div className={wrap}>{l.length ? <ul>{l.map((p) => <li key={p.slug} className="border-t border-line"><Link href={`/blog/${p.slug}`} className="grid gap-2 py-8 md:grid-cols-[220px_1fr] md:gap-8"><time dateTime={new Date(p.liveAt).toISOString()} className="text-muted">{new Date(p.liveAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time><span><span className="block text-2xl font-semibold tracking-[-0.03em]">{p.title}</span><span className="mt-2 block max-w-[62ch] text-soft">{p.summary}</span></span></Link></li>)}</ul> : <p className="text-soft">Nothing is published yet. The <Link href="/help" className="underline underline-offset-4">help center</Link> has answers in the meantime.</p>}</div></>; }
