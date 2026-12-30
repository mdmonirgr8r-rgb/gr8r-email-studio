'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ASKED } from '@/lib/client/asked';
import { preview } from '@/lib/email/templates/meta';
import { I } from '../ui';
import { Edge } from './edge';
import { Lines } from './mono';
/** An example: its name, its first sentence, the template that shows what comes out of it, and the layers of that template. */
export interface Idea { name: string; text: string; id: string; title: string; bg: string; layers: [deep: number, kind: string, words: string][] }
/** The first sentence of an email, typed on the website. The assistant in the app has it ready, also after signing in. */
export function Ask({ ideas }: { ideas: Idea[] }) {
  const [text, setText] = useState(''), [at, setAt] = useState(0), router = useRouter(), x = ideas[at];
  return <div className="px-[var(--gut)] pt-16 pb-8 lg:pt-20 lg:pb-10"><Edge label={`Shown: the template ${x.title}`} className="mx-auto max-w-[1120px]"><div className="win"><div className="win-bar" aria-hidden><i /><i /><i /><b>AI Studio</b></div><div className="grid lg:grid-cols-[5fr_3fr]"><div className="flex min-w-0 flex-col p-4 sm:p-8"><div className="pinned mx-auto h-[220px] w-full max-w-[420px] sm:h-[320px]" style={{ background: x.bg }}><img src={preview(x.id)} alt={`${x.title}, a template`} width={840} height={1500} loading="lazy" /></div>
    <form className="ask mx-auto mt-4 w-full max-w-[560px] border border-line-strong bg-canvas p-4" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; try { sessionStorage.setItem(ASKED, text.trim()); } catch { /* A browser without storage opens the assistant empty. */ } router.push('/ai'); }}><label htmlFor="ask" className="text-sm text-muted">What should the email do?</label><textarea id="ask" rows={2} maxLength={6000} required value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell our customers that the autumn lamp is here" className="mt-1 block w-full resize-none bg-transparent text-lg leading-7 tracking-[-0.012em] placeholder:text-faint focus:outline-none" /><div className="mt-3 flex justify-end"><button className="btn btn-dark !h-10 !px-4 !text-[15px]"><I n="ai-sparkle" size={16} />Hand it to the assistant</button></div></form></div>
    <pre className="site-code layers border-t border-line lg:border-t-0 lg:border-l" tabIndex={0} role="group" aria-label={`The layers of ${x.title}`}><code><Lines n={x.layers.length} /><span>{x.layers.map(([d, k, w], i) => <span key={i}>{'  '.repeat(d)}<span className="t">{k}</span>{w && <> <span className="s">{w}</span></>}{'\n'}</span>)}</span></code></pre></div></div></Edge>
    <div role="group" aria-label="Examples" className="mx-auto mt-8 flex w-fit border border-line-strong bg-canvas p-1">{ideas.map((y, i) => <button key={y.name} type="button" aria-pressed={at === i} onClick={() => { setAt(i); setText(y.text); }} className={`h-9 px-3 text-sm transition-colors sm:px-4 sm:text-[15px] ${at === i ? 'bg-ink text-canvas' : 'text-muted hover:text-ink'}`}>{y.name}</button>)}</div></div>;
}
