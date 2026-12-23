'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { app } from '@/lib/client/app';
import { load } from '@/lib/client/email-data';
import { useProviders } from '../email/ai';
import { useStart } from '../email/pages/shared';
import { I } from '../ui';
export const Logo = ({ size = 26 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="9" fill="#FE370B" /><path d="M9 7v11a7 7 0 0 0 7 7h7v-5.500h-6A2.500 2.500 0 0 1 14.500 17V7Z" fill="#fff" /><circle cx="21" cy="11" r="4" fill="#FFF0EC" /></svg>;
type Item = readonly [string, string, string, string];
/** Nine pages, one name for each. AI Studio joins them once there is an AI to work with. */
const GROUPS: readonly (readonly [string, readonly Item[]])[] = [
  ['Emails', [['/', 'Overview', 'home', '#625BEE'], ['/emails', 'Emails', 'mail', '#F2553D'], ['/templates', 'Templates', 'template', '#2F7BFF'], ['/collections', 'Collections', 'folder', '#E08A00']]],
  ['Design', [['/brand', 'Brand kit', 'palette', '#E5489B'], ['/blocks', 'Saved blocks', 'bookmark', '#8C5BEE'], ['/assets', 'Assets', 'image', '#12A594']]],
  ['Sending', [['/campaigns', 'Campaigns', 'send', '#1F5BEA'], ['/connections', 'Connections', 'plug', '#12A594']]],
];
export const useGroups = () => { const ai = !!useProviders()?.length, user = app.use((s) => s.user); useEffect(() => { if (user) void load('connections'); }, [user]); return ai ? [...GROUPS.slice(0, 2), ['Sending and AI', [...GROUPS[2][1], ['/ai', 'AI Studio', 'ai-sparkle', '#625BEE'] as Item]] as const] : GROUPS; };
export const isHere = (path: string, h: string) => (h === '/' ? path === '/' : path === h || path.startsWith(`${h}/`));
export const isEditor = (path: string) => path.startsWith('/editor/');
/** Wide shows names in groups. In the editor it is a rail of icons, so the email gets the room. */
function Links({ wide }: { wide: boolean }) {
  const path = usePathname(), user = app.use((s) => s.user), ready = app.use((s) => s.ready), groups = useGroups(), { busy, start } = useStart(), close = () => app.set({ drawer: false });
  const item = ([h, label, icon, color]: Item, extra?: React.ReactNode) => { const on = isHere(path, h); return <Link key={h} href={h} onClick={close} aria-current={on ? 'page' : undefined} aria-label={wide ? undefined : label} className={wide ? `flex h-8 items-center gap-2.5 rounded-md px-2 text-sm transition-colors ${on ? 'bg-accent-soft font-medium text-ink' : 'text-[#4a4a4a] hover:bg-subtle hover:text-ink'}` : 'nav justify-center px-0'}>{wide ? <I n={icon} size={16} color={on ? '#fe370b' : undefined} /> : <I n={icon} size={18} style="duotone" color={on ? '#FE370B' : color} />}{wide && <span className="truncate">{label}</span>}{wide && extra}</Link>; };
  return <>{wide && <div className="px-3 pt-1"><button className="btn w-full bg-accent-strong text-white hover:bg-accent-press" disabled={!!busy} onClick={() => { close(); void start({}); }}><I n="plus" size={15} />{busy ? 'Opening' : 'New email'}</button></div>}
    <nav aria-label="Email Studio" className={`min-h-0 flex-1 overflow-y-auto pb-4 ${wide ? 'px-3' : 'px-2'}`}>{groups.map(([g, l]) => <div key={g} role="group" aria-label={g} className={wide ? 'mt-5' : 'mt-4 first:mt-1'}>{wide ? <p aria-hidden className="px-2 pb-1 text-xs text-muted">{g}</p> : <div className="mx-2 mb-2 border-t border-line first:hidden" />}<div className="grid gap-px">{l.map((x) => item(x))}</div></div>)}</nav>
    <div className={`grid gap-px border-t border-line py-3 ${wide ? 'px-3' : 'px-2'}`}>{user ? item(['/account', user.name, 'user', '#3D4663'], <span className="ml-auto text-xs text-muted">{user.plan === 'pro' ? 'Pro' : 'Free'}</span>) : ready ? item(['/signin', 'Sign in', 'login', '#3D4663']) : <span aria-hidden className="block h-8" />}
      {ready && user?.plan !== 'pro' && <Link href="/pro" aria-label={wide ? undefined : 'Get Pro'} className="btn btn-dark mt-2 px-0" onClick={close}><I n="ai-sparkle" style="fill" size={15} />{wide && 'Get Pro'}</Link>}</div></>;
}
export function Sidebar() {
  const slim = isEditor(usePathname()), [tip, setTip] = useState<{ t: string; y: number } | null>(null), drawer = app.use((s) => s.drawer), panel = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = panel.current!; if (drawer && !d.open) d.showModal(); if (!drawer && d.open) d.close(); }, [drawer]);
  useEffect(() => { const m = matchMedia('(min-width:1024px)'), f = () => m.matches && app.set({ drawer: false }); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const show = (e: React.SyntheticEvent) => { const a = (e.target as HTMLElement).closest?.('[aria-label]'); if (!slim || !a || a.tagName !== 'A') { setTip(null); return; } const r = a.getBoundingClientRect(); setTip({ t: a.getAttribute('aria-label')!, y: r.top + r.height / 2 }); };
  return <><aside aria-label="Workspace" onPointerOver={show} onPointerLeave={() => setTip(null)} onFocus={show} onBlur={() => setTip(null)} className={`g-rail sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-canvas lg:flex ${slim ? 'z-[45] w-14' : 'w-[216px]'}`}><div className={`flex h-14 shrink-0 items-center ${slim ? 'justify-center' : 'px-4'}`}><Link href="/" className="flex items-center gap-2.5 rounded-md" aria-label="Gr8r Email Studio home"><Logo size={slim ? 28 : 26} />{!slim && <span className="text-[15px] font-semibold tracking-[-0.01em]">Gr8r Email Studio</span>}</Link></div><Links wide={!slim} />{tip && <span aria-hidden className="pop-in pointer-events-none fixed left-[62px] z-[90] flex h-7 -translate-y-1/2 items-center rounded-md bg-[#2c2d33] px-2.5 text-xs font-medium whitespace-nowrap text-white shadow-pop" style={{ top: tip.y }}>{tip.t}</span>}</aside>
    <dialog ref={panel} aria-label="Navigation" onClose={() => app.set({ drawer: false })} onClick={(e) => e.target === panel.current && app.set({ drawer: false })} className="m-0 h-dvh max-h-none w-[272px] bg-canvas p-0 text-ink"><div className={`flex h-full flex-col ${drawer ? 'drawer' : ''}`}><div className="flex h-14 shrink-0 items-center justify-between pr-2 pl-4"><span className="flex items-center gap-2.5"><Logo /><span className="text-[15px] font-semibold">Gr8r Email Studio</span></span><button className="btn btn-ghost btn-icon" aria-label="Close navigation" onClick={() => app.set({ drawer: false })}><I n="close" /></button></div>{drawer && <Links wide />}</div></dialog></>;
}
