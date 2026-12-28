import { CategoryNav, Cards, Closing, Head } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { OfferGrid } from '@/components/market/public';
import { offers } from '@/lib/server/market';
import { site } from '@/lib/server/site';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'Email templates', path: '/templates', image: 'templates', description: '50 designed email templates for newsletters, launches, sales, receipts and invitations. Open one in the editor, change the words and export clean HTML.' });
export default async function Page() { const s = await site().catch(() => null), hidden = s?.hidden ?? [], made = s?.flags.market ? await offers('', 12) : [], n = TEMPLATE_META.filter((t) => !hidden.includes(t.id)).length; return <><Head title={`${n} email templates`} lead="Real text, real buttons, and tables that Outlook understands. Open one and make it yours." /><CategoryNav hidden={hidden} /><div className={wrap}><Cards list={TEMPLATE_META} hidden={hidden} />{made.length > 0 && <section aria-labelledby="s-made" className="mt-24"><h2 id="s-made" className="site-h2 mb-10">From other creators</h2><OfferGrid list={made} /></section>}</div><Closing /></>; }
