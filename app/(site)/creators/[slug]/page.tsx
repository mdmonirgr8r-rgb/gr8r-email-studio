import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { OfferGrid } from '@/components/market/public';
import { wrap } from '@/components/site/frame';
import { creatorBy } from '@/lib/server/creators';
import { site } from '@/lib/server/site';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
/** The public page of somebody who sells templates. */
const read = async (p: P) => { const { slug } = await p.params, s = await site().catch(() => null); return s?.flags.market ? creatorBy(slug) : null; };
export async function generateMetadata(p: P): Promise<Metadata> { const c = await read(p); return c ? meta({ title: `Email templates by ${c.name}`, description: c.about || `Email templates by ${c.name}, to edit in the browser.`, path: `/creators/${(await p.params).slug}`, image: 'templates', hide: !c.templates.length }) : { title: 'Page not found' }; }
export default async function Page(p: P) {
  const c = await read(p); if (!c) notFound(); const host = c.site ? new URL(c.site).host.replace(/^www\./, '') : '';
  return <div className={`${wrap} pt-12 sm:pt-16`}><header className="flex flex-wrap items-start gap-6">{c.picture ? <img src={c.picture} alt="" width={96} height={96} className="h-24 w-24 rounded-full object-cover" /> : <span aria-hidden className="grid h-24 w-24 place-items-center rounded-full bg-accent-soft text-4xl font-semibold text-accent-deep">{c.name.slice(0, 1).toUpperCase()}</span>}<div className="min-w-0 flex-1 basis-[300px]"><h1 className="site-h1 small">{c.name}</h1>{c.about && <p className="mt-4 max-w-[60ch] text-lg whitespace-pre-line text-soft">{c.about}</p>}{host && <p className="mt-3 text-[15px]"><a href={c.site} rel="nofollow ugc noopener noreferrer" target="_blank" className="underline underline-offset-4">{host}</a></p>}</div></header>
    <h2 className="site-h3 mt-14 mb-7">{c.templates.length === 1 ? 'One template' : c.templates.length ? `${c.templates.length} templates` : 'No templates yet'}</h2>{c.templates.length ? <OfferGrid list={c.templates} /> : <p className="text-muted">Look at <Link href="/templates" className="underline underline-offset-4">all templates</Link>.</p>}</div>;
}
