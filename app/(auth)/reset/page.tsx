import { DeadLink, ResetPage } from '@/components/auth/page';
import { peekLink } from '@/lib/server/signin';
export const metadata = { title: 'Choose a new password', referrer: 'no-referrer' as const };
export const dynamic = 'force-dynamic';
/** Looking at the link does not use it up. Only saving the new password does. */
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) { const { t = '' } = await searchParams, l = t ? await peekLink(t, 'reset').catch(() => null) : null; return l && !l.used && !l.old ? <ResetPage token={t} email={l.email} /> : <DeadLink used={!!l?.used} again="/forgot" />; }
