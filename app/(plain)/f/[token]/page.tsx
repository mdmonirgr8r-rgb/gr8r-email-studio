import { Confirm } from '@/components/plain-confirm';
import { Note, SignUp } from '@/components/plain';
import { formBy } from '@/lib/server/audience';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign up' };
export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { token } = await params, s = await searchParams, f = await formBy(token); if (s.yes) return <Confirm token={token} code={s.yes} done={f?.data.done ?? 'You are on the list.'} />;
  if (!f) return <Note title="This form is closed">It does not take new sign ups any more.</Note>; if (s.done !== undefined) return <Note title={f.data.confirm ? 'Look into your inbox' : 'Thank you'}>{f.data.confirm ? 'We sent you an email. Press the button in it, and you are on the list.' : f.data.done}</Note>; if (s.bad !== undefined) return <Note title="That did not work">Check the address and try again.</Note>;
  return <SignUp token={token} form={f.data} who={f.who} />;
}
