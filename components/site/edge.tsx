'use client';
import { useEffect, useRef, type ReactNode } from 'react';
/** The hot line around a frame. Its light walks along the line, but only while somebody can see it. */
export function Stroke() {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => { const o = new IntersectionObserver((all) => el.current?.toggleAttribute('data-seen', all[all.length - 1].isIntersecting)); o.observe(el.current!); return () => o.disconnect(); }, []);
  return <span ref={el} className="stroke" aria-hidden />;
}
/** The one frame of the website: round corners, a little room, and what is shown inside it. The label says what was measured. */
export const Edge = ({ label, className = '', children }: { label?: ReactNode; className?: string; children: ReactNode }) => <div className={`edge mat min-w-0 ${className}`}><Stroke />{label && <span className="site-size" aria-hidden>{label}</span>}{children}</div>;
