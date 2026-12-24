'use client';
import { useEffect, useRef, useState } from 'react';
import { film, type Film } from '@/lib/client/motion';
import { motionKey, type Motion } from '@/lib/email/motion';
/** Plays an animation on the canvas until its GIF is made. People who asked for less motion see the first picture. */
export function Player({ m, radius }: { m: Motion; radius?: React.CSSProperties['borderRadius'] }) {
  const cv = useRef<HTMLCanvasElement>(null), [f, setF] = useState<Film | null>(null), [bad, setBad] = useState(''), key = motionKey(m);
  useEffect(() => { let on = true; setBad(''); film(m).then((x) => on && setF(x), (e) => on && setBad((e as Error).message)); return () => { on = false; }; }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = cv.current; if (!f || !c) return; const g = c.getContext('2d')!; let i = 0, t: ReturnType<typeof setTimeout>; const step = () => { f.draw(g, i); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; t = setTimeout(step, f.delays[i]); i = (i + 1) % f.delays.length; }; step(); return () => clearTimeout(t); }, [f]);
  if (bad) return <span className="grid min-h-[120px] w-full place-items-center bg-[#f1f1f3] p-4 text-center text-[13px] text-[#4a4b52]">{bad}</span>;
  return <canvas ref={cv} width={f?.w ?? 480} height={f?.h ?? 200} role="img" aria-label="Animation, plays here as it will in the email" style={{ display: 'block', width: '100%', height: 'auto', borderRadius: radius }} />;
}
