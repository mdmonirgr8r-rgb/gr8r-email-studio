import Link from 'next/link';
import { site } from '@/lib/server/site';
import { LEGAL, LEGAL_IDS } from '@/lib/site/legal';
import { Credit, Logo, NAME } from '../layout/logo';
import { SENDERS } from '@/lib/email/connect';
import { Dots } from './dots';
import { AccountLinks, Look, MobileMenu } from './menu';
import { Sign } from './signs';
/** The top menu of the website. The app has its own frame, and neither shows the other one's menu. */
export const SITE_MENU = [['/features', 'Features'], ['/templates', 'Templates'], ['/pricing', 'Pricing'], ['/help', 'Help']] as const;
/** The space between the two rails of the page, with room at both sides. */
export const wrap = 'wrap';
export function SiteHeader() {
  return <header className="site-head sticky top-0 z-40 border-b border-line bg-[rgb(12_12_12/.93)] backdrop-blur-md"><div className="rail flex h-16 items-stretch border-x border-line pr-3 pl-[var(--gut)] max-[399px]:pr-0 sm:pr-[var(--gut)]">
    <Link href="/?site=1" aria-label={`${NAME}, start page`} className="flex shrink-0 items-center gap-2.5 self-center lg:flex-1"><Logo size={28} /><span className="text-[17px] font-medium tracking-[-0.035em]">{NAME}</span></Link>
    <nav aria-label="Main" className="ml-8 hidden items-center gap-1 md:flex lg:ml-0">{SITE_MENU.map(([h, l]) => <Link key={h} href={h} className="px-3 py-2 text-sm text-soft transition-colors hover:text-ink">{l}</Link>)}</nav>
    <div className="ml-auto flex shrink-0 items-center justify-end gap-1 lg:ml-0 lg:flex-1"><Look /><AccountLinks /><MobileMenu links={SITE_MENU} /></div></div></header>;
}
/** Everything about selling templates waits for the switch of the marketplace. */
const cols = (market: boolean): [string, [string, string][]][] => [
  ['Product', [['/features', 'Features'], ['/templates', 'Templates'], ['/pricing', 'Pricing'], ['/changelog', 'What is new'], ['/status', 'Status']]],
  ['Learn', [['/help', 'Help center'], ['/blog', 'Blog'], ['/contact', 'Contact']]],
  ['Company', [['/about', 'About'], ...(market ? [['/sell', 'Sell your templates'] as [string, string]] : [])]],
  ['Legal', LEGAL_IDS.filter((k) => k !== 'creators' || market).map((k) => [LEGAL[k].path, LEGAL[k].name] as [string, string])],
];
export async function SiteFooter() {
  const market = await site().then((s) => s.flags.market, () => false);
  return <footer className="band"><div className="rail"><div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 px-[var(--gut)] py-8"><div><h2 className="site-p">Hands emails over to</h2><ul className="mt-3 flex flex-wrap gap-2">{SENDERS.map((s) => <li key={s.id} title={s.name} className="grid h-10 w-10 place-items-center border border-line bg-raised text-soft"><Sign id={s.id} size={18} /><span className="sr-only">{s.name}</span></li>)}</ul></div><Link href="/app?new" className="btn btn-dark">Start free</Link></div>
    <div className="grid border-t border-line sm:grid-cols-4 lg:grid-cols-[4fr_repeat(4,3fr)]"><div className="cell max-lg:sm:col-span-4 max-lg:border-b max-lg:border-line"><span className="flex items-center gap-2.5"><Logo size={32} /><span className="text-[19px] font-medium tracking-[-0.035em]">{NAME}</span></span><p className="site-p mt-4 max-w-[30ch]">Email templates, an editor and a check, for people who care how their emails look.</p></div>
    {cols(market).map(([t, l]) => <nav key={t} aria-label={t} className="cell border-line max-sm:not-last:border-b sm:not-first:border-l lg:border-l"><h2 className="text-sm font-medium">{t}</h2><ul className="mt-3 grid gap-1">{l.map(([h, n]) => <li key={h}><Link href={h} className="inline-flex min-h-8 items-center site-p hover:text-ink">{n}</Link></li>)}</ul></nav>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-line px-[var(--gut)] py-4 text-sm"><Credit /><p className="text-muted">© {new Date().getFullYear()} Gr8r Studio</p></div><div className="border-t border-line"><Dots word="Letterplate" /></div></div></footer>;
}
