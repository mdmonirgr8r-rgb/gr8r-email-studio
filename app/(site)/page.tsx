import Link from 'next/link';
import { Closing, Cards, Desk, Faq, MailApps, Plans, SIX } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { content } from '@/lib/server/content';
import { site } from '@/lib/server/site';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
import { meta } from '@/lib/site/meta';
import { PRICES } from '@/lib/plans';
export const metadata = meta({ title: 'Gr8r Email Studio: design emails that hold up in Outlook too', bare: true, path: '/', description: 'A visual email editor with 50 designed templates. See how Gmail, Apple Mail and Outlook show your email before anyone gets it. Free to start, no account needed.' });
const MORE = ['minimal-welcome', 'magazine', 'new-collection', 'seasonal-sale', 'usage-report', 'case-study', 'order-confirmation', 'feature-release'];
export default async function Page() {
  const [c, s] = await Promise.all([content(), site().catch(() => null)]), hidden = s?.hidden ?? [];
  return <>
    <section className={`${wrap} pt-14 pb-12 sm:pt-20 sm:pb-16`}><h1 className="site-h1 max-w-[13ch]">{c.home.title}</h1><div className="mt-7 flex flex-wrap items-end justify-between gap-7"><p className="site-lead">{c.home.lead}</p><div className="flex flex-wrap gap-3"><Link href="/app?new" className="btn btn-dark !h-12 !px-6 !text-base">Start free</Link><Link href="/templates" className="btn btn-line !h-12 !px-6 !text-base">See all templates</Link></div></div></section>
    <Desk ids={SIX.filter((id) => !hidden.includes(id))} />
    <section className={`${wrap} pt-24 sm:pt-32`} aria-labelledby="s-ed"><h2 id="s-ed" className="site-h2 max-w-[18ch]">Click a text and type. Both screens change.</h2><p className="site-lead mt-4">Desktop and phone stand side by side while you work, so nothing on a small screen comes as a surprise.</p>
      <img src="/site/editor.webp" alt="The editor with the layers on the left, one email on a desktop and a phone in the middle, and the settings on the right" width={1440} height={900} loading="lazy" className="site-shot mt-10" style={{ height: 'auto' }} /></section>
    <MailApps />
    <section className={`${wrap} mt-24 sm:mt-32`} aria-labelledby="s-t"><div className="mb-10 flex flex-wrap items-end justify-between gap-5"><h2 id="s-t" className="site-h2 max-w-[16ch]">{TEMPLATE_META.length} designs, drawn for real emails</h2><Link href="/templates" className="btn btn-line !h-11 !px-5 !text-[15px]">See all templates</Link></div><Cards list={MORE.map((id) => TEMPLATE_META.find((t) => t.id === id)!)} hidden={hidden} /></section>
    <section className={`${wrap} mt-24 sm:mt-32`} aria-labelledby="s-p"><div className="mb-10 flex flex-wrap items-end justify-between gap-5"><h2 id="s-p" className="site-h2 max-w-[16ch]">Free until you need more</h2><Link href="/pricing" className="btn btn-line !h-11 !px-5 !text-[15px]">Compare the plans</Link></div><Plans prices={s?.prices ?? PRICES} selling={s?.selling ?? false} /></section>
    <Faq list={c.faq} />
    <Closing /></>;
}
