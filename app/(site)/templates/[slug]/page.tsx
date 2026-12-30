import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Band, Title } from '@/components/site/bands';
import { Edge } from '@/components/site/edge';
import { Closing } from '@/components/site/pages';
import { kindPath, Look, OneKind, OneTemplate } from '@/components/site/parts/library';
import { OfferGrid, OfferLook } from '@/components/market/public';
import { LICENSES, money } from '@/lib/market';
import { worksIn } from '@/lib/email/works';
import { countView, creatorBy, offerBy } from '@/lib/server/creators';
import { docOf } from '@/lib/server/market';
import { headers } from 'next/headers';
import { site } from '@/lib/server/site';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
import { CATEGORY_NOTES, categoryBy } from '@/lib/site/content';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
/** A template of a creator, while the marketplace is open. */
const made = async (slug: string) => ((await site().catch(() => null))?.flags.market ? offerBy(slug) : null);
/** One address for each category and one for each template. */
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params, c = categoryBy(slug), t = TEMPLATE_META.find((x) => x.id === slug); if (c) return meta({ title: CATEGORY_NOTES[c][0], description: CATEGORY_NOTES[c][1], path: `/templates/${slug}`, image: slug });
  return t ? meta({ title: `${t.name}, an email template`, description: `${t.note} ${t.pro ? 'Part of Pro.' : 'Free.'} Edit it in the browser and export HTML that works in Gmail, Apple Mail and Outlook.`, path: `/templates/${slug}`, image: slug }) : made(slug).then((o) => (o ? meta({ title: `${o.name}, an email template by ${o.creator}`, description: `${o.note} ${o.price ? `${money(o.price)}, paid once.` : 'Free.'} Edit it in the browser and export HTML.`, path: `/templates/${slug}`, image: 'templates' }) : { title: 'Page not found' }));
}
export default async function Page({ params }: P) {
  const { slug } = await params, hidden = await site().then((s) => s.hidden, () => [] as string[]), c = categoryBy(slug);
  if (c) return <OneKind c={c} hidden={hidden} />;
  const t = TEMPLATE_META.find((x) => x.id === slug); if (!t) { const o = await made(slug); if (!o) notFound(); return <Made o={o} />; } if (hidden.includes(t.id)) notFound();
  return <OneTemplate t={t} hidden={hidden} />;
}
/** The public page of one template that a creator made. Buying and using it happens in the app. */
async function Made({ o }: { o: NonNullable<Awaited<ReturnType<typeof made>>> }) {
  await countView(o.id, (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? ''); const [works, c, s] = await Promise.all([docOf(o.versionId).then(worksIn), creatorBy(o.creatorSlug ?? ''), site()]), more = (c?.templates ?? []).filter((t) => t.id !== o.id).slice(0, 4), by = o.creatorSlug ? <Link href={`/creators/${o.creatorSlug}`} className="underline underline-offset-4">{o.creator}</Link> : o.creator;
  const facts: [string, React.ReactNode][] = [['Made by', by], ['Kind', <Link key="c" href={kindPath(o.category)} className="underline underline-offset-4">{o.category}</Link>], ['License', LICENSES[o.license].name], ['Version', o.version], ...(o.stars ? [['Rating', `${o.stars} of 5, from ${o.ratings} ${o.ratings === 1 ? 'person' : 'people'}`] as [string, string]] : []), ['Looks the same in', works.filter((w) => w.ok).map((w) => w.name).join(', ') || 'See the notes in the app']];
  return <><Look up={[['/templates', 'Templates'], [kindPath(o.category), o.category]]} title={o.name} note={o.note} plan={<>{o.price ? `${money(o.price)}, paid once` : 'Free'}{o.ai ? '. Made with AI' : ''}</>} facts={facts} end={<>{LICENSES[o.license].note} The full text is the <Link href="/template-license" className="underline underline-offset-4">template license</Link>.</>} art={<Edge><OfferLook id={o.id} name={o.name} /></Edge>}><Link href={`/market/${o.id}`} prefetch={false} className="btn btn-dark">{!o.price ? 'Use this template' : s.buying ? 'Get this template' : 'Look at it closely'}</Link>{!!o.price && !s.buying && <p className="site-p mt-3 max-w-[36ch]">Paid templates cannot be bought yet. You can look at it already.</p>}</Look>
    {more.length > 0 && <Band id="s-more"><Title id="s-more" a="More" b={`by ${o.creator}`} /><div className="rail border-t border-line px-[var(--gut)] py-10"><OfferGrid list={more} /></div></Band>}<Closing /></>;
}
