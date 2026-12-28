'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { app, local } from '@/lib/client/app';
import { look, useTheme } from '@/lib/client/theme';
import { I } from '../ui';
import { Logo } from './logo';
import { BRAND, END, isHere, MAIN, MANAGE, SELL, TEAM, type Place } from './nav-items';
import { Workspace } from './workspace';
/** Runs before the first paint, so a sidebar that was closed does not open for a moment on every page. */
export const SIDE_FIRST = `try{if(JSON.parse(localStorage.getItem('gr8r.email.local')).sideSmall)document.documentElement.dataset.side='small'}catch(e){}`;
/** The active place is drawn in the duotone style of the Gr8r library, the others as outlines. */
function Item({ to: [href, label, icon], small, done }: { to: Place; small?: boolean; done?: () => void }) {
  const on = isHere(usePathname(), href);
  return <Link href={href} onClick={done} aria-current={on ? 'page' : undefined} title={small ? label : undefined} className={`g-item flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors ${on ? 'bg-subtle font-medium text-ink' : 'text-soft hover:bg-subtle hover:text-ink'}`}><span className="shrink-0"><I n={icon} size={17} style={on ? 'duotone' : 'outline'} color={on ? '#fe370b' : undefined} /></span><span className="g-name truncate">{label}</span></Link>;
}
/** The groups are the same on every screen. */
function Groups({ small, done }: { small?: boolean; done?: () => void }) {
  const user = app.use((s) => s.user), market = app.use((s) => s.site.flags.market), own = [...(market && user?.sells ? [SELL] : []), ...(user && (user.team || user.teams) ? [TEAM] : [])], list = (l: readonly Place[]) => <div className="grid gap-px">{l.map((p) => <Item key={p[0]} to={p} small={small} done={done} />)}</div>, head = (t: string) => <p className="g-head px-2.5 pt-4 pb-1 text-xs text-muted"><span className="g-name">{t}</span></p>;
  return <>{list(MAIN)}{own.length > 0 && <div className="mt-px">{list(own)}</div>}{head('Brand')}{list(BRAND)}{head('Manage')}{list(MANAGE)}</>;
}
/** The one menu of the app. It closes to icons, and then the name of each shows in a tooltip. */
export function Side() {
  const user = app.use((s) => s.user), ready = app.use((s) => s.ready), small = local.use((s) => s.sideSmall), dark = useTheme() === 'dark'; useEffect(() => { if (small) document.documentElement.dataset.side = 'small'; else delete document.documentElement.dataset.side; }, [small]);
  const b = 'grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted hover:bg-subtle hover:text-ink';
  return <aside aria-label="Sidebar" className="g-side sticky top-0 z-[45] hidden h-dvh shrink-0 flex-col border-r border-line bg-canvas md:flex">
    <div className="g-top flex h-12 shrink-0 items-center px-3"><Link href="/app" className="flex min-w-0 items-center gap-2.5 rounded-md p-0.5" aria-label="Gr8r Email Studio home"><Logo size={24} /><span className="g-name truncate text-sm font-semibold tracking-[-0.01em]">Gr8r Email Studio</span></Link></div>
    <div className="px-3 pt-1"><Workspace /><button className="g-new btn btn-dark mt-2 w-full" title={small ? 'New email' : undefined} onClick={() => app.set({ creating: true })}><I n="plus" size={15} /><span className="g-name">New email</span></button></div>
    <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [scrollbar-width:none]"><Groups small={small} /></nav>
    <div className="grid gap-px border-t border-line px-3 pt-2 pb-1">{END.filter(([h]) => h !== '/account' || (ready && user)).map((p) => <Item key={p[0]} to={p} small={small} />)}</div>
    <div className="g-foot flex items-center gap-1 px-3 pb-2"><button aria-label={small ? 'Open the sidebar' : 'Close the sidebar'} aria-expanded={!small} title={small ? 'Open the sidebar' : 'Close the sidebar'} className={b} onClick={() => local.set({ sideSmall: !small })}><span className={small ? 'rotate-180' : ''}><I n="chevrons-left" size={16} /></span></button><button aria-label={dark ? 'Use the light theme' : 'Use the dark theme'} title={dark ? 'Use the light theme' : 'Use the dark theme'} className={b} onClick={() => look.set({ theme: dark ? 'light' : 'dark' })}><I n={dark ? 'sun' : 'moon'} size={16} /></button></div>
  </aside>;
}
/** The same menu on a phone. */
export function Drawer() {
  const drawer = app.use((s) => s.drawer), user = app.use((s) => s.user), ready = app.use((s) => s.ready), panel = useRef<HTMLDialogElement>(null), close = () => app.set({ drawer: false });
  useEffect(() => { const d = panel.current!; if (drawer && !d.open) d.showModal(); if (!drawer && d.open) d.close(); }, [drawer]);
  useEffect(() => { const m = matchMedia('(min-width:768px)'), f = () => m.matches && app.set({ drawer: false }); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return <dialog ref={panel} aria-label="Navigation" onClose={close} onClick={(e) => e.target === panel.current && close()} className="m-0 h-dvh max-h-none w-[280px] bg-canvas p-0 text-ink"><div className={`flex h-full flex-col ${drawer ? 'drawer' : ''}`}>
    <div className="flex h-12 shrink-0 items-center justify-between border-b border-line pr-2 pl-4"><span className="flex items-center gap-2.5"><Logo size={24} /><span className="text-sm font-semibold">Gr8r Email Studio</span></span><button className="btn btn-ghost btn-icon" aria-label="Close navigation" onClick={close}><I n="close" /></button></div>
    {drawer && <><div className="px-3 pt-3"><button className="btn btn-dark w-full" onClick={() => app.set({ drawer: false, creating: true })}><I n="plus" size={15} />New email</button></div>
      <nav aria-label="All pages" className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [&_a]:h-10"><Groups done={close} /></nav>
      <div className="grid gap-px border-t border-line p-3 [&_a]:h-10">{END.filter(([h]) => h !== '/account' || user).map((p) => <Item key={p[0]} to={p} done={close} />)}{ready && !user && <Item to={['/signin', 'Sign in', 'login']} done={close} />}</div></>}
  </div></dialog>;
}
