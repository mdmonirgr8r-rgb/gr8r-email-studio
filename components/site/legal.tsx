import { content } from '@/lib/server/content';
import { COOKIES, LEGAL, type LegalId } from '@/lib/site/legal';
import { DRAFTS } from '@/lib/site/legal-drafts';
import { meta } from '@/lib/site/meta';
import { wrap } from './frame';
import { Head } from './pages';
import { Prose } from './text';
/** A legal page. Until the owner has made a text final, it says that nothing is in force yet. It shows the draft, or what the text will cover when there is none. */
export async function Legal({ id }: { id: LegalId }) {
  const l = LEGAL[id], t = (await content()).legal[id], body = t?.body || DRAFTS[id], day = t?.date ? new Date(t.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return <><Head title={l.title} lead={t?.final ? `In force since ${day}` : undefined} /><div className={wrap}>
    {!t?.final && <div role="note" className="mb-10 max-w-[66ch] rounded-[14px] border border-note-line bg-note p-6 text-note-ink"><p className="font-medium">{body ? 'Draft, not in force yet' : 'Placeholder. This text is not final.'}</p><p className="mt-1">{body ? 'It describes how the product works today. Marked places are still to be decided, and the text can change. ' : 'The final version comes from the owner of Gr8r Studio. '}Nothing is sold here before it is ready.</p></div>}
    {body ? <Prose text={body} /> : <><h2 className="site-h3">This page will cover</h2><ul className="mt-4 grid max-w-[66ch] gap-2">{l.heads.map((h) => <li key={h} className="border-b border-line pb-2">{h}</li>)}</ul></>}
    {id === 'cookies' && <section className="mt-14" aria-labelledby="ck"><h2 id="ck" className="site-h3">What this site stores in your browser today</h2><p className="mt-2 max-w-[66ch] text-soft">All of it is needed for the site to work. There is no advertising and no tracking by other companies.</p><div className="mt-5 overflow-x-auto" tabIndex={0} role="group" aria-label="Cookies and storage"><table className="w-full min-w-[560px] max-w-[860px] text-left text-[15px]"><thead><tr className="border-b border-line-strong"><th scope="col" className="py-3 pr-4 font-medium">Name</th><th scope="col" className="py-3 pr-4 font-medium">What it does</th><th scope="col" className="py-3 font-medium">How long</th></tr></thead><tbody>{COOKIES.map(([n, w, h]) => <tr key={n} className="border-b border-line align-top"><th scope="row" className="py-3 pr-4 font-normal">{n}</th><td className="py-3 pr-4 text-soft">{w}</td><td className="py-3 text-soft">{h}</td></tr>)}</tbody></table></div></section>}</div></>;
}
/** Search engines get a legal page once its text is final. */
export const legalMeta = (id: LegalId) => async () => meta({ title: LEGAL[id].title, path: LEGAL[id].path, description: `${LEGAL[id].title} of Gr8r Email Studio. It covers: ${LEGAL[id].heads.slice(0, 4).join(', ').toLowerCase()} and more.`, hide: !(await content()).legal[id]?.final });
