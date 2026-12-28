import { JoinTeam } from '@/components/pages/team';
import { Empty } from '@/components/ui';
import { storageMode } from '@/lib/server/db';
import { readInvite } from '@/lib/server/teams';
export const metadata = { title: 'Join a team', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ token: string }> }) { const { token } = await params, i = storageMode() === 'missing' ? null : await readInvite(token); return i ? <JoinTeam token={token} team={i.name} role={i.role} email={i.email} /> : <Empty icon="users" title="This invitation is no longer valid">Ask the person who invited you for a new one.</Empty>; }
