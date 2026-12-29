import { DeadLink, LinkPage } from '@/components/auth/page';
import { peekLink } from '@/lib/server/signin';
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) { const { t = '' } = await searchParams, l = t ? await peekLink(t).catch(() => null) : null; return l && !l.used && !l.old ? <LinkPage token={t} email={l.email} /> : <DeadLink used={!!l?.used} again="/signin" />; }
