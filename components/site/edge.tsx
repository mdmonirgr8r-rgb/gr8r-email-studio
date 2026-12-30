'use client';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
/** Sets data-seen while somebody can see the element. Everything that moves by itself waits for it. */
export function useSeen<T extends Element>() {
  const el = useRef<T>(null);
  useEffect(() => { const o = new IntersectionObserver((all) => el.current?.toggleAttribute('data-seen', all[all.length - 1].isIntersecting)); o.observe(el.current!); return () => o.disconnect(); }, []);
  return el;
}
/** The hot line around a frame. Its light walks along the line, but only while somebody can see it. */
export function Stroke() { return <span ref={useSeen<HTMLSpanElement>()} className="stroke" aria-hidden />; }
/** The one frame of the website: square, with a handle on each corner, a little room, and what is shown inside it. The label says what was measured. */
export const Edge = ({ label, className = '', children }: { label?: ReactNode; className?: string; children: ReactNode }) => <div className={`edge mat min-w-0 ${className}`}><Stroke />{label && <span className="site-size" aria-hidden>{label}</span>}{children}</div>;
/** A picture made of parts that move. Out of sight it stands still. */
export function Live({ className = '', style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) { return <div ref={useSeen<HTMLDivElement>()} aria-hidden className={`live ${className}`} style={style}>{children}</div>; }
