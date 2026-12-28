'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, app, boot, fail, toast } from '@/lib/client/app';
import { data, load } from '@/lib/client/email-data';
import { drafts, type DesignMeta } from '@/lib/client/email';
import { look } from '@/lib/client/theme';
import { preview, TEMPLATE_META } from '@/lib/email/templates/meta';
import { I, Popover, Segmented } from '../ui';
import { DemoButton } from '../demo';
import { Logo } from './logo';
import { Notifications } from './notifications';
export const initial = (n: string) => (n.trim()[0] ?? '?').toUpperCase();
/** A person as their own picture, or as one letter. No picture is ever invented. */
export const Avatar = ({ name, src, size = 24 }: { name: string; src?: string | null; size?: number }) => src ? <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} /> : <span aria-hidden data-i={initial(name)} className="grid shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-accent-deep before:content-[attr(data-i)]" style={{ width: size, height: size, fontSize: Math.round(size * .46) }} />;
const item = 'flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm hover:bg-subtle';
/** Search, news and the account. Everything else is in the sidebar. */
export function TopBar() {
  return <header className="flex h-12 shrink-0 items-center gap-1 border-b border-line bg-canvas pr-2 pl-2 sm:pr-4 md:pl-6 lg:pl-8">
    <button className="btn btn-ghost btn-icon md:hidden" aria-label="Open navigation" onClick={() => app.set({ drawer: true })}><I n="menu" size={18} /></button>
    <Link href="/app" className="flex shrink-0 items-center rounded-md md:hidden" aria-label="Gr8r Email Studio home"><Logo size={24} /></Link>
    <Search /><div className="ml-auto flex shrink-0 items-center gap-1"><Notifications /><Profile /></div>
  </header>;
}
/** Finds emails and templates while typing. Enter opens the full list of results. */
function Search() {
  const router = useRouter(), user = app.use((s) => s.user), all = data.use((s) => s.designs), [q, setQ] = useState(''), [open, setOpen] = useState(false), [at, setAt] = useState(-1), [mine, setMine] = useState<DesignMeta[]>([]), ref = useRef<HTMLInputElement>(null), box = useRef<HTMLFormElement>(null), id = useId();
  useSearchKey(ref);
  const hits = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), hit = (s: string) => words.every((w) => s.toLowerCase().includes(w));
    const emails = [...mine, ...(all ?? [])].filter((d) => d.kind === 'design' && !d.archivedAt && hit(`${d.name} ${d.subject} ${d.collection}`)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, words.length ? 5 : 6).map((d) => ({ id: d.id, group: words.length ? 'Emails' : 'Recent emails', name: d.name, note: d.collection || d.subject, href: `/editor/${d.id}`, img: '' }));
    const templates = words.length ? TEMPLATE_META.filter((t) => !app.get().site.hidden.includes(t.id) && hit(`${t.name} ${t.category} ${t.tags.join(' ')}`)).slice(0, 5).map((t) => ({ id: t.id, group: 'Templates', name: t.name, note: t.pro ? 'Pro' : 'Free', href: `/app/templates?open=${t.id}`, img: preview(t.id) })) : [];
    return [...emails, ...templates];
  }, [q, mine, all]);
  const start = () => { setMine(drafts()); if (user) void load('designs'); setOpen(true); }, stop = () => { setOpen(false); setAt(-1); }, go = (h: string) => { stop(); setQ(''); ref.current?.blur(); router.push(h); };
  const shown = open && (hits.length > 0 || !!q.trim());
  return <form ref={box} role="search" className="relative ml-1 min-w-0 flex-1 md:ml-0 md:max-w-[420px]" onSubmit={(e) => { e.preventDefault(); const h = hits[at]; if (h) { go(h.href); return; } stop(); router.push(`/emails?q=${encodeURIComponent(q.trim())}`); }} onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) stop(); }}>
    <span className="pointer-events-none absolute top-2 left-2.5 text-muted"><I n="search" size={15} /></span>
    <input ref={ref} type="search" role="searchbox" aria-label="Search emails and templates" aria-controls={shown ? id : undefined} autoComplete="off" placeholder="Search emails and templates" className="field h-8 border-transparent bg-subtle pr-2 pl-8 focus:bg-canvas md:pr-8" value={q} onFocus={start} onChange={(e) => { setQ(e.target.value); setAt(-1); setOpen(true); }} onKeyDown={(e) => { if (e.key === 'Escape') { stop(); return; } if (/ArrowDown|ArrowUp/.test(e.key) && hits.length) { e.preventDefault(); setAt((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + hits.length + (i < 0 && e.key === 'ArrowUp' ? 1 : 0)) % hits.length); } }} />
    <kbd aria-hidden hidden={!!q || undefined} className="pointer-events-none absolute top-1.5 right-2 hidden rounded border border-line bg-canvas px-1.5 text-2xs text-muted md:not-[[hidden]]:block">/</kbd>
    {shown && <div id={id} className="menu pop-in absolute top-full left-0 z-50 mt-1.5 w-full min-w-[min(320px,calc(100vw-16px))] max-sm:-left-16 !p-1.5">{hits.length ? <ul>{hits.map((h, i) => <li key={`${h.group}${h.id}`}>{h.group !== hits[i - 1]?.group && <p className="px-2 pt-1.5 pb-1 text-xs text-muted">{h.group}</p>}<Link href={h.href} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => { stop(); setQ(''); ref.current?.blur(); }} className={`${item} ${i === at ? 'bg-subtle' : ''}`}><span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded border border-line text-muted">{h.img ? <img src={h.img} alt="" className="h-full w-full object-cover object-top" /> : <I n="mail" size={13} />}</span><span className="min-w-0 flex-1 truncate">{h.name}</span><span className="max-w-[96px] shrink-0 truncate text-xs text-muted">{h.note}</span></Link></li>)}</ul> : <p className="px-2 py-3 text-sm text-muted">Nothing here is called “{q.trim()}”.</p>}{q.trim() && <p role="status" className="mt-1 border-t border-line px-2 pt-2 pb-1 text-xs text-muted">{hits[at] ? `Enter opens ${hits[at].name}` : 'Enter shows every result'}</p>}</div>}
  </form>;
}
/** The / key, or Ctrl K, goes to the search from anywhere outside a field. */
function useSearchKey(ref: React.RefObject<HTMLInputElement | null>) { useEffect(() => { const k = (e: KeyboardEvent) => { const m = e.metaKey || e.ctrlKey; if (!((e.key === '/' && !m) || (e.key.toLowerCase() === 'k' && m)) || (e.target as HTMLElement).closest('input,textarea,select,[contenteditable]') || document.querySelector('dialog[open]')) return; e.preventDefault(); ref.current?.focus(); ref.current?.select(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [ref]); }
export const ThemeChoice = () => { const t = look.use((s) => s.theme); return <Segmented label="Theme" value={t} options={[['light', 'Light'], ['dark', 'Dark'], ['system', 'System']]} onChange={(theme) => look.set({ theme })} />; };
function Profile() {
  const demo = app.use((s) => s.demo), temporary = app.use((s) => s.temporary), storage = app.use((s) => s.storage), user = app.use((s) => s.user), ready = app.use((s) => s.ready), router = useRouter();
  if (!ready) return <span aria-hidden className="mx-1 block h-7 w-7 rounded-full bg-subtle" />;
  if (!user) return storage && <>{demo && <DemoButton className="btn btn-dark btn-sm ml-1" />}{!temporary && <Link href="/signin" className={`btn btn-sm ml-1 ${demo ? 'btn-ghost max-sm:hidden' : 'btn-dark'}`}>Sign in</Link>}</>;
  const out = async () => { try { await api('auth/logout', 'POST'); await boot(); router.push('/app'); toast('Signed out', 'plain'); } catch (e) { fail(e); } };
  return <Popover label="Your account" width={248} triggerClass="grid h-8 w-8 place-items-center rounded-full hover:bg-subtle" trigger={<Avatar name={user.name} src={user.avatar} size={26} />}>{(done) => <div className="-m-1.5"><div className="flex items-center gap-2.5 px-2 pt-1 pb-2"><Avatar name={user.name} src={user.avatar} size={32} /><span className="min-w-0"><span className="block truncate text-sm font-medium">{user.name}</span><span className="block truncate text-xs text-muted">{user.email}</span></span></div>
    <div className="px-2 pb-2"><ThemeChoice /></div><div className="mb-1.5 h-px bg-line" />{([['/account', 'Account settings', 'settings'], ['/support', 'Help and support', 'message'], [user.plan === 'pro' ? '/account#billing' : '/pricing', user.plan === 'pro' ? 'Your Pro plan' : 'Get Pro', 'crown']] as const).map(([h, l, ic]) => <Link key={h} href={h} onClick={done} className={item}><I n={ic} size={15} />{l}</Link>)}<div className="my-1.5 h-px bg-line" /><button className={item} onClick={() => { done(); void out(); }}><I n="logout" size={15} />Sign out</button></div>}</Popover>;
}
