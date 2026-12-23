'use client';
import { useEffect, useState } from 'react';
/** Draws the same clock the server renders as a GIF, so the canvas does not request a new file every second. */
export const left = (to: string, now: number) => { const s = Math.max(0, Math.floor((Date.parse(to) - now) / 1000)); return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; };
export function Countdown({ to, fg, bg, w }: { to: string; fg: string; bg: string; w: number }) {
  const [now, tick] = useState(0); useEffect(() => { const f = () => tick(Date.now()); f(); const t = setInterval(f, 1000); return () => clearInterval(t); }, []);
  const v = left(to, now || Date.parse(to));
  return <svg viewBox="0 0 480 110" width={w} style={{ maxWidth: '100%', display: 'block', background: bg }} role="img" aria-label="Countdown">{v.map((n, i) => <g key={i} fill={fg} textAnchor="middle"><text x={66 + i * 116} y="62" fontSize="54" fontWeight="600" fontFamily="var(--font-geist-sans),Helvetica,Arial" style={{ fontVariantNumeric: 'tabular-nums' }}>{String(n).padStart(2, '0')}</text><text x={66 + i * 116} y="92" fontSize="14" opacity=".65" fontFamily="var(--font-geist-sans),Helvetica,Arial">{['days', 'hours', 'minutes', 'seconds'][i]}</text>{i < 3 && <text x={124 + i * 116} y="58" fontSize="40" opacity=".35">:</text>}</g>)}</svg>;
}
