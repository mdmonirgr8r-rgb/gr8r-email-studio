import { redirect } from 'next/navigation';
import { NamePage } from '@/components/auth/page';
import { firstOf } from '@/lib/server/signin';
export const dynamic = 'force-dynamic';
export default async function Page() { const f = await firstOf().catch(() => null); if (!f) redirect('/signin?why=expired'); return <NamePage name={f.name} email={f.email} next={f.next} />; }
