import { Contact } from '@/components/site/parts/company';
import { realUser } from '@/lib/server/auth';
import { content } from '@/lib/server/content';
import { COMPANY } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...COMPANY.contact, image: 'contact' });
export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) { const { topic } = await searchParams, [c, u] = await Promise.all([content(), realUser().catch(() => null)]); return <Contact topic={topic} name={u?.name} email={u?.email.endsWith('.gr8r.invalid') ? '' : u?.email} support={c.support} />; }
