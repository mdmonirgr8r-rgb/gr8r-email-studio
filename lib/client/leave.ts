'use client';
import { sure } from '@/components/confirm';
import { api, app, boot, fail, toast } from './app';
import { listWork } from './recovery';
/** Signs out, and says it first when an email has changes that never reached the account. They stay on this computer either way. */
export async function signOut(go: (path: string) => void) {
  const id = app.get().user?.id, open = id ? (await listWork(id)).filter((w) => w.saved === undefined && w.user === id) : [], n = open.length;
  if (n && !(await sure({ title: 'Sign out with unsaved work?', text: n === 1 ? `“${open[0].name}” has changes that are not in your account yet. They stay on this computer until you sign in here again. Open the email first to save them.` : `${n} emails have changes that are not in your account yet. They stay on this computer until you sign in here again. Open them first to save them.`, action: 'Sign out', bad: true }))) return;
  try { await api('auth/logout', 'POST'); await boot(); go('/app'); toast('Signed out', 'plain'); } catch (e) { fail(e); }
}
