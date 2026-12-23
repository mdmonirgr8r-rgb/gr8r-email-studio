'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { isEditor, isHere, useGroups } from '../layout/sidebar';
/** The nine pages as a strip under the top bar. Wide screens have the sidebar instead. */
function Strip() {
  const path = usePathname(), strip = useRef<HTMLElement>(null), groups = useGroups();
  useEffect(() => { const n = strip.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2; }, [path]);
  return <nav ref={strip} aria-label="Email Studio sections" className="sticky top-14 z-30 flex gap-1 overflow-x-auto border-b border-line bg-canvas px-3 [scrollbar-width:none] lg:hidden">{groups.flatMap(([, l]) => l.map(([h, n]) => { const on = isHere(path, h); return <Link key={h} href={h} aria-current={on ? 'page' : undefined} className={`relative flex h-11 shrink-0 items-center px-2 text-sm outline-offset-[-3px] ${on ? 'font-medium text-ink after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent' : 'text-muted hover:text-ink'}`}>{n}</Link>; }))}</nav>;
}
/** Every page sits in one column. The editor uses the whole window instead. */
export function WorkspaceFrame({ children }: { children: React.ReactNode }) { return isEditor(usePathname()) ? children : <><Strip /><div className="mx-auto w-full max-w-[1200px] px-4 pt-6 pb-20 sm:px-8">{children}</div></>; }
