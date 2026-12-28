import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CategoryNav, Cards, Closing, Head } from '@/components/site/pages';
import { UseTemplate } from '@/components/site/menu';
import { wrap } from '@/components/site/frame';
import { site } from '@/lib/server/site';
import { facets } from '@/lib/email/templates/facets';
import { preview, TEMPLATE_META } from '@/lib/email/templates/meta';
import { CATEGORY_NOTES, categoryBy, slugOf } from '@/lib/site/content';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
/** One address for each category and one for each template. */
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params, c = categoryBy(slug), t = TEMPLATE_META.find((x) => x.id === slug); if (c) return meta({ title: CATEGORY_NOTES[c][0], description: CATEGORY_NOTES[c][1], path: `/templates/${slug}`, image: slug });
  return t ? meta({ title: `${t.name}, an email template`, description: `${t.note} ${t.pro ? 'Part of Pro.' : 'Free.'} Edit it in the browser and export HTML that works in Gmail, Apple Mail and Outlook.`, path: `/templates/${slug}`, image: slug }) : { title: 'Page not found' };
}
export default async function Page({ params }: P) {
  const { slug } = await params, hidden = await site().then((s) => s.hidden, () => [] as string[]), c = categoryBy(slug);
  if (c) return <><Head title={CATEGORY_NOTES[c][0]} lead={CATEGORY_NOTES[c][1]} /><CategoryNav at={c} hidden={hidden} /><div className={wrap}><Cards list={TEMPLATE_META.filter((t) => t.category === c)} hidden={hidden} /></div><Closing /></>;
  const t = TEMPLATE_META.find((x) => x.id === slug); if (!t || hidden.includes(t.id)) notFound(); const f = facets(t), like = TEMPLATE_META.filter((x) => x.category === t.category && x.id !== t.id && !hidden.includes(x.id)).slice(0, 4);
  const facts: [string, React.ReactNode][] = [['Category', <Link key="c" href={`/templates/${slugOf(t.category)}`} className="underline underline-offset-4">{t.category}</Link>], ['Good for', f.industry], ['Layout', f.layout], ['Style', f.style], ['Works with', 'Every platform that takes HTML']];
  return <><div className={`${wrap} pt-8 sm:pt-12`}><nav aria-label="You are here" className="text-[15px] text-muted"><Link href="/templates" className="hover:text-ink">Templates</Link><span aria-hidden className="mx-2">/</span><Link href={`/templates/${slugOf(t.category)}`} className="hover:text-ink">{t.category}</Link></nav>
    <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-14"><div className="grid grid-cols-[1fr] items-start gap-6 rounded-3xl p-5 sm:grid-cols-[1fr_30%] sm:p-9 max-lg:order-2" style={{ background: t.bg === '#ffffff' ? '#f3f3f4' : t.bg }}><img src={preview(t.id)} alt={`${t.name} on a desktop. ${t.note}`} width={840} height={1500} className="w-full rounded-lg shadow-[0_0_0_1px_rgb(24_24_27/.08)]" style={{ height: 'auto' }} /><img src={preview(t.id, true)} alt={`${t.name} on a phone`} width={450} height={1800} className="w-full rounded-2xl shadow-[0_0_0_1px_rgb(24_24_27/.08)] max-sm:hidden" style={{ height: 'auto' }} /></div>
      <div className="lg:sticky lg:top-24 lg:self-start"><h1 className="site-h2">{t.name}</h1><p className="mt-4 text-lg text-soft">{t.note}</p><p className="mt-4 text-[15px]">{t.pro ? <>Part of <Link href="/pricing" className="underline underline-offset-4">Pro</Link></> : 'Free'}</p><div className="mt-6"><UseTemplate id={t.id} pro={t.pro} /></div>
        <dl className="mt-9 border-t border-line text-[15px]">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-6 border-b border-line py-3"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl><p className="mt-5 text-sm text-muted">What you may do with it is in the <Link href="/template-license" className="underline underline-offset-4">template license</Link>.</p></div></div></div>
    {like.length > 0 && <section className={`${wrap} mt-24`} aria-labelledby="s-like"><h2 id="s-like" className="site-h2 mb-10">More of this kind</h2><Cards list={like} hidden={[]} /></section>}</>;
}
