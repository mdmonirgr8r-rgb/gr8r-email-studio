'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, app, boot, fail, toast } from '@/lib/client/app';
import { claimDrafts } from '@/lib/client/email';
import { useApplyTheme } from '@/lib/client/theme';
import { DemoButton } from '../demo';
import { Logo } from '../layout/logo';
import { Heat } from '../site/heat';
import { Paper } from '../site/paper';
import { Toasts } from '../ui';
import { FirstVisit, SignInBox } from './box';
const local = (v: string) => (/^\/(?![/\\])/.test(v) ? v : '');
/** Signed in. Drafts of this browser move along, and the person gets to where they were going. */
async function land(router: ReturnType<typeof useRouter>, to: string, first: boolean) { await boot(); await claimDrafts(); toast(first ? 'Your account is ready' : 'Signed in'); router.replace(first && (!to || to === '/app') ? '/welcome' : to || '/app'); }
/** The door between the website and the app. It looks like the website, because most people come from there. */
export function AuthFrame({ children }: { children: React.ReactNode }) { useEffect(() => { void boot(); }, []); useApplyTheme(); return <div className="site relative isolate flex min-h-dvh flex-col overflow-clip"><Paper cells={[['fine', -4.5, 1], ['lit', -3.5, 3], ['hatch', 3.5, 1], ['fine', 4.5, 3]]} /><Heat quiet={.48} /><header className="px-5 py-5 sm:px-8"><Link href="/?site=1" aria-label="Gr8r Email Studio, start page" className="inline-flex items-center gap-2.5 rounded-md"><Logo size={28} /><span className="text-base font-medium tracking-[-0.03em]">Gr8r Email Studio</span></Link></header><main id="main" className="grid flex-1 place-content-center px-5 pb-24"><div className="w-[min(380px,calc(100vw-40px))]">{children}</div></main><Toasts /></div>; }
const WHY: Record<string, string> = { cancelled: 'Google sign in was cancelled. Nothing happened to your account.', unverified: 'Google has not confirmed that address. Use a code by email instead.', suspended: 'This account is suspended. Write to us to find out why.', closed: 'New accounts are closed at the moment.', temporary: 'This is a test account. It does not open here.', expired: 'That took too long. Try again.' };
export function SignInPage({ next, why }: { next: string; why: string }) {
  const router = useRouter(), user = app.use((s) => s.user), ready = app.use((s) => s.ready), temporary = app.use((s) => s.temporary), storage = app.use((s) => s.storage), [done, setDone] = useState(false), to = local(next), H = 'text-[28px] leading-9 font-medium tracking-[-0.045em]';
  if (user && !done) return <><h1 className={H}>You are signed in</h1><p className="mt-2 text-sm text-muted">As {user.name}, {user.email}</p><Link className="btn btn-dark mt-6 w-full" href={to || '/app'}>Open the app</Link></>;
  if (ready && !storage) return <><h1 className={H}>Accounts are off here</h1><p className="mt-2 text-sm text-muted">This server has no database. You can still design emails. They stay in this browser.</p><Link className="btn btn-dark mt-6 w-full" href="/app">Open the editor</Link></>;
  if (temporary) return <><h1 className={H}>Open the demo</h1><p className="mt-2 text-sm text-muted">Every Pro feature is on. You need no email and no password. Own accounts start once this site has a database.</p><DemoButton to={to || '/app'} className="btn btn-dark mt-6 w-full" /></>;
  return <><h1 className={H}>Sign in or start free</h1><p className="mt-2 mb-6 text-sm text-muted">Your emails, brand kits and pictures, on every device.</p>{why && <p role="alert" className="mb-5 rounded-lg border border-note-line bg-note p-3 text-sm text-note-ink">{WHY[why] ?? 'Google sign in did not work. Try again, or use a code by email.'}</p>}<SignInBox next={to} onDone={(d) => { setDone(true); void land(router, local(d.next) || to, d.first).catch(fail); }} /><DemoButton to={to || '/app'} className="btn btn-line mt-2 w-full">Open demo without an account</DemoButton><p className="mt-8 border-t border-line pt-5 text-sm text-muted">You can also <Link href="/app?new" className="font-medium text-accent-deep underline underline-offset-2">design an email first</Link> and sign in when you want to keep it.</p></>;
}
export function NamePage({ name, email, next }: { name: string; email: string; next: string }) { const router = useRouter(); return <><h1 className="text-[28px] leading-9 font-medium tracking-[-0.045em]">Welcome</h1><p className="mt-2 mb-6 text-sm text-muted">Your account will use {email}.</p><FirstVisit name={name} onDone={() => void land(router, local(next), true).catch(fail)} /></>; }
/** The link of the email. It asks for one click, so a program that only looks at links cannot use it up. */
export function LinkPage({ token, email }: { token: string; email: string }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [err, setErr] = useState(''), go = async () => { setBusy(true); try { const r = await api<{ first?: true; next: string }>('auth/link', 'POST', { token }); if (r.first) router.replace('/signin/name'); else await land(router, local(r.next), false); } catch (e) { setErr((e as Error).message); setBusy(false); } };
  return <><h1 className="text-[28px] leading-9 font-medium tracking-[-0.045em]">Sign in as {email}</h1>{err ? <><p role="alert" className="mt-3 text-sm text-bad">{err}</p><Link className="btn btn-dark mt-6 w-full" href="/signin">Send a new code</Link></> : <button className="btn btn-dark mt-6 w-full" disabled={busy} onClick={() => void go()}>{busy ? 'One moment' : 'Sign in'}</button>}</>;
}
