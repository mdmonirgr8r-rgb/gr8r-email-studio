import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { OfferGrid } from '@/components/market/public';
import { Band, More, Top } from '@/components/site/bands';
import { creatorBy } from '@/lib/server/creators';
import { site } from '@/lib/server/site';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
/** The public page of somebody who sells templates. */
const read = async (p: P) => { const { slug } = await p.params, s = await site().catch(() => null); return s?.flags.market ? creatorBy(slug) : null; };
export async function generateMetadata(p: P): Promise<Metadata> { const c = await read(p); return c ? meta({ title: `Email templates by ${c.name}`, description: c.about || `Email templates by ${c.name}, to edit in the browser.`, path: `/creators/${(await p.params).slug}`, image: 'templates', hide: !c.templates.length }) : { title: 'Page not found' }; }
export default async function Page(p: P) {
  const c = await read(p); if (!c) notFound(); const host = c.site ? new URL(c.site).host.replace(/^www\./, '') : '', n = c.templates.length;
  return <><Top up={[['/templates', 'Templates']]} title={[c.name]} cells={[['fine', -5, 0], ['lit', 4, 0]]} lead={host && <a href={c.site} rel="nofollow ugc noopener noreferrer" target="_blank" className="text-ink underline underline-offset-4">{host}</a>} side={<div className="flex items-end gap-6">{c.picture ? <img src={c.picture} alt="" width={128} height={128} className="h-32 w-32 border border-line-strong object-cover" /> : <span aria-hidden className="grid h-32 w-32 place-items-center border border-line-strong bg-accent-soft text-5xl font-medium text-accent-deep">{c.name.slice(0, 1).toUpperCase()}</span>}{c.about && <p className="site-lead whitespace-pre-line">{c.about}</p>}</div>} />
    <Band id="s-made" cells={[['hatch', 4, 0], ['fine', -5, 1]]}><h2 id="s-made" className="rail site-h2 px-[var(--gut)] pt-16 pb-10">{n === 1 ? 'One template' : n ? `${n} templates` : 'No templates yet'}</h2><div className="rail border-t border-line px-[var(--gut)] py-10">{n ? <OfferGrid list={c.templates} /> : <p className="site-lead">This page fills up as soon as the first one has passed the review. Until then, look at <Link href="/templates" className="text-ink underline underline-offset-4">all templates</Link>.</p>}</div></Band>
    <More paths={['/templates', '/template-license', '/sell/rules', '/sell']} title={['Good', 'to know']} /></>;
}
