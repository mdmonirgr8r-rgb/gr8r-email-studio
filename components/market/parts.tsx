'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/client/app';
import { money, type Check, type Offer } from '@/lib/market';
import { asPhone } from '@/lib/email/simulate';
import { I } from '../ui';
const kept = new Map<string, Promise<string>>();
/** The finished email as a page. Asked for once, and kept while the site is open. */
export const pageOf = (path: string) => { let p = kept.get(path); if (!p) { p = api<{ html: string }>(path).then((r) => r.html); p.catch(() => kept.delete(path)); kept.set(path, p); if (kept.size > 60) kept.delete(kept.keys().next().value!); } return p; };
/** An email in a closed frame: no scripts, no forms, and links go nowhere. */
export function MailFrame({ path, title, width, height, className = '' }: { path: string; title: string; width: number | string; height: number | string; className?: string }) {
  const [html, setHtml] = useState(''), [bad, setBad] = useState(''); useEffect(() => { let on = true; setBad(''); pageOf(path).then((h) => on && setHtml(h), (e) => on && setBad((e as Error).message)); return () => { on = false; }; }, [path]);
  return bad ? <p role="alert" className="p-6 text-sm text-bad">{bad}</p> : <iframe title={title} sandbox="" srcDoc={html ? (typeof width === 'number' && width < 480 ? asPhone(html) : html) : '<!doctype html><title>Loading</title>'} className={`block max-w-full bg-white ${className}`} style={{ width, height, border: 0 }} />;
}
const W = 640;
export function OfferCard({ t, href }: { t: Offer; href?: string }) {
  const box = useRef<HTMLSpanElement>(null), [w, setW] = useState(0), [see, setSee] = useState(false); useEffect(() => { const el = box.current!, r = new ResizeObserver(() => setW(el.clientWidth)), o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSee(true); o.disconnect(); } }, { rootMargin: '200px' }); r.observe(el); o.observe(el); return () => { r.disconnect(); o.disconnect(); }; }, []);
  return <Link href={href ?? `/market/${t.id}`} className="group block"><span ref={box} aria-hidden className="relative block aspect-[4/5] overflow-hidden rounded-lg border border-line bg-subtle group-hover:border-strong">{see && w > 0 && <span inert className="pointer-events-none absolute top-0 left-0 block origin-top-left" style={{ transform: `scale(${w / W})`, width: W, height: (w * 1.25) / (w / W) }}><MailFrame path={`market/preview?id=${t.id}`} title="" width={W} height="100%" className="!max-w-none" /></span>}</span><span className="mt-2 flex items-baseline gap-2"><span className="truncate text-sm font-medium">{t.name}</span><span className="ml-auto shrink-0 text-xs text-muted">{money(t.price)}</span></span><span className="block truncate text-xs text-muted">{t.creator}{t.stars ? `, ${t.stars} of 5` : ''}{t.ai ? ', made with AI' : ''}</span></Link>;
}
export const Checks = ({ list }: { list: Check[] }) => <ul className="divide-y divide-line rounded-lg border border-line">{list.map((c) => <li key={c.id} className="flex items-start gap-2.5 px-3 py-2 text-sm"><span className={`mt-0.5 ${c.ok ? 'text-ok-deep' : 'text-bad'}`}><I n={c.ok ? 'circle-check' : 'alert-triangle'} size={15} /></span><span className="min-w-0 flex-1"><span className="block font-medium">{c.name}<span className="sr-only">{c.ok ? ', passed' : ', failed'}</span></span><span className="block text-xs break-words text-muted">{c.text}</span></span></li>)}</ul>;
export const Stars = ({ n }: { n: number }) => <span role="img" aria-label={`${n} of 5 stars`} className="inline-flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= Math.round(n) ? 'text-accent-strong' : 'text-faint'}><I n="star" size={13} style={i <= Math.round(n) ? 'fill' : 'outline'} /></span>)}</span>;
