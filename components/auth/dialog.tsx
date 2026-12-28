'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { app, boot, fail, toast } from '@/lib/client/app';
import { carryOver, claimDrafts } from '@/lib/client/email';
import { DemoButton } from '../demo';
import { Modal } from '../ui';
import { SignInBox } from './box';
/** Sign in without leaving the page. What the person wanted to do happens right after, and the draft on the screen moves into the account. */
export function SignInDialog() {
  const ask = app.use((s) => s.asking), user = app.use((s) => s.user), router = useRouter(), close = () => app.set({ asking: null });
  /* Every link to the sign in page inside the app opens this dialog instead. Without JavaScript, or with a modifier key, it stays a normal link. */
  useEffect(() => { const on = (e: MouseEvent) => { if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || app.get().user || !app.get().storage || app.get().temporary) return; const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="/signin"]:not([target])'); if (!a) return; e.preventDefault(); e.stopPropagation(); const next = new URL(a.href).searchParams.get('next') ?? ''; app.set({ asking: { next } }); }; document.addEventListener('click', on, true); return () => document.removeEventListener('click', on, true); }, []);
  if (user && !ask) return null; const here = typeof location === 'undefined' ? '' : location.pathname + (ask?.resume ? `?do=${ask.resume}` : location.search);
  return <Modal open={!!ask} onClose={close} title="Sign in or start free">{ask && <><SignInBox why={ask.why && <p className="-mt-2 text-sm text-muted">{ask.why}</p>} next={ask.next} resume={ask.next || here} onDone={async (d) => { try { await carryOver(); await boot(); await claimDrafts(); toast(d.first ? 'Your account is ready' : 'Signed in'); close(); if (ask.then) ask.then(); else if (ask.next && ask.next !== location.pathname) router.push(ask.next); else router.refresh(); } catch (e) { fail(e); close(); } }} /><DemoButton className="btn btn-line mt-2 w-full" to={ask.next}>Open demo without an account</DemoButton></>}</Modal>;
}
