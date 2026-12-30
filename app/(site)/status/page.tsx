import { Head } from '@/components/site/pages';
import { wrap } from '@/components/site/frame';
import { I } from '@/components/ui';
import { canVerify } from '@/lib/server/mail';
import { fileStore } from '@/lib/server/files';
import { q, storageMode } from '@/lib/server/db';
import { site } from '@/lib/server/site';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'Status', path: '/status', description: 'What works right now. Every line on this page is checked when you open it.' });
/** Checked at this moment. There is no history here, so the page does not claim any. */
export default async function Page() {
  const t = Date.now(), db = storageMode() !== 'missing' && (await q('select 1').then(() => true, () => false)), ms = Date.now() - t, s = await site().catch(() => null), rows: [string, boolean | null, string][] = [['Website and editor', true, 'You are looking at it'], ['Accounts and saved emails', db, db ? `Answered in ${ms} ms` : 'Your drafts stay in your browser'], ['Pictures', db || fileStore() !== 'db', 'Uploads and links to pictures'], ['Codes and test emails', canVerify() ? true : null, canVerify() ? 'Connected' : 'Not switched on yet'], ['Payment', s?.selling ? true : null, s?.selling ? 'Connected' : 'Not switched on yet']], bad = rows.some(([, v]) => v === false);
  return <><Head title={bad ? 'Something is not working' : 'Everything that is on, works'} lead={`Checked just now, ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC. Reload to check again.`} /><div className={wrap}>
    {!!s?.notices.length && <ul className="mb-10 grid max-w-[66ch] gap-3">{s.notices.map((n) => <li key={n.id} className="rounded-[14px] border border-line bg-raised p-4">{n.body}</li>)}</ul>}
    <table className="w-full max-w-[860px] text-left"><caption className="sr-only">Parts of the service</caption><tbody>{rows.map(([n, ok, note]) => <tr key={n} className="border-b border-line"><th scope="row" className="py-4 pr-4 font-medium">{n}</th><td className="py-4 pr-4 text-[15px] text-muted max-sm:hidden">{note}</td><td className="py-4 text-right"><span className={`inline-flex items-center gap-2 ${ok ? 'text-ok-deep' : ok === null ? 'text-muted' : 'text-bad'}`}><I n={ok ? 'circle-check' : ok === null ? 'clock' : 'circle-x'} size={16} />{ok ? 'Works' : ok === null ? 'Off' : 'Down'}</span></td></tr>)}</tbody></table></div></>;
}
