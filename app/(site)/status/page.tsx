import { Status } from '@/components/site/parts/company';
import { q, storageMode } from '@/lib/server/db';
import { fileStore } from '@/lib/server/files';
import { canVerify } from '@/lib/server/mail';
import { site } from '@/lib/server/site';
import { COMPANY } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...COMPANY.status, image: 'status' });
/** Checked at this moment. There is no history here, so the page does not claim any. */
export default async function Page() {
  const t = Date.now(), db = storageMode() !== 'missing' && (await q('select 1').then(() => true, () => false)), ms = Date.now() - t, s = await site().catch(() => null);
  return <Status at={new Date().toISOString().slice(0, 16).replace('T', ' ')} notices={s?.notices ?? []} rows={[['Website and editor', true, 'You are looking at it'], ['Accounts and saved emails', db, db ? `Answered in ${ms} ms` : 'Your drafts stay in your browser'], ['Pictures', db || fileStore() !== 'db', 'Uploads and links to pictures'], ['Codes and test emails', canVerify() ? true : null, canVerify() ? 'Connected' : 'Not switched on yet'], ['Payment', s?.selling ? true : null, s?.selling ? 'Connected' : 'Not switched on yet']]} />;
}
