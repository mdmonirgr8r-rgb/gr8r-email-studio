import { ContactForm } from '@/components/site/contact';
import { Head } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { content } from '@/lib/server/content';
import { realUser } from '@/lib/server/auth';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'Contact', path: '/contact', description: 'Write to the people who make Gr8r Email Studio. Help with an email, a plan, the marketplace or your data.' });
export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) { const { topic } = await searchParams, [c, u] = await Promise.all([content(), realUser().catch(() => null)]); return <><Head title="Write to us" lead="Your message goes straight to the people who make this." /><div className={`${wrap} grid gap-12 lg:grid-cols-[1fr_300px]`}><div className="relative max-w-[640px] overflow-hidden p-1 -m-1"><ContactForm topic={topic} name={u?.name} email={u?.email.endsWith('.gr8r.invalid') ? '' : u?.email} /></div><aside className="text-[15px] text-soft"><h2 className="site-h3">Before you write</h2><p className="mt-2">The <a href="/help" className="underline underline-offset-4">help center</a> answers the most common questions.</p>{c.support && <><h2 className="site-h3 mt-8">By email</h2><p className="mt-2"><a href={`mailto:${c.support}`} className="underline underline-offset-4">{c.support}</a></p></>}</aside></div></>; }
