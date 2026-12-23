'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { app } from '@/lib/client/app';
import { look, useTheme } from '@/lib/client/theme';
import { I } from '../ui';
import { Logo } from './logo';
import { isHere, MAIN, SENDING, TOOLS, type Place } from './nav-items';
const cell = 'grid h-9 w-9 place-items-center rounded-md transition-colors';
/** The active place is drawn in the duotone style of the Gr8r library, the others as outlines. */
function RailLink({ to: [href, label, icon], on }: { to: Place; on: boolean }) {
  return <Link href={href} aria-label={label} aria-current={on ? 'page' : undefined} className={`${cell} ${on ? 'bg-subtle text-ink' : 'text-muted hover:bg-subtle hover:text-ink'}`}><I n={icon} size={18} style={on ? 'duotone' : 'outline'} color={on ? '#fe370b' : undefined} /></Link>;
}
const Line = () => <span aria-hidden className="my-1.5 h-px w-5 bg-line" />;
/** A narrow rail of icons. The name of each one shows beside it on hover and on keyboard focus. */
export function Rail() {
  const path = usePathname(), trash = useSearchParams().get('show') === 'trash', user = app.use((s) => s.user), ready = app.use((s) => s.ready), storage = app.use((s) => s.storage), dark = useTheme() === 'dark', [tip, setTip] = useState<{ t: string; y: number } | null>(null);
  const show = (e: React.SyntheticEvent) => { const a = (e.target as HTMLElement).closest?.('[aria-label]'); if (!a || !/^(A|BUTTON)$/.test(a.tagName)) { setTip(null); return; } const r = a.getBoundingClientRect(); setTip({ t: a.getAttribute('aria-label')!, y: r.top + r.height / 2 }); };
  return <aside aria-label="Workspace" onPointerOver={show} onPointerLeave={() => setTip(null)} onFocus={show} onBlur={() => setTip(null)} onClick={() => setTip(null)} className="g-rail sticky top-(--top) z-[35] hidden h-[calc(100dvh-var(--top))] w-[52px] shrink-0 flex-col items-center gap-0.5 overflow-y-auto border-r border-line bg-canvas py-2 [scrollbar-width:none] md:flex">
    <button aria-label="New email" className={`${cell} border border-line hover:border-line-strong hover:bg-subtle`} onClick={() => app.set({ creating: true })}><I n="plus" size={17} /></button><Line />
    <nav aria-label="Workspace tools" className="grid gap-0.5">{TOOLS.map((t) => <RailLink key={t[0]} to={t} on={isHere(path, t[0]) && !(t[0] === '/emails' && trash)} />)}</nav><Line /><RailLink to={SENDING[4]} on={isHere(path, '/connections')} />
    <span className="flex-1" />
    {user && <RailLink to={['/emails?show=trash', 'Trash', 'trash']} on={path === '/emails' && trash} />}
    <button aria-label={dark ? 'Use the light theme' : 'Use the dark theme'} className={`${cell} text-muted hover:bg-subtle hover:text-ink`} onClick={() => look.set({ theme: dark ? 'light' : 'dark' })}><I n={dark ? 'sun' : 'moon'} size={17} /></button>
    {ready && user && <RailLink to={['/account', 'Settings', 'settings']} on={isHere(path, '/account')} />}
    {ready && storage && user?.plan !== 'pro' && <RailLink to={['/pro', 'Get Pro', 'crown']} on={isHere(path, '/pro')} />}
    {tip && <span aria-hidden className="pop-in pointer-events-none fixed left-[58px] z-[90] flex h-7 -translate-y-1/2 items-center rounded-md bg-overlay px-2.5 text-xs font-medium whitespace-nowrap text-white shadow-pop" style={{ top: tip.y }}>{tip.t}</span>}
  </aside>;
}
/** On a phone the bar and the rail become one list with names. */
export function Drawer() {
  const path = usePathname(), drawer = app.use((s) => s.drawer), user = app.use((s) => s.user), ready = app.use((s) => s.ready), panel = useRef<HTMLDialogElement>(null), close = () => app.set({ drawer: false });
  useEffect(() => { const d = panel.current!; if (drawer && !d.open) d.showModal(); if (!drawer && d.open) d.close(); }, [drawer]);
  useEffect(() => { const m = matchMedia('(min-width:768px)'), f = () => m.matches && app.set({ drawer: false }); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const row = ([h, label, icon]: Place, on = isHere(path, h)) => <Link key={h} href={h} onClick={close} aria-current={on ? 'page' : undefined} className={`flex h-10 items-center gap-3 rounded-md px-2.5 text-sm ${on ? 'bg-subtle font-medium text-ink' : 'text-soft hover:bg-subtle hover:text-ink'}`}><I n={icon} size={17} style={on ? 'duotone' : 'outline'} color={on ? '#fe370b' : undefined} /><span className="truncate">{label}</span></Link>;
  return <dialog ref={panel} aria-label="Navigation" onClose={close} onClick={(e) => e.target === panel.current && close()} className="m-0 h-dvh max-h-none w-[280px] bg-canvas p-0 text-ink"><div className={`flex h-full flex-col ${drawer ? 'drawer' : ''}`}>
    <div className="flex h-12 shrink-0 items-center justify-between border-b border-line pr-2 pl-4"><span className="flex items-center gap-2.5"><Logo size={24} /><span className="text-sm font-semibold">Gr8r Email Studio</span></span><button className="btn btn-ghost btn-icon" aria-label="Close navigation" onClick={close}><I n="close" /></button></div>
    {drawer && <><div className="px-3 pt-3"><button className="btn btn-dark w-full" onClick={() => app.set({ drawer: false, creating: true })}><I n="plus" size={15} />New email</button></div>
      <nav aria-label="All pages" className="min-h-0 flex-1 overflow-y-auto px-3 py-3"><div className="grid gap-px">{MAIN.map((p) => row(p))}</div><div className="my-2 h-px bg-line" /><div className="grid gap-px">{TOOLS.map((p) => row(p))}</div><div className="my-2 h-px bg-line" /><div className="grid gap-px">{SENDING.slice(1).map((p) => row(p))}</div></nav>
      <div className="grid gap-px border-t border-line p-3">{user ? row(['/account', user.name, 'user']) : ready && row(['/signin', 'Sign in', 'login'])}{ready && user?.plan !== 'pro' && row(['/pro', 'Get Pro', 'crown'])}</div></>}
  </div></dialog>;
}
