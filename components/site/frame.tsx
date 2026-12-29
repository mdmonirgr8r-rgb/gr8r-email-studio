import Link from 'next/link';
import { site } from '@/lib/server/site';
import { LEGAL, LEGAL_IDS } from '@/lib/site/legal';
import { Logo } from '../layout/logo';
import { AccountLinks, Look, MobileMenu } from './menu';
/** The top menu of the website. The app has its own frame, and neither shows the other one's menu. */
export const SITE_MENU = [['/features', 'Features'], ['/templates', 'Templates'], ['/pricing', 'Pricing'], ['/help', 'Help']] as const;
export const wrap = 'mx-auto w-full max-w-[1320px] px-5 sm:px-8';
export function SiteHeader() {
  return <header className="sticky top-0 z-40 bg-[rgb(21_21_23/.94)] backdrop-blur-md"><div className={`${wrap} flex h-16 items-center gap-3 lg:h-18`}>
    <Link href="/?site=1" aria-label="Gr8r Email Studio, start page" className="flex shrink-0 items-center gap-2.5 rounded-md"><Logo size={28} />{/* On a small phone the name stands on two lines, so the buttons beside it keep their size. */}<span className="text-base font-medium tracking-[-0.03em] max-[399px]:text-sm max-[399px]:leading-4"><span className="max-[399px]:block">Gr8r</span> <span className="max-[399px]:block">Email Studio</span></span></Link>
    <nav aria-label="Main" className="ml-6 hidden items-center md:flex lg:ml-10">{SITE_MENU.map(([h, l]) => <Link key={h} href={h} className="rounded-md px-3 py-2 text-[15px] text-soft transition-colors hover:bg-subtle hover:text-ink">{l}</Link>)}</nav>
    <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2"><Look /><AccountLinks /><MobileMenu links={SITE_MENU} /></div></div></header>;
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
  return <footer className="mt-16 sm:mt-24"><div className={`${wrap} grid grid-cols-2 gap-10 pt-4 pb-20 sm:grid-cols-[1.6fr_repeat(4,1fr)]`}><div className="max-sm:col-span-2"><Logo size={32} /><p className="mt-4 max-w-[26ch] text-sm leading-6 text-muted">Made by Gr8r Studio, for people who send emails and care how they look.</p></div>
    {cols(market).map(([t, l]) => <nav key={t} aria-label={t}><h2 className="text-sm font-medium">{t}</h2><ul className="mt-3 grid gap-1">{l.map(([h, n]) => <li key={h}><Link href={h} className="inline-flex min-h-7 items-center text-sm text-muted hover:text-ink">{n}</Link></li>)}</ul></nav>)}</div></footer>;
}
