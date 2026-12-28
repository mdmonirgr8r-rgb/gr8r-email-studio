import { Head } from '@/components/site/pages';
import { Prose } from '@/components/site/text';
import { wrap } from '@/components/site/frame';
import { posts } from '@/lib/server/content';
import { meta } from '@/lib/site/meta';
export const generateMetadata = async () => meta({ title: 'What is new', path: '/changelog', description: 'New features and fixes in Gr8r Email Studio, newest first.', hide: !(await posts('changelog')).length });
export default async function Page() { const l = await posts('changelog'); return <><Head title="What is new" lead="Changes that you can see, newest first." /><div className={wrap}>{l.length ? l.map((p) => <article key={p.slug} id={p.slug} className="grid gap-3 border-t border-line py-10 md:grid-cols-[220px_1fr] md:gap-8"><time dateTime={new Date(p.liveAt).toISOString()} className="text-muted">{new Date(p.liveAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time><div><h2 className="text-2xl font-semibold tracking-[-0.03em]">{p.title}</h2><Prose text={p.body || p.summary} className="mt-3" /></div></article>) : <p className="text-soft">The first entry is still to come.</p>}</div></>; }
