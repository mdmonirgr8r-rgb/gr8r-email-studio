import Link from 'next/link';
import { Head } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { CREATOR_SHARE, HOLD_DAYS, MIN_PRICE, money, PER_DAY } from '@/lib/market';
import { site } from '@/lib/server/site';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'Rules for creators', path: '/sell/rules', image: 'sell', description: 'What every template is checked for before it goes live in the Gr8r Email Studio marketplace, and what the money rules are.' });
/** What the software and the reviewers check, in plain words. The binding text is the creator agreement. */
const CHECKS: [string, string][] = [['Phones', 'Text is at least 12 px, no long word breaks out of a headline, and columns do not become too narrow.'], ['Contrast', 'Text and buttons are easy to read on their background, in light and in dark.'], ['Pictures', 'Every picture has a description, or is marked as decoration.'], ['Unsubscribe link', 'A marketing email has one.'], ['Size', 'The HTML stays below the 102 KB at which Gmail cuts an email off.'], ['Fonts', 'Every font has a fallback for mail apps that do not load it.'], ['Links', 'Every link opens, or is an example address that the buyer replaces.'], ['Honest text', 'No invented reviews, no made up numbers, no lorem ipsum. Write “Customer name”, not a person who does not exist.'], ['Original', 'It is not a copy of a template that is already here.']];
export default async function Page() {
  const s = await site().catch(() => null), pct = Math.round((s?.share ?? CREATOR_SHARE) * 100), least = s?.least ?? MIN_PRICE, hold = s?.hold ?? HOLD_DAYS;
  const group = (id: string, title: string, l: React.ReactNode[]) => <section aria-labelledby={id} className="border-t border-line-strong pt-6 md:grid md:grid-cols-[1fr_2fr] md:gap-8"><h2 id={id} className="site-h3">{title}</h2><ul className="mt-4 grid gap-4 text-lg md:mt-0">{l.map((x, i) => <li key={i} className="max-w-[62ch] text-soft">{x}</li>)}</ul></section>;
  return <><Head title="Rules for creators" lead="What we check, what you confirm and how the money works. Nothing here is a surprise after you sent something." /><div className={`${wrap} grid gap-14`}>
    {group('r-own', 'What is yours to sell', ['The design is your own work, or you have the right to sell it.', 'The pictures and fonts in it may be sold as part of a template. Free ones are fine when their license allows it.', 'No names, logos or products of other companies.', 'If you made it with AI, say so. The page of the template shows it.'])}
    {group('r-check', 'What the checks look at', CHECKS.map(([n, t]) => <><b className="font-semibold text-ink">{n}.</b> {t}</>))}
    {group('r-person', 'What a person looks at', ['Whether somebody else can really use it: clear sections, sensible sample text and places marked for the buyer to change.', 'Whether the name, the description and the price fit what is inside.', 'You get a yes, or a list of what to change. You can answer the reviewer and send it again.', `You can submit ${PER_DAY} times in 24 hours.`])}
    {group('r-copy', 'What we change in your copy', ['Your links, email addresses, phone numbers and sender are replaced with examples before anybody gets the template. Your own email stays as it is.'])}
    {group('r-money', 'Money', [`You keep ${pct} percent of each sale. A template is free or costs at least ${money(least)}.`, `A sale waits ${hold} days before it can be paid out, so that a refund can still come out of it.`, 'When a buyer gets their money back, your share of that sale goes back too.', 'You can retire a template at any time. People who have it keep it.'])}
    <p className="text-[15px] text-muted">The binding text is the <Link href="/creator-agreement" className="underline underline-offset-4">creator agreement</Link>. <Link href="/sell" className="underline underline-offset-4">Back to selling templates</Link></p></div></>;
}
