import { notFound, redirect } from 'next/navigation';
import { Ended, Invited, Passcode, Private, Viewer } from '@/components/email/viewer';
import { realUser } from '@/lib/server/auth';
import { join, look, readInvite } from '@/lib/server/share';
import { reaches } from '@/lib/share';
export const metadata = { title: 'Shared email', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export const dynamic = 'force-dynamic';
/** The page behind a shared link and behind an invitation. No account, no password and no app menu. */
export default async function Page({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { key } = await params, s = await searchParams, me = await realUser(), visitor = s.as === 'visitor', byId = /^[\da-f]{8}-[\da-f-]{27}$/i.test(key);
  if (typeof s.invite === 'string') { const i = await readInvite(key, s.invite); if (i && me && (await join(me, key, s.invite))) redirect(i.role === 'edit' ? `/editor/${key}` : `/v/${key}`); if (i) return <Invited path={`/v/${key}?invite=${encodeURIComponent(s.invite)}`} name={i.name} by={i.by} email={i.email} role={i.role} me={me?.email ?? null} />; }
  const l = await look(key, me, visitor); if (l === 'missing') notFound(); if (l === 'private') return <Private k={key} me={me?.email ?? null} />; if (l === 'ended') return <Ended k={key} />; if (l === 'pass') return <Passcode k={key} />;
  if (byId && !visitor && reaches(l.role, 'edit')) redirect(`/editor/${l.id}`); const edit = visitor ? await look(key, me) : l, id = typeof edit !== 'string' && reaches(edit.role, 'edit') ? edit.id : ''; return <Viewer k={key} name={l.name} by={l.by} role={l.role} copy={l.copy} visitor={visitor} id={id} />;
}
