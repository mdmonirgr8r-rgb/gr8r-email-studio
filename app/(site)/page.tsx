import Link from 'next/link';
import { Canvas, Checks, Collage, Export, Flow, Glass, Hero, Layers, Library, Platforms, Prompt, Steps } from '@/components/site/home';
import { Closing, Faq, Plans } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { Paper } from '@/components/site/paper';
import { content } from '@/lib/server/content';
import { site } from '@/lib/server/site';
import { meta } from '@/lib/site/meta';
import { PRICES } from '@/lib/plans';
export const metadata = meta({ title: 'Gr8r Email Studio: design emails that hold up in Outlook too', bare: true, path: '/', description: 'A visual email editor with 50 designed templates. See how Gmail, Apple Mail and Outlook show your email before anyone gets it. Free to start, no account needed.' });
export default async function Page() {
  const [c, s] = await Promise.all([content(), site().catch(() => null)]), hidden = s?.hidden ?? [];
  return <><Hero title={c.home.title} lead={c.home.lead} /><Steps /><Collage hidden={hidden} /><Glass /><Checks /><Layers /><Canvas /><Export /><Platforms /><Prompt ours={!!s?.ai} /><Flow /><Library hidden={hidden} />
    <section className="band" aria-labelledby="s-p"><Paper cells={[['hatch', -5, 0], ['lit', 4, 1], ['fine', 4, 3]]} /><div className={`${wrap} pt-20 pb-14 text-center sm:pt-28 sm:pb-20`}><h2 id="s-p" className="site-h2">Free <span className="dim">until you need more</span></h2><p className="site-lead mx-auto mt-5">The editor costs nothing. <Link href="/pricing" className="text-ink underline underline-offset-4">Compare the plans</Link> when you work with clients, campaigns or a team.</p></div><div className="rail border-t border-line"><Plans prices={s?.prices ?? PRICES} selling={s?.selling ?? false} team teamSelling={s?.sellingTeam ?? false} year={s?.offer.year ?? 0} /></div></section>
    <Faq list={c.faq} /><Closing /></>;
}
