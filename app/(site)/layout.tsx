import { SiteFooter, SiteHeader } from '@/components/site/frame';
import { THEME_SCRIPT } from '@/lib/theme-script';
import '@/components/site/site.css';
/** The website is always dark. The script still notes which look somebody chose for the app, so the way back shows no wrong color. */
export const dynamic = 'force-dynamic';
export const viewport = { themeColor: '#151517' };
export default function Layout({ children }: { children: React.ReactNode }) { return <><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /><link rel="preload" href="/fonts/email/archivo.woff2" as="font" type="font/woff2" crossOrigin="" /><div className="site"><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded-md focus:bg-accent-strong focus:px-3 focus:py-2 focus:text-white">Skip to content</a><SiteHeader /><main id="main" tabIndex={-1} className="outline-none">{children}</main><SiteFooter /></div></>; }
