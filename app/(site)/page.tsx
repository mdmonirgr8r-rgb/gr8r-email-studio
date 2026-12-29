import Link from 'next/link';
import { Around, Hero, Rail, Work } from '@/components/site/home';
import { Closing, Faq, Plans, Sheet } from '@/components/site/pages';
import { content } from '@/lib/server/content';
import { site } from '@/lib/server/site';
import { meta } from '@/lib/site/meta';
import { PRICES } from '@/lib/plans';
export const metadata = meta({ title: 'Gr8r Email Studio: design emails that hold up in Outlook too', bare: true, path: '/', description: 'A visual email editor with 50 designed templates. See how Gmail, Apple Mail and Outlook show your email before anyone gets it. Free to start, no account needed.' });
export default async function Page() {
  const [c, s] = await Promise.all([content(), site().catch(() => null)]), hidden = s?.hidden ?? [];
  return <><Hero title={c.home.title} lead={c.home.lead} /><Work /><Rail hidden={hidden} /><Around ours={!!s?.ai} />
    <Sheet><section aria-labelledby="s-p"><div className="mb-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-5"><h2 id="s-p" className="site-h2 max-w-[13ch]">Free until you need more</h2><p className="max-w-[44ch] text-lg text-muted">The editor costs nothing. <Link href="/pricing" className="text-ink underline underline-offset-4">Compare the plans</Link> when you work with clients, campaigns or a team.</p></div><Plans prices={s?.prices ?? PRICES} selling={s?.selling ?? false} team teamSelling={s?.sellingTeam ?? false} year={s?.offer.year ?? 0} /></section>
      <div className="mt-20 sm:mt-28"><Faq list={c.faq} /></div></Sheet>
    <Closing tight /></>;
}
