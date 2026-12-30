import { content } from '@/lib/server/content';
import { COOKIES, LEGAL, LEGAL_IDS, type LegalId } from '@/lib/site/legal';
import { DRAFTS, OPEN } from '@/lib/site/legal-drafts';
import { meta } from '@/lib/site/meta';
import Link from 'next/link';
import { Band, More, Reading, Sheet, Title, Top } from './bands';
import { headsOf, idOf, plain, Prose } from './text';
const STORED = 'What this site stores in your browser today';
/** The parts of a text that most people come for. They are quoted from the text itself, so they cannot say something else. */
const first = (body: string, head: string) => plain(body.split(`## ${head}\n`)[1]?.split('\n## ')[0] ?? '', 150);
/** A legal page: what is in it, the contents and the other texts on the left, the words on the right. Until the owner has made a text final, it says that nothing is in force yet. */
export async function Legal({ id }: { id: LegalId }) {
  const l = LEGAL[id], t = (await content()).legal[id], body = t?.body || DRAFTS[id], day = t?.date ? new Date(t.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '', heads = [...headsOf(body), ...(id === 'cookies' ? [STORED] : [])], others = LEGAL_IDS.filter((k) => k !== id), four = heads.slice(0, 4);
  return <><Top title={[l.title]} lead={t?.final ? `In force since ${day}.` : 'A draft. It is not in force yet.'} cells={[['fine', -5, 0], ['hatch', 4, 0]]} under={<div className="node band"><ul className="rail mesh" aria-label="Where to start reading">{four.map((h) => <li key={h} className="flex" style={{ '--w': 2 } as React.CSSProperties}><a href={`#${idOf(h)}`} className="cell flex-1 transition-colors hover:bg-raised"><span className="site-h3 block">{h}</span><span className="site-p mt-2 block">{first(body, h)}</span></a></li>)}</ul></div>} />
    <Reading heads={heads}>
      {!t?.final && <div role="note" className="mb-10 max-w-[66ch] border border-note-line bg-note p-6 text-note-ink"><p className="font-medium">Draft, not in force yet</p><p className="mt-1">{body.includes(OPEN) ? 'It describes how the product works today. Marked places are still to be decided, and the text can change. ' : 'It describes how the product works today, and the text can change. '}Nothing is sold here before it is ready.</p></div>}
      <Prose text={body} />
      <p className="mt-14 border-t border-line pt-6 site-p">Something is not clear? <Link href="/contact?topic=privacy" className="text-ink underline underline-offset-4">Ask us</Link> before you agree to it.</p></Reading>
    {id === 'cookies' && <Band id={idOf(STORED)} cells={[['lit', 4, 0], ['fine', -5, 1]]}><Title id={idOf(STORED)} a={STORED}><p className="site-lead">All of it is needed for the site to work. There is no advertising and no tracking by other companies.</p></Title><Sheet caption="Cookies and storage" min={640} head={['Name', 'What it does', 'How long']} rows={COOKIES} /></Band>}
    <More paths={others.slice(0, 4).map((k) => LEGAL[k].path)} title={['The other', 'texts']} /></>;
}
/** Search engines get a legal page once its text is final. */
export const legalMeta = (id: LegalId) => async () => meta({ title: LEGAL[id].title, path: LEGAL[id].path, image: 'legal', description: `${LEGAL[id].title} of Letterplate. It covers: ${LEGAL[id].heads.slice(0, 4).join(', ').toLowerCase()} and more.`, hide: !(await content()).legal[id]?.final });
