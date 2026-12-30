'use client';
import { useState } from 'react';
import { FORMATS, SAMPLES } from '@/lib/site/code';
import { Edge } from './edge';
import { Lines } from './mono';
/** Colors for the parts of a tag, a text in quotes and a remark. */
const quoted = (s: string, plain: string, first = plain) => s.split(/("[^"]*")/).map((z, k) => z.startsWith('"') ? <span key={k} className="s">{z}</span> : <span key={k} className={k ? plain : first}>{z}</span>);
const paint = (s: string, id: string) => id === 'text' || id === 'zip' ? s : /json|figma|tokens/.test(id) ? s.split(/("[^"]*":)/).map((x, i) => i % 2 ? <span key={i} className="a">{x}</span> : <span key={i}>{quoted(x, '')}</span>) : s.split(/(<!--[\s\S]*?-->|^\/\/.*$|\/\*[\s\S]*?\*\/)/m).map((x, i) => i % 2 ? <span key={i} className="m">{x}</span> : x.split(/(<[^>]+>)/).map((y, j) => y.startsWith('<') ? <span key={`${i}-${j}`}>{quoted(y, 'a', 't')}</span> : <span key={`${i}-${j}`}>{quoted(y, '')}</span>));
/** The formats of the export on the right, and what is inside the chosen one on the left. */
export function Formats({ free }: { free: readonly string[] }) {
  const [at, setAt] = useState('html'), [file, code] = SAMPLES[at], name = FORMATS.find((f) => f[0] === at)![1];
  return <div className="rail grid border-t border-line lg:grid-cols-[5fr_3fr]"><div className="dots flex min-w-0 items-center max-lg:order-2 max-lg:border-t max-lg:border-line"><div className="mx-auto w-full max-w-[720px] min-w-0 px-[var(--gut)] pt-16 pb-12 lg:py-20"><Edge label="One email, cut from its export"><div className="win"><div className="win-bar" aria-hidden><i /><i /><i /><b>{file}</b></div><pre className="site-code h-[440px]" tabIndex={0} role="group" aria-label={`A part of the export as ${name}`}><code><Lines n={code.split('\n').length} /><span>{paint(code, at)}</span></code></pre></div></Edge></div></div>
    <ul aria-label="Formats" className="tour-list max-lg:flex max-lg:overflow-x-auto lg:border-l lg:border-line">{FORMATS.map(([id, n, note], i) => <li key={id} className={`max-lg:shrink-0 ${i ? 'border-line max-lg:border-l lg:border-t' : ''}`}><button aria-pressed={at === id} onClick={() => setAt(id)} className={`row flex w-full items-center justify-between gap-4 px-[var(--gut)] py-4 text-left ${at === id ? 'text-ink' : 'text-muted hover:text-ink'}`}><span><b className="block text-[17px] leading-6 font-medium tracking-[-0.015em]">{n}</b><span className="text-[15px] leading-6 whitespace-nowrap text-muted">{note}</span></span><span className={`site-size ${free.includes(id) ? '!text-ok-deep' : ''}`}>{free.includes(id) ? 'Free' : 'Pro'}</span></button></li>)}</ul></div>;
}
