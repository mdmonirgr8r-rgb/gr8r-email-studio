import { Leave, Note } from '@/components/plain';
import { byToken } from '@/lib/server/sending';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Unsubscribe' };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, m = await byToken(token); if (!m?.mail) return <Note title="This link is no longer valid">The sender may have closed their account. If emails still reach you, answer one of them and ask to be taken off the list.</Note>;
  return <Leave token={token} email={m.email} who={/^"(.+)"/.exec(m.mail.from)?.[1] ?? 'this sender'} gone={!!m.left_at} />;
}
