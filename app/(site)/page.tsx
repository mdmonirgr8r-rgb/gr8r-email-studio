import Link from 'next/link';
import { Canvas, Collage, Export, Glass, Hero, Platforms, Prompt, Steps, Wall, Work } from '@/components/site/home';
import { Closing, Faq, Plans } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { content } from '@/lib/server/content';
import { site } from '@/lib/server/site';
import { meta } from '@/lib/site/meta';
import { PRICES } from '@/lib/plans';
export const metadata = meta({ title: 'Gr8r Email Studio: design emails that hold up in Outlook too', bare: true, path: '/', description: 'A visual email editor with 50 designed templates. See how Gmail, Apple Mail and Outlook show your email before anyone gets it. Free to start, no account needed.' });
export default async function Page() {
  const [c, s] = await Promise.all([content(), site().catch(() => null)]), hidden = s?.hidden ?? [];
  return <><Hero title={c.home.title} lead={c.home.lead} /><Work /><Collage hidden={hidden} /><Glass /><Export /><Platforms /><Steps /><Wall hidden={hidden} /><Canvas /><Prompt ours={!!s?.ai} />
    <section className={`${wrap} py-16 sm:py-32`} aria-labelledby="s-p"><div className="mb-14 text-center"><h2 id="s-p" className="site-h2">Free until you need more</h2><p className="site-lead mx-auto mt-5">The editor costs nothing. <Link href="/pricing" className="text-ink underline underline-offset-4">Compare the plans</Link> when you work with clients, campaigns or a team.</p></div><Plans prices={s?.prices ?? PRICES} selling={s?.selling ?? false} team teamSelling={s?.sellingTeam ?? false} year={s?.offer.year ?? 0} /></section>
    <Faq list={c.faq} /><Closing /></>;
}
