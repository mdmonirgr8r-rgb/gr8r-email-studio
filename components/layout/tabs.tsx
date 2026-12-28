'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PLUGS, SETTINGS, type Place } from './nav-items';
/** Pages that belong together, as tabs of one page. */
function Tabs({ label, list }: { label: string; list: readonly Place[] }) {
  const path = usePathname();
  return <nav aria-label={label} className="mb-6 flex gap-5 overflow-x-auto border-b border-line [scrollbar-width:none]">{list.map(([h, n]) => { const on = path === h; return <Link key={h} href={h} aria-current={on ? 'page' : undefined} className={`relative flex h-10 shrink-0 items-center text-sm outline-offset-[-3px] ${on ? 'font-medium text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-accent' : 'text-muted hover:text-ink'}`}>{n}</Link>; })}</nav>;
}
export const PlugTabs = () => <Tabs label="Connections" list={PLUGS} />;
export const SettingsTabs = () => <Tabs label="Settings" list={SETTINGS} />;
