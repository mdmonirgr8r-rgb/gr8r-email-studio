import { Mesh, Tile, Top } from '@/components/site/bands';
import { SiteFooter, SiteHeader } from '@/components/site/frame';
import { Go } from '@/components/site/parts/make';
import { THEME_SCRIPT } from '@/lib/theme-script';
import '@/components/site/site.css';
export const metadata = { title: 'Page not found' };
/** An address that leads nowhere still has the menu of the website, so there is always a way on. */
export default function NotFound() { return <><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /><div className="site flex min-h-dvh flex-col bg-canvas text-ink"><SiteHeader /><main id="main" className="flex-1">
  <Top title={['This page', 'does not exist']} lead="The link may be old, or the page may have moved. Nothing happened to your emails." cells={[['hatch', -5, 0], ['fine', 4, 0], ['lit', 4, 1]]} under={<div className="node band"><Mesh label="Places to go"><Tile w={2} icon="template" title="Templates" text="50 designs to open and change" href="/templates" /><Tile w={2} icon="grid" title="Features" text="What the editor can do" href="/features" /><Tile w={2} icon="info" title="Help center" text="Short answers, with a search" href="/help" /><Tile w={2} icon="message" title="Contact" text="Tell us which link was broken" href="/contact?topic=bug" /></Mesh></div>}><Go href="/">Back to the start</Go><Go href="/app" line>Open the app</Go></Top></main><SiteFooter /></div></>; }
