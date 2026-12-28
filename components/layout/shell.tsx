'use client';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { app, boot, local, sampleWorkspace } from '@/lib/client/app';
import { useApplyTheme } from '@/lib/client/theme';
import { I, Toasts } from '../ui';
import { NewEmail } from './new-email';
import { SignInDialog } from '../auth/dialog';
import Link from 'next/link';
import { isEditor, SAMPLE } from './nav-items';
import { Drawer, Rail } from './rail';
import { TopBar } from './top-bar';
/** Browser mode, said once and in plain words. Nothing pretends to be saved in an account while it is on. */
const BrowserMode = () => <p role="alert" className="flex shrink-0 items-center gap-2 border-b border-note-line bg-note px-4 py-1.5 text-xs text-note-ink md:h-7 md:py-0"><I n="alert-triangle" size={14} /><span className="md:truncate"><b className="font-semibold">Browser mode.</b> This server has no database, so accounts are off. Emails you make stay in this browser and are gone if you clear its data.</span></p>;
/** A test site without a database. Everything works, and nothing is promised to last. */
const DemoMode = () => <p role="status" className="flex shrink-0 items-center gap-2 border-b border-line bg-raised px-4 py-1.5 text-xs text-soft md:h-7 md:py-0"><I n="info" size={14} /><span className="md:truncate"><b className="font-semibold">Demo mode.</b> This test site has no database yet, so saved work is temporary and can disappear. Export what you want to keep.</span></p>;
/** Words of the admins for everyone. Closing one hides it in this browser. */
const Notices = () => { const l = app.use((s) => s.site.notices), shut = local.use((s) => s.shutNotices), show = l.filter((n) => !shut.includes(n.id)); return show.length ? <div role="region" aria-label="Notices">{show.map((n) => <p key={n.id} className={`flex items-center gap-2 border-b px-4 py-1.5 text-sm ${n.tone === 'warn' ? 'border-note-line bg-note text-note-ink' : 'border-line bg-raised'}`}><I n={n.tone === 'warn' ? 'alert-triangle' : 'info'} size={15} /><span className="flex-1">{n.body}</span><button className="btn btn-ghost btn-icon !h-7 !w-7" aria-label="Close this notice" onClick={() => local.set({ shutNotices: [...shut, n.id].slice(-20) })}><I n="close" size={12} /></button></p>)}</div> : null; };
/** Stands on every page of the sample workspace, the editor included. */
const SampleMode = () => { const [busy, setBusy] = useState(''), path = usePathname(), go = async (w: 'leave' | 'remove') => { setBusy(w); if (!(await sampleWorkspace(w))) setBusy(''); }, b = 'rounded px-1.5 py-0.5 font-medium underline underline-offset-2 hover:no-underline disabled:opacity-50'; return <div role="region" aria-label="Sample data" className="flex shrink-0 flex-wrap items-center gap-x-1 gap-y-0.5 border-b border-note-line bg-note px-4 py-1.5 text-xs text-note-ink md:h-7 md:flex-nowrap md:py-0"><I n="info" size={14} /><span className="mr-2 ml-1 md:truncate"><b className="font-semibold">Sample data.</b> Everything here is invented, and nothing is ever sent.</span>{SAMPLE.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined} className={`${b} max-lg:hidden`}>{l}</Link>)}<span className="flex-1" /><button className={b} disabled={!!busy} onClick={() => void go('leave')}>{busy === 'leave' ? 'Leaving' : 'Back to my workspace'}</button><button className={b} disabled={!!busy} onClick={() => void go('remove')}>{busy === 'remove' ? 'Removing' : 'Remove sample data'}</button></div>; };
/** Lists use the width of the window. Pages made of text and forms stay narrow enough to read. */
const WIDE = /^\/(app|emails|assets|collections|blocks|editor)/;
const FOOT = [['/pricing', 'Pricing'], ['/help', 'Help'], ['/terms', 'Terms'], ['/privacy', 'Privacy']] as const;
const Foot = () => <footer className="mt-16 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line pt-5 text-xs text-muted"><span className="mr-auto">Gr8r Email Studio</span>{FOOT.map(([h, l]) => <Link key={h} href={h} className="py-1 hover:text-ink">{l}</Link>)}</footer>;
/** One frame for the whole application: a bar at the top and a rail at the side. The editor brings its own bar and rail and takes the full window. */
export function Shell({ children }: { children: ReactNode }) {
  useEffect(() => { boot(); }, []); useApplyTheme();
  const path = usePathname(), full = isEditor(path), storage = app.use((s) => s.storage), temporary = app.use((s) => s.temporary), sample = app.use((s) => !!s.user?.sample), notice = !storage ? <BrowserMode /> : temporary ? <DemoMode /> : sample ? <SampleMode /> : null;
  return <div className={`flex flex-col ${full ? 'h-dvh' : 'min-h-dvh'}`} style={{ '--top': notice ? '76px' : '48px' } as never}><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded-md focus:bg-accent-strong focus:px-3 focus:py-2 focus:text-white">Skip to content</a>
    <Notices />{full ? notice : <div className="sticky top-0 z-40"><TopBar />{notice}</div>}
    <div className="flex min-h-0 flex-1">{!full && <Suspense fallback={<span className="hidden w-[52px] shrink-0 border-r border-line md:block" />}><Rail /></Suspense>}<main id="main" tabIndex={-1} className={`min-w-0 flex-1 outline-none ${full ? 'flex min-h-0 flex-col' : ''}`}>{full ? children : <div className={`w-full px-4 pt-5 pb-10 sm:px-6 lg:px-8 ${WIDE.test(path) ? 'max-w-[1680px]' : 'max-w-[1120px]'}`}>{children}<Foot /></div>}</main></div>
    <Drawer /><NewEmail /><SignInDialog /><Toasts /></div>;
}
export const MenuButton = () => <button className="btn btn-ghost btn-icon md:hidden" aria-label="Open navigation" onClick={() => app.set({ drawer: true })}><I n="menu" size={18} /></button>;
