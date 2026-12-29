import Link from 'next/link';
import { SiteFooter, SiteHeader, wrap } from '@/components/site/frame';
import { THEME_SCRIPT } from '@/lib/theme-script';
import '@/components/site/site.css';
export const metadata = { title: 'Page not found' };
/** An address that leads nowhere still has the menu of the website, so there is always a way on. */
export default function NotFound() { return <><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /><div className="site flex min-h-dvh flex-col bg-canvas text-ink"><SiteHeader /><main id="main" className={`${wrap} flex-1 pt-20 sm:pt-28`}><h1 className="site-h1 small max-w-[14ch]">This page does not exist</h1><p className="site-lead mt-6">The link may be old, or the page may have moved.</p><div className="mt-8 flex flex-wrap gap-3"><Link href="/templates" className="btn btn-dark !h-11 !px-5 !text-[15px]">See all templates</Link><Link href="/app" className="btn btn-line !h-11 !px-5 !text-[15px]">Open the app</Link></div></main><SiteFooter /></div></>; }
