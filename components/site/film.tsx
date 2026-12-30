'use client';
import { useEffect, useRef } from 'react';
import { preload } from 'react-dom';
/** A silent film that plays by itself, again and again, as long as somebody can see it. People who asked for less motion see its first picture, which also lies behind the film, so the frame is never empty. `src` is the address without its ending. */
export function Film({ src, poster, label, className = '' }: { src: string; poster: string; label: string; className?: string }) {
  const v = useRef<HTMLVideoElement>(null); preload(poster, { as: 'image', fetchPriority: 'high' });
  useEffect(() => { const el = v.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) void el.play().catch(() => undefined); else el.pause(); }, { threshold: .05 }); o.observe(el); return () => o.disconnect(); }, []);
  return <video ref={v} poster={poster} width={1440} height={900} muted loop playsInline disablePictureInPicture preload="none" aria-label={label} className={`bg-cover ${className}`} style={{ backgroundImage: `url(${poster})` }}><source src={`${src}.webm`} type="video/webm" /><source src={`${src}.mp4`} type="video/mp4" /></video>;
}
