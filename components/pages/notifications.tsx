'use client';
import { useState } from 'react';
import { SignIn } from '@/components/sign-in';
import { api, app, fail, toast, type Account } from '@/lib/client/app';
import { ALWAYS, KINDS, MAILS, type MailKind } from '@/lib/notices';
import { SettingsTabs } from '../layout/tabs';
import { PageHead, Switch } from '../ui';
/** Which emails a person gets. Everything also comes as a message under the bell, whatever is chosen here. */
export function NotificationsPage() {
  const { user, ready, signin } = app.use((s) => s), [busy, setBusy] = useState<MailKind | ''>('');
  if (!ready) return <p className="text-sm text-muted">Loading</p>; if (!user) return <SignIn icon="mail" title="Sign in to choose your emails" next="/notifications" />;
  const off = user.mailOff ?? [], flip = async (k: MailKind) => { setBusy(k); try { const r = await api<{ user: Account }>('auth/mails', 'POST', { off: off.includes(k) ? off.filter((x) => x !== k) : [...off, k] }); app.set({ user: { ...user, mailOff: r.user.mailOff } }); toast(off.includes(k) ? `Emails about ${MAILS[k].name.toLowerCase()} are on` : `Emails about ${MAILS[k].name.toLowerCase()} are off`); } catch (e) { fail(e); } finally { setBusy(''); } };
  return <><PageHead title="Notifications" note={`Emails go to ${user.email}. Every message is also under the bell in the app.`} /><SettingsTabs />
    {!signin.code && <p role="status" className="mb-6 max-w-[620px] rounded-lg border border-line bg-raised p-3 text-sm">This site cannot send emails yet. What you choose here counts as soon as it can.</p>}
    <div className="grid max-w-[620px] grid-cols-1 gap-8"><ul className="divide-y divide-line rounded-lg border border-line">{KINDS.map((k) => <li key={k} className="px-4 py-3"><Switch label={MAILS[k].name} checked={!off.includes(k)} disabled={busy === k} onChange={() => void flip(k)} /><p className="max-w-[48ch] text-sm text-muted">{MAILS[k].note}</p></li>)}</ul>
      <section><h2 className="text-sm font-semibold">These always come</h2><p className="hint mt-1">You asked for them, or you need them to use your account.</p><ul className="mt-3 grid gap-1.5 text-sm text-soft">{ALWAYS.map((x) => <li key={x}>{x}</li>)}</ul></section></div></>;
}
