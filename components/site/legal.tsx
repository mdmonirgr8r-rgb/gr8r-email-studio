import { content } from '@/lib/server/content';
import { COOKIES, LEGAL, LEGAL_IDS, type LegalId } from '@/lib/site/legal';
import { DRAFTS, OPEN } from '@/lib/site/legal-drafts';
import { meta } from '@/lib/site/meta';
import Link from 'next/link';
import { wrap } from './frame';
import { I } from '../ui';
import { Head } from './pages';
import { headsOf, idOf, Prose } from './text';
const STORED = 'What this site stores in your browser today';
/** A legal page: the other texts and the contents on the left, the words on the right. Until the owner has made a text final, it says that nothing is in force yet. */
export async function Legal({ id }: { id: LegalId }) {
  const l = LEGAL[id], t = (await content()).legal[id], body = t?.body || DRAFTS[id], day = t?.date ? new Date(t.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '', heads = [...headsOf(body), ...(id === 'cookies' ? [STORED] : [])];
  const list = <ol className="grid gap-2.5 text-sm leading-5">{heads.map((h) => <li key={h}><a href={`#${idOf(h)}`} className="text-soft hover:text-ink">{h}</a></li>)}</ol>;
  return <><Head title={l.title} lead={t?.final ? `In force since ${day}` : undefined}><nav aria-label="Legal texts" className="mt-8 flex flex-wrap gap-2">{LEGAL_IDS.map((k) => <Link key={k} href={LEGAL[k].path} aria-current={k === id ? 'page' : undefined} className="tag-link">{LEGAL[k].name}</Link>)}</nav></Head><div className={`${wrap} lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16`}>
    <nav aria-label="On this page" className="max-lg:hidden"><div className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto pb-6"><p className="mb-4 text-sm font-medium">On this page</p>{list}</div></nav><details className="samples group mb-10 lg:hidden"><summary>On this page<span className="transition-transform duration-200 group-open:rotate-180"><I n="chevron-down" size={16} /></span></summary><div className="border-t border-line p-3.5">{list}</div></details><div className="min-w-0">
    {!t?.final && <div role="note" className="mb-10 max-w-[66ch] border border-note-line bg-note p-6 text-note-ink"><p className="font-medium">Draft, not in force yet</p><p className="mt-1">{body.includes(OPEN) ? 'It describes how the product works today. Marked places are still to be decided, and the text can change. ' : 'It describes how the product works today, and the text can change. '}Nothing is sold here before it is ready.</p></div>}
    <Prose text={body} />
    {id === 'cookies' && <section className="mt-14" aria-labelledby={idOf(STORED)}><h2 id={idOf(STORED)} className="site-h3 scroll-mt-24">{STORED}</h2><p className="mt-2 max-w-[66ch] text-soft">All of it is needed for the site to work. There is no advertising and no tracking by other companies.</p><div className="mt-5 overflow-x-auto" tabIndex={0} role="group" aria-label="Cookies and storage"><table className="w-full min-w-[560px] max-w-[860px] text-left text-sm"><thead><tr className="border-b border-line-strong"><th scope="col" className="py-3 pr-4 font-medium">Name</th><th scope="col" className="py-3 pr-4 font-medium">What it does</th><th scope="col" className="py-3 font-medium">How long</th></tr></thead><tbody>{COOKIES.map(([n, w, h]) => <tr key={n} className="border-b border-line align-top"><th scope="row" className="py-3 pr-4 font-normal">{n}</th><td className="py-3 pr-4 text-soft">{w}</td><td className="py-3 text-soft">{h}</td></tr>)}</tbody></table></div></section>}</div></div></>;
}
/** Search engines get a legal page once its text is final. */
export const legalMeta = (id: LegalId) => async () => meta({ title: LEGAL[id].title, path: LEGAL[id].path, description: `${LEGAL[id].title} of Letterplate. It covers: ${LEGAL[id].heads.slice(0, 4).join(', ').toLowerCase()} and more.`, hide: !(await content()).legal[id]?.final });
