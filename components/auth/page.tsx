'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { api, app, boot, fail, toast } from '@/lib/client/app';
import { claimDrafts } from '@/lib/client/email';
import { useApplyTheme } from '@/lib/client/theme';
import { preview } from '@/lib/email/templates/meta';
import { passwordProblem } from '@/lib/password';
import { DemoButton } from '../demo';
import { Credit, Logo, NAME } from '../layout/logo';
import { Post } from '../site/post';
import { Stroke } from '../site/edge';
import { Paper } from '../site/paper';
import { Toasts } from '../ui';
import { Bad, CodeField, FirstVisit, NewCode, PasswordField, Quiet, SignInBox, say, typed, useAgain, val, type Done } from './box';
const local = (v: string) => (/^\/(?![/\\])/.test(v) ? v : ''), after = (at: string, next: string) => (next ? `${at}?next=${encodeURIComponent(next)}` : at);
/** Signed in. Drafts of this browser move along, and the person gets to where they were going. */
async function land(router: ReturnType<typeof useRouter>, to: string, first: boolean, word = first ? 'Your account is ready' : 'Signed in') { await boot(); await claimDrafts(); toast(word); router.replace(first && (!to || to === '/app') ? '/welcome' : to || '/app'); }
/** Four designs on the drawing board, as on the home page: from the left, from the top and how wide, in percent of the board, and how high for its width. The last one lies on top. */
const BOARD: [string, number, number, number, string][] = [['agency-newsletter', 62, -7, 33, '3/4'], ['weekly-digest', 4, 56, 33, '3/4'], ['event-invitation', 66, 53, 29, '3/4'], ['product-announcement', 27, 17, 42, '4/5']];
function Board() {
  return <aside aria-hidden className="relative isolate overflow-clip border-l border-line max-lg:hidden"><Paper cells={[['fine', -2, 1], ['hatch', 1, 3], ['fine', 0, 5], ['lit', -3, 0]]} /><Post /><div className="sticky top-0 h-dvh min-h-[620px]">{BOARD.map(([id, x, y, w, shape], i) => <div key={id} className="rise absolute" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, '--n': i } as CSSProperties}><div className={`edge mat ${i === 3 ? '' : 'quiet'}`}><Stroke /><div className="pinned" style={{ aspectRatio: shape }}><img src={preview(id)} alt="" width={840} height={1500} /></div></div></div>)}</div></aside>;
}
/** The door between the website and the app. It looks like the website, because most people come from there. */
export function AuthFrame({ children }: { children: ReactNode }) {
  useEffect(() => { void boot(); }, []); useApplyTheme();
  return <div className="site bare grid min-h-dvh overflow-clip lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"><div className="absolute inset-0 -z-[1] lg:hidden"><Paper cells={[['fine', -2, 1], ['hatch', 1, 0]]} /></div><div className="flex min-w-0 flex-col px-5 sm:px-8"><header className="py-5"><Link href="/?site=1" aria-label={`${NAME}, start page`} className="inline-flex items-center gap-2.5 rounded-md"><Logo size={28} /><span className="text-base font-medium tracking-[-0.03em]">{NAME}</span></Link></header>
    <main id="main" className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-6">{children}</main>
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-4 text-sm"><nav aria-label="Rules and help" className="flex flex-wrap gap-x-5 gap-y-1 text-muted">{[['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/contact', 'Contact']].map(([h, l]) => <Link key={h} href={h} className="py-1 hover:text-ink">{l}</Link>)}</nav><Credit /></div></div><Board /><Toasts /></div>;
}
export const Title = ({ children, note }: { children: ReactNode; note?: ReactNode }) => <><h1 className="text-[32px] leading-9 font-medium tracking-[-0.045em] text-balance">{children}</h1>{note && <p className="mt-2.5 site-p">{note}</p>}</>;
const Note = ({ children }: { children: ReactNode }) => <div role="alert" className="mt-6 rounded-lg border border-note-line bg-note p-3.5 text-sm text-note-ink">{children}</div>;
const WHY: Record<string, string> = { cancelled: 'Google sign in was cancelled. Nothing happened to your account.', unverified: 'Google has not confirmed that address. Use a code by email instead.', suspended: 'This account is suspended. Write to us to find out why.', closed: 'New accounts are closed at the moment.', temporary: 'This is a test account. It does not open here.', expired: 'That took too long. Try again.' };
/** What every page here says when there is nothing to sign in to, or when somebody is signed in already. */
function Gate({ to, done, children }: { to: string; done: boolean; children: ReactNode }) {
  const user = app.use((s) => s.user), ready = app.use((s) => s.ready), temporary = app.use((s) => s.temporary), storage = app.use((s) => s.storage);
  if (user && !done) return <><Title note={<>As {user.name}, {user.email}</>}>You are signed in</Title><Link className="btn btn-dark mt-8 w-full" href={to || '/app'}>Open the app</Link></>;
  if (ready && !storage) return <><Title note="This server has no database. You can still design emails. They stay in this browser.">Accounts are off here</Title><Link className="btn btn-dark mt-8 w-full" href="/app">Open the editor</Link></>;
  if (temporary) return <><Title note="Every Pro feature is on. You need no email and no password. Own accounts start once this site has a database.">Open the demo</Title><DemoButton to={to || '/app'} className="btn btn-dark mt-8 w-full" /></>;
  return children;
}
/** Signing in and signing up. One form for both, because with a code by email they are the same thing. */
export function SignInPage({ next, why = '', join }: { next: string; why?: string; join?: boolean }) {
  const router = useRouter(), [done, setDone] = useState(false), to = local(next);
  return <Gate to={to} done={done}><Title note={join ? 'Free, without a card. Your emails, brand kits and pictures stay with you on every device.' : 'Your emails, brand kits and pictures, on every device.'}>{join ? 'Create your account' : 'Sign in'}</Title>{why && <Note>{WHY[why] ?? 'Google sign in did not work. Try again, or use a code by email.'}</Note>}
    <div className="mt-7"><SignInBox page join={join} next={to} onDone={(d) => { setDone(true); void land(router, local(d.next) || to, d.first).catch(fail); }} /></div><DemoButton to={to || '/app'} className="btn btn-line mt-3 w-full">Open demo without an account</DemoButton>
    <p className="mt-5 border-t border-line pt-4 text-sm text-muted">You can also <Link href="/app?new" className="font-medium text-accent-deep underline underline-offset-2">design an email first</Link> and sign in when you want to keep it.</p></Gate>;
}
export function NamePage({ name, email, next }: { name: string; email: string; next: string }) { const router = useRouter(); return <><Title note={<>Your account will use {email}.</>}>Welcome</Title><div className="mt-8"><FirstVisit name={name} onDone={() => void land(router, local(next), true).catch(fail)} /></div></>; }
/** The link of the email. It asks for one click, so a program that only looks at links cannot use it up. */
export function LinkPage({ token, email }: { token: string; email: string }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [err, setErr] = useState(''), go = async () => { setBusy(true); try { const r = await api<{ first?: true; next: string }>('auth/link', 'POST', { token }); if (r.first) router.replace('/signin/name'); else await land(router, local(r.next), false); } catch (e) { setErr((e as Error).message); setBusy(false); } };
  return <><Title>Sign in as {email}</Title>{err ? <><p role="alert" className="mt-4 text-sm text-bad">{err}</p><Link className="btn btn-dark mt-8 w-full" href="/signin">Send a new code</Link></> : <button className="btn btn-dark mt-8 w-full" disabled={busy} onClick={() => void go()}>{busy ? 'One moment' : 'Sign in'}</button>}</>;
}
/** A link that was used or is too old. */
export const DeadLink = ({ used, again }: { used: boolean; again: string }) => <><Title note="Each one works once, for ten minutes.">{used ? 'This link was already used' : 'This link no longer works'}</Title><Link className="btn btn-dark mt-8 w-full" href={again}>Send a new code</Link></>;
const SAVED = 'Your new password is saved';
/** Forgot password. First the address, then the code from the email together with the new password. */
export function ForgotPage({ next }: { next: string }) {
  const router = useRouter(), to = local(next), can = app.use((s) => s.signin.code), ready = app.use((s) => s.ready), mail = typed.use((s) => s.mail), [id, setId] = useState(''), [pass, setPass] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false), [again, setAgain] = useAgain();
  const off = ready && !can;
  const run = async (f: () => Promise<void>) => { setBusy(true); setErr(''); try { await f(); } catch (x) { setErr(say(x)); setBusy(false); return; } setBusy(false); };
  const send = () => run(async () => { const r = await api<{ id: string }>('auth/forgot', 'POST', { email: mail, next: to }); setId(r.id); setAgain(30); }), back = <Link href={after('/signin', to)} className={`text-sm ${Quiet}`}>Back to sign in</Link>;
  const save = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const code = val(e).code.replace(/\s/g, ''), weak = passwordProblem(pass, { email: mail }); if (weak) { setErr(`${weak}.`); e.currentTarget.querySelector<HTMLInputElement>('#a-pass')?.focus(); return; } void run(async () => { const r = await api<Done>('auth/reset', 'POST', { id, code, password: pass }); setDone(true); await land(router, local(r.next) || to, false, SAVED); }); };
  return <Gate to={to} done={done}>{off ? <><Title note="A new password needs a code by email, and this site cannot send emails yet. Write to us from the address of your account and we will help you.">Forgot your password?</Title><Link className="btn btn-dark mt-8 w-full" href="/contact?topic=help">Write to us</Link><p className="mt-6">{back}</p></>
    : id ? <><Title note={<>If <b className="font-medium break-all text-ink">{mail}</b> has an account, a code with six digits is on its way. It works for ten minutes. Look in the spam folder too.</>}>Choose a new password</Title><form className="mt-8 grid gap-5" onSubmit={save}><CodeField bad={!!err} /><PasswordField label="New password" value={pass} onChange={(v) => { setPass(v); setErr(''); }} about={{ email: mail }} bad={!!err} /><Bad text={err} /><button className="btn btn-dark" disabled={busy}>{busy ? 'One moment' : 'Save the new password'}</button><NewCode again={again} busy={busy} send={() => void send()} back={() => { setId(''); setErr(''); }} /></form></>
      : <><Title note="Type the address of your account. We send you a code, and with it you choose a new password.">Forgot your password?</Title><form className="mt-8 grid gap-5" onSubmit={(e) => { e.preventDefault(); void send(); }}><div><label className="label" htmlFor="a-mail">Email address</label><input id="a-mail" name="email" type="email" className="field" autoComplete="email" required value={mail} onChange={(e) => typed.set({ mail: e.target.value })} aria-describedby={err ? 'auth-err' : undefined} /></div><Bad text={err} /><button className="btn btn-dark" disabled={busy || !ready}>{busy ? 'Sending' : 'Send me a code'}</button><p>{back}</p></form></>}</Gate>;
}
/** The link of the same email leads here, so nobody has to type the code. */
export function ResetPage({ token, email }: { token: string; email: string }) {
  const router = useRouter(), [pass, setPass] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const save = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const weak = passwordProblem(pass, { email }); if (weak) { setErr(`${weak}.`); e.currentTarget.querySelector<HTMLInputElement>('#a-pass')?.focus(); return; } setBusy(true); setErr(''); try { const r = await api<Done>('auth/reset', 'POST', { token, password: pass }); await land(router, local(r.next), false, SAVED); } catch (x) { setErr(say(x)); setBusy(false); } };
  return <><Title note={<>For the account <b className="font-medium break-all text-ink">{email}</b>. Every other device is signed out.</>}>Choose a new password</Title><form className="mt-8 grid gap-5" onSubmit={(e) => void save(e)}><input type="email" name="username" autoComplete="username" className="hidden" value={email} readOnly /><PasswordField label="New password" value={pass} onChange={(v) => { setPass(v); setErr(''); }} about={{ email }} bad={!!err} /><Bad text={err} /><button className="btn btn-dark" disabled={busy}>{busy ? 'One moment' : 'Save the new password'}</button></form></>;
}
