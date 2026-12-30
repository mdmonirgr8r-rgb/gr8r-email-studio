import Link from 'next/link';
import { site } from '@/lib/server/site';
import type { CSSProperties } from 'react';
import { CATEGORIES, TEMPLATE_META } from '@/lib/email/templates/meta';
import { slugOf } from '@/lib/site/content';
import { COMPANY, FEATURES_PAGE, KINDS, LEARN, MENU, PARTS, PHONE_MENU, PRICING_PAGE, SELL_PAGE, TEMPLATES_PAGE, WHO, type Page } from '@/lib/site/map';
import { LEGAL, LEGAL_IDS } from '@/lib/site/legal';
import { Credit, Logo, NAME } from '../layout/logo';
import { SENDERS } from '@/lib/email/connect';
import { Dots } from './dots';
import { AccountLinks, Look, Mega, MobileMenu } from './menu';
import { Sign } from './signs';
/** The space between the two rails of the page, with room at both sides. */
export const wrap = 'wrap';
/** How many designs each kind has, for the menu. */
const counts = Object.fromEntries(CATEGORIES.map((c) => [`/templates/${slugOf(c)}`, TEMPLATE_META.filter((t) => t.category === c).length]));
/** The top of the website. The app has its own frame, and neither shows the menu of the other one. */
export function SiteHeader() {
  return <header className="site-head sticky top-0 z-40 border-b border-line bg-[rgb(12_12_12/.93)] backdrop-blur-md"><div className="rail flex h-16 items-stretch border-x border-line pr-3 pl-[var(--gut)] max-[399px]:pr-0 sm:pr-[var(--gut)]">
    <Link href="/?site=1" aria-label={`${NAME}, start page`} className="flex shrink-0 items-center gap-2.5 self-center lg:flex-1"><Logo size={28} /><span className="text-[17px] font-medium tracking-[-0.035em]">{NAME}</span></Link>
    <Mega panels={MENU} counts={counts} />
    <div className="ml-auto flex shrink-0 items-center justify-end gap-1 lg:ml-0 lg:flex-1"><Look /><AccountLinks /><MobileMenu groups={PHONE_MENU} /></div></div></header>;
}
type Col = [title: string, links: (readonly [href: string, name: string])[]];
const link = (p: Page) => [p.path, p.name] as const;
/** Six groups. Everything about selling templates waits for the switch of the marketplace. */
const cols = (market: boolean): Col[] => [
  ['Product', [link(FEATURES_PAGE), ...(['editor', 'brand-kit', 'preview', 'export', 'campaigns', 'teams'] as const).map((k) => link(PARTS[k])), link(PRICING_PAGE)]],
  ['AI and connections', [link(PARTS['ai-assistant']), link(PARTS.mcp), link(PARTS.integrations), link(PARTS.figma)]],
  ['Templates', [link(TEMPLATES_PAGE), ...KINDS.map(link)]],
  ['Who it is for', Object.values(WHO).map(link)],
  ['Learn', Object.values(LEARN).map(link)],
  ['Company', [...Object.values(COMPANY).map(link), ...(market ? [link(SELL_PAGE)] : [])]],
  ['Legal', LEGAL_IDS.filter((k) => k !== 'creators' || market).map((k) => [LEGAL[k].path, LEGAL[k].name] as const)],
];
const Links = ({ t: [title, l], w = 2 }: { t: Col; w?: number }) => <nav aria-label={title} className={`cell ${w > 2 ? 'wide' : ''}`} style={{ '--w': w } as CSSProperties}><h2 className="text-sm font-medium">{title}</h2><ul className={`mt-3 grid gap-0.5 ${l.length > 8 ? 'sm:grid-cols-2 sm:gap-x-5' : ''}`}>{l.map(([h, n]) => <li key={h}><Link href={h} className="inline-flex min-h-8 items-center site-p hover:text-ink">{n}</Link></li>)}</ul></nav>;
/** Cells like a table of contents: the name, seven groups of pages and the services that take an email over. */
export async function SiteFooter() {
  const market = await site().then((s) => s.flags.market, () => false), [product, ai, templates, who, learn, company, legal] = cols(market);
  return <footer className="band"><div className="rail mesh foot !border-t-0"><div className="cell wide flex flex-col" style={{ '--w': 4 } as CSSProperties}><span className="flex items-center gap-3"><Logo size={36} /><span className="text-[22px] font-medium tracking-[-0.04em]">{NAME}</span></span><p className="site-p mt-4 max-w-[38ch]">Email templates, an editor and a check, for people who care how their emails look.</p><div className="mt-7 flex flex-wrap gap-2"><Link href="/signup" className="btn btn-dark">Start free</Link><Link href="/templates" className="btn btn-line">See all templates</Link></div></div>
    <Links t={product} /><Links t={ai} /><Links t={templates} w={4} /><Links t={who} /><Links t={learn} /><Links t={company} /><Links t={legal} />
    <div className="cell wide" style={{ '--w': 4 } as CSSProperties}><h2 className="text-sm font-medium">Hands emails over to</h2><ul className="mt-4 flex flex-wrap gap-2">{SENDERS.map((s) => <li key={s.id} title={s.name} className="grid h-12 w-12 place-items-center border border-line bg-raised text-soft"><Sign id={s.id} size={22} /><span className="sr-only">{s.name}</span></li>)}</ul></div></div>
    <div className="rail"><div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-line px-[var(--gut)] py-4 text-sm"><Credit /><p className="text-muted">© {new Date().getFullYear()} Gr8r Studio</p></div><div className="border-t border-line"><Dots word="Letterplate" /></div></div></footer>;
}
