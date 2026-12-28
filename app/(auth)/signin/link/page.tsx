import Link from 'next/link';
import { LinkPage } from '@/components/auth/page';
import { peekLink } from '@/lib/server/signin';
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) { const { t = '' } = await searchParams, l = t ? await peekLink(t).catch(() => null) : null; return l && !l.used && !l.old ? <LinkPage token={t} email={l.email} /> : <><h1 className="text-2xl font-semibold tracking-[-0.03em]">{l?.used ? 'This link was already used' : 'This link no longer works'}</h1><p className="mt-2 text-sm text-muted">Each one works once, for ten minutes.</p><Link className="btn btn-dark mt-6 w-full" href="/signin">Send a new code</Link></>; }
