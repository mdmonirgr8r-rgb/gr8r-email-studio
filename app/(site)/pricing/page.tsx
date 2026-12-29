import { Compare, Faq, Head, Plans, Sheet } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { site } from '@/lib/server/site';
import { PRICES } from '@/lib/plans';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'Pricing', path: '/pricing', image: 'pricing', description: 'The editor is free, with 30 templates and HTML export. Pro adds every template, every export format, campaigns and more room.' });
const ASK: [string, string][] = [['What happens to my emails when I stop paying?', 'They stay. You go back to the limits of Free, and you can still open and export everything you made.'], ['Do I need a card for Free?', 'No. Free has no end date and asks for no card.'], ['Do templates of other creators come with Pro?', 'No. Pro has every template that Gr8r Studio makes. Creators set their own prices, and you pay for each of theirs once.']];
export default async function Page() { const s = await site().catch(() => null); return <><Head title="Free to design. Pro to send." lead="Everything you need to make an email costs nothing. Pay when you work with clients, campaigns or a team." /><div className={wrap}><h2 className="sr-only">Plans</h2><Plans prices={s?.prices ?? PRICES} selling={s?.selling ?? false} teamSelling={s?.sellingTeam ?? false} year={s?.offer.year ?? 0} team /><section className="mt-24" aria-labelledby="s-cmp"><h2 id="s-cmp" className="site-h2 mb-8">Side by side</h2><Compare /></section></div><Sheet className="mt-24 sm:mt-32"><Faq list={ASK} /></Sheet></>; }
