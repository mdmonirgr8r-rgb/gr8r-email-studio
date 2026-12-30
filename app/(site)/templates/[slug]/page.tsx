import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CategoryNav, Cards, Closing, Head } from '@/components/site/pages';
import { Edge } from '@/components/site/edge';
import { UseTemplate } from '@/components/site/menu';
import { OfferGrid, OfferLook } from '@/components/market/public';
import { LICENSES, money } from '@/lib/market';
import { worksIn } from '@/lib/email/works';
import { countView, creatorBy, offerBy } from '@/lib/server/creators';
import { docOf } from '@/lib/server/market';
import { headers } from 'next/headers';
import { wrap } from '@/components/site/frame';
import { site } from '@/lib/server/site';
import { facets } from '@/lib/email/templates/facets';
import { preview, TEMPLATE_META } from '@/lib/email/templates/meta';
import { CATEGORY_NOTES, categoryBy, slugOf } from '@/lib/site/content';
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
  if (c) return <><Head title={CATEGORY_NOTES[c][0]} lead={CATEGORY_NOTES[c][1]} /><CategoryNav at={c} hidden={hidden} /><div className={wrap}><Cards list={TEMPLATE_META.filter((t) => t.category === c)} hidden={hidden} /></div><Closing /></>;
  const t = TEMPLATE_META.find((x) => x.id === slug); if (!t) { const o = await made(slug); if (!o) notFound(); return <Made o={o} />; } if (hidden.includes(t.id)) notFound(); const f = facets(t), like = TEMPLATE_META.filter((x) => x.category === t.category && x.id !== t.id && !hidden.includes(x.id)).slice(0, 4);
  const facts: [string, React.ReactNode][] = [['Category', <Link key="c" href={`/templates/${slugOf(t.category)}`} className="underline underline-offset-4">{t.category}</Link>], ['Good for', f.industry], ['Layout', f.layout], ['Style', f.style], ['Works with', 'Every platform that takes HTML']];
  return <><div className={`${wrap} pt-8 sm:pt-12`}><nav aria-label="You are here" className="text-[15px] text-muted"><Link href="/templates" className="hover:text-ink">Templates</Link><span aria-hidden className="mx-2">/</span><Link href={`/templates/${slugOf(t.category)}`} className="hover:text-ink">{t.category}</Link></nav>
    <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-14"><Edge className="self-start max-lg:order-2"><div className="grid grid-cols-[1fr] items-start gap-6 rounded-[var(--in)] p-5 sm:grid-cols-[1fr_30%] sm:p-9" style={{ background: t.bg === '#ffffff' ? '#f3f3f4' : t.bg }}><img src={preview(t.id)} alt={`${t.name} on a desktop. ${t.note}`} width={840} height={1500} className="w-full rounded-lg shadow-[0_0_0_1px_rgb(255_255_255/.1)]" style={{ height: 'auto' }} /><img src={preview(t.id, true)} alt={`${t.name} on a phone`} width={450} height={1800} className="w-full rounded-[14px] shadow-[0_0_0_1px_rgb(255_255_255/.1)] max-sm:hidden" style={{ height: 'auto' }} /></div></Edge>
      <div className="lg:sticky lg:top-24 lg:self-start"><h1 className="site-h2">{t.name}</h1><p className="mt-4 text-lg text-soft">{t.note}</p><p className="mt-4 text-[15px]">{t.pro ? <>Part of <Link href="/pricing" className="underline underline-offset-4">Pro</Link></> : 'Free'}</p><div className="mt-6"><UseTemplate id={t.id} pro={t.pro} /></div>
        <dl className="mt-9 border-t border-line text-[15px]">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-6 border-b border-line py-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl><p className="mt-5 text-sm text-muted">What you may do with it is in the <Link href="/template-license" className="underline underline-offset-4">template license</Link>.</p></div></div></div>
    {like.length > 0 && <section className={`${wrap} mt-24`} aria-labelledby="s-like"><h2 id="s-like" className="site-h2 mb-10">More of this kind</h2><Cards list={like} hidden={[]} /></section>}</>;
}
/** The public page of one template that a creator made. Buying and using it happens in the app. */
async function Made({ o }: { o: NonNullable<Awaited<ReturnType<typeof made>>> }) {
  await countView(o.id, (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? ''); const [works, c, s] = await Promise.all([docOf(o.versionId).then(worksIn), creatorBy(o.creatorSlug ?? ''), site()]), more = (c?.templates ?? []).filter((t) => t.id !== o.id).slice(0, 4), by = o.creatorSlug ? <Link href={`/creators/${o.creatorSlug}`} className="underline underline-offset-4">{o.creator}</Link> : o.creator;
  const facts: [string, React.ReactNode][] = [['Made by', by], ['Category', <Link key="c" href={`/templates/${slugOf(o.category as (typeof TEMPLATE_META)[number]['category'])}`} className="underline underline-offset-4">{o.category}</Link>], ['License', LICENSES[o.license].name], ['Version', o.version], ...(o.stars ? [['Rating', `${o.stars} of 5, from ${o.ratings} ${o.ratings === 1 ? 'person' : 'people'}`] as [string, string]] : []), ['Looks the same in', works.filter((w) => w.ok).map((w) => w.name).join(', ') || 'See the notes in the app']];
  return <><div className={`${wrap} pt-8 sm:pt-12`}><nav aria-label="You are here" className="text-[15px] text-muted"><Link href="/templates" className="hover:text-ink">Templates</Link><span aria-hidden className="mx-2">/</span><Link href={`/templates/${slugOf(o.category as (typeof TEMPLATE_META)[number]['category'])}`} className="hover:text-ink">{o.category}</Link></nav>
    <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14"><Edge className="self-start max-lg:order-2"><OfferLook id={o.id} name={o.name} /></Edge>
      <div className="lg:sticky lg:top-24 lg:self-start"><h1 className="site-h2">{o.name}</h1><p className="mt-4 text-lg text-soft">{o.note}</p><p className="mt-4 text-[15px]">{o.price ? `${money(o.price)}, paid once` : 'Free'}{o.ai ? '. Made with AI' : ''}</p><div className="mt-6"><Link href={`/market/${o.id}`} prefetch={false} className="btn btn-dark !h-11 !px-5 !text-[15px]">{!o.price ? 'Use this template' : s.buying ? 'Get this template' : 'Look at it closely'}</Link>{!!o.price && !s.buying && <p className="mt-3 max-w-[36ch] text-sm text-muted">Paid templates cannot be bought yet. You can look at it already.</p>}</div>
        <dl className="mt-9 border-t border-line text-[15px]">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-6 border-b border-line py-3"><dt className="shrink-0 text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl><p className="mt-5 text-sm text-muted">{LICENSES[o.license].note} The full text is the <Link href="/template-license" className="underline underline-offset-4">template license</Link>.</p></div></div></div>
    {more.length > 0 && <section className={`${wrap} mt-24`} aria-labelledby="s-more"><h2 id="s-more" className="site-h2 mb-10">More by {o.creator}</h2><OfferGrid list={more} /></section>}</>;
}
