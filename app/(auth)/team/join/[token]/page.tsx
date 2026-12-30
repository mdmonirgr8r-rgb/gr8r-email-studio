import Link from 'next/link';
import { JoinTeam, Title } from '@/components/auth/page';
import { storageMode } from '@/lib/server/db';
import { readInvite } from '@/lib/server/teams';
export const metadata = { title: 'Join a team', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ token: string }> }) { const { token } = await params, i = storageMode() === 'missing' ? null : await readInvite(token); return i ? <JoinTeam token={token} team={i.name} role={i.role} email={i.email} /> : <><Title note="It works for seven days, once. Ask the person who invited you for a new one.">This invitation is no longer valid</Title><Link className="btn btn-dark mt-8 w-full" href="/app">Open the app</Link></>; }
