'use client';
import Link from 'next/link';
import { useState } from 'react';
import { I } from '../ui';
/** Finds an answer by any word in it. */
export function HelpSearch({ list }: { list: { slug: string; title: string; text: string }[] }) {
  const [q, setQ] = useState(''), words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1), hits = words.length ? list.filter((a) => words.every((w) => `${a.title} ${a.text}`.toLowerCase().includes(w))).sort((a, b) => Number(words.some((w) => b.title.toLowerCase().includes(w))) - Number(words.some((w) => a.title.toLowerCase().includes(w)))).slice(0, 6) : [];
  return <div className="mt-7 max-w-[560px]"><div className="relative"><span className="pointer-events-none absolute top-3.5 left-4 text-muted"><I n="search" size={18} /></span><input type="search" aria-label="Search the help center" placeholder="What are you looking for?" className="field !h-12 !pl-11" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div aria-live="polite">{words.length > 0 && (hits.length ? <ul className="mt-2 rounded-[14px] border border-line">{hits.map((a) => <li key={a.slug} className="border-b border-line last:border-0"><Link href={`/help/${a.slug}`} className="block px-4 py-3 hover:bg-subtle">{a.title}</Link></li>)}</ul> : <p className="mt-3 text-muted">No answer has all of these words. Try fewer, or <Link href="/contact" className="underline underline-offset-4">write to us</Link>.</p>)}</div></div>;
}
