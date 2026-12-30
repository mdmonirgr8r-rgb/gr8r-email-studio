'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useApplyTheme } from '@/lib/client/theme';
import { I } from '../ui';
import { Stroke } from './edge';
const signedIn = () => /(?:^|; )gr8r_in=1/.test(document.cookie), never = () => () => {};
export const useSignedIn = () => useSyncExternalStore(never, signedIn, () => false);
/** Keeps the look that was chosen for the app, so going back shows it at once. The script of the layout only runs on a full load. */
export function Look() { useApplyTheme(); return null; }
export function AccountLinks() { const on = useSignedIn(); return on ? <Link href="/app" className="btn btn-hot !h-full !px-6 max-[399px]:!px-4"><Stroke />Open the app</Link> : <><Link href="/signin" className="btn btn-ghost !h-full !px-5 !text-[15px] !text-soft hover:!text-ink max-sm:hidden">Sign in</Link><Link href="/app?new" className="btn btn-hot !h-full !px-6 !text-[15px] max-[399px]:!px-4"><Stroke />Start free</Link></>; }
export function MobileMenu({ links }: { links: readonly (readonly [string, string])[] }) {
  const [open, setOpen] = useState(false), path = usePathname(), box = useRef<HTMLDialogElement>(null), on = useSignedIn(); useEffect(() => setOpen(false), [path]); useEffect(() => { const d = box.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <><button className="btn btn-ghost btn-icon !h-full !w-14 md:hidden" aria-label="Open the menu" aria-expanded={open} onClick={() => setOpen(true)}><I n="menu" size={20} /></button><dialog ref={box} aria-label="Menu" onClose={() => setOpen(false)} onClick={(e) => e.target === box.current && setOpen(false)} className="m-0 ml-auto h-dvh max-h-none w-[min(320px,88vw)] bg-canvas p-5 text-ink"><div className="flex justify-end"><button className="btn btn-ghost btn-icon !h-10 !w-10" aria-label="Close the menu" onClick={() => setOpen(false)}><I n="close" size={18} /></button></div><nav aria-label="Pages" className="mt-2 grid">{[...links, ...(on ? [] : [['/signin', 'Sign in'] as const])].map(([h, l]) => <Link key={h} href={h} className="border-b border-line py-3.5 text-lg font-medium" aria-current={path === h ? 'page' : undefined}>{l}</Link>)}</nav></dialog></>;
}
/** Goes to the template and opens it in the editor at once, with or without an account. */
export function UseTemplate({ id, pro, className = 'btn btn-dark !h-11 !px-5 !text-[15px]' }: { id: string; pro: boolean; className?: string }) { return <Link href={`/app/templates?use=${id}`} prefetch={false} className={className}>{pro ? 'Use this template with Pro' : 'Use this template'}</Link>; }
