'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './letter.css';
export type Step = 'open' | 'shut' | 'fold' | 'sent';
/** The layers from the bottom up. Each picture shows one part of the same export, made by scripts/build-layers.ts. */
export const LAYERS = [['base', 'Background', 'One color from your brand kit'], ['table', 'Tables', 'The layout Outlook understands'], ['picture', 'Picture', 'Described, in case it does not load'], ['words', 'Words', 'Real text, never a picture of it'], ['button', 'Button', 'A colored cell, so Outlook draws it']] as const;
/** The email of the home page and of the account pages. It is one object with four steps, and it says in words what it shows. */
export function Letter({ step = 'open', down = [], names, live, className = '', style, label = 'An email taken apart into its layers: background, tables, picture, words and button' }: { step?: Step; /** Layers that already lie on the sheet, from 1 to 4. */ down?: readonly number[]; /** Writes beside each layer what it is, or the names given here for the four that float. */ names?: boolean | readonly string[]; /** Opens on arrival and closes while the page scrolls. */ live?: boolean; className?: string; style?: CSSProperties; label?: string }) {
  return <div className={`letter ${live ? 'live' : ''} ${className}`} data-step={step} style={style}><div role="img" aria-label={label} className="letter-world">
    <svg className="net" viewBox="-100 -100 200 200" preserveAspectRatio="none" fill="none" stroke="#fff" strokeOpacity=".22"><path vectorEffect="non-scaling-stroke" d="M-50-50H50V50H-50ZM-50-50L0-104 50-50 104 0 50 50 0 104-50 50-104 0Z" /></svg><div className="env" />
    {LAYERS.map(([id], i) => <div key={id} className={`ly ly-${id}`} data-down={down.includes(i) || undefined} style={{ '--i': i } as CSSProperties}><b />{i > 0 && <img src={`/site/layers/${id}.webp`} alt="" width={820} height={1676} />}</div>)}<div className="ly ly-done" style={{ '--i': 5 } as CSSProperties}><img src="/site/layers/whole.webp" alt="" width={820} height={1676} /></div>
    <div className="half top"><i /></div><div className="half low"><i /><i /></div>{['e', 'o', 's', 'n'].map((x) => <div key={x} className={`flap ${x}`}><i /><i /></div>)}<div className="seal"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="var(--seal)" /><path d="M9 7v11a7 7 0 0 0 7 7h7v-5.500h-6A2.500 2.500 0 0 1 14.500 17V7Z" fill="var(--mark)" /><circle cx="21" cy="11" r="3" fill="var(--mark)" /></svg></div></div>
    {Array.isArray(names) ? <ul className="parts">{names.map((name: string, i: number) => name && <li key={i} data-down={down.includes(i + 1) || undefined} style={{ '--i': i + 1 } as CSSProperties}><b>{name}</b></li>)}</ul> : names && <ul className="parts" aria-label="The layers of this email">{LAYERS.map(([id, name, note], i) => <li key={id} style={{ '--i': i } as CSSProperties}><b>{name}</b><span>{note}</span></li>).reverse()}</ul>}</div>;
}
/** Turns the email a little towards the pointer. Fingers and people who asked for less motion get the still one. */
export function Tilt({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = box.current!; if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return; const on = (e: PointerEvent) => { const r = el.getBoundingClientRect(); if (r.bottom < 0) return; el.style.setProperty('--tz', String(((e.clientX - r.left - r.width / 2) / innerWidth * 9).toFixed(2))); el.style.setProperty('--tx', String((-(e.clientY - r.top - r.height / 2) / innerHeight * 6).toFixed(2))); }; addEventListener('pointermove', on, { passive: true }); return () => removeEventListener('pointermove', on); }, []);
  return <div ref={box} className={className}>{children}</div>;
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Plays the way from an open email to a sealed envelope, as soon as `go` is true. An email whose layers all lie in place folds at once. */
export function useSending(go: boolean, flat = false): Step { const [step, setStep] = useState<Step>('open'); useEffect(() => { if (!go) { setStep('open'); return; } if (calm()) { setStep('sent'); return; } setStep('shut'); const a = setTimeout(() => setStep('fold'), flat ? 60 : 900), b = setTimeout(() => setStep('sent'), flat ? 520 : 1500); return () => { clearTimeout(a); clearTimeout(b); }; }, [go]); return step; } // eslint-disable-line react-hooks/exhaustive-deps
/** The end of a page: the email closes, folds and is sealed when somebody gets there. */
export function Sending({ className, style }: { className?: string; style?: CSSProperties }) {
  const box = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false), step = useSending(seen);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); o.disconnect(); } }, { threshold: .55 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  return <div ref={box} className={className}><Letter step={step} className="white h-full" style={style} label="An email that closes, folds and goes into its envelope" /></div>;
}
