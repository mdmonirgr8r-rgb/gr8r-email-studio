'use client';
import { useEffect, useRef, useState } from 'react';
import { I } from '../ui';
/** A silent film. It plays only while somebody can see it, and never by itself for people who asked for less motion. The button stops it at any time. */
/** `src` is the address without its ending. */
export function Film({ src, poster, label }: { src: string; poster: string; label: string }) {
  const v = useRef<HTMLVideoElement>(null), stopped = useRef(false), [on, setOn] = useState(false);
  useEffect(() => { const el = v.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) el.pause(); else if (!stopped.current) void el.play().catch(() => undefined); }, { threshold: .35 }); o.observe(el); return () => o.disconnect(); }, []);
  return <div className="relative"><video ref={v} poster={poster} width={1440} height={900} muted loop playsInline preload="none" aria-label={label} onPlay={() => setOn(true)} onPause={() => setOn(false)} className="block w-full rounded-[2px]" style={{ height: 'auto' }}><source src={`${src}.webm`} type="video/webm" /><source src={`${src}.mp4`} type="video/mp4" /></video>
    <button className="btn btn-dark absolute right-3 bottom-3 !h-11 !w-11 !p-0" aria-label={on ? 'Stop the film' : 'Play the film'} onClick={() => { const el = v.current!; stopped.current = on; if (on) el.pause(); else void el.play().catch(() => undefined); }}><I n={on ? 'stop' : 'play'} size={18} /></button></div>;
}
