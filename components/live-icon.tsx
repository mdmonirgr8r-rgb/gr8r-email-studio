'use client';
import { useEffect, useMemo, useState } from 'react';
import { ambient, motionOf, renderIcon, type Glyph, type RenderOptions, type StyleId } from '@gr8rstudio/core';
import { Svg } from './ui';
/** Styles that use a second color. */
export const twoTone = (s: StyleId) => ['glass', 'layered', 'color', 'soft', '3d', 'outline-duo', 'fill-duo', 'duotone'].includes(s);
export function LiveIcon({ g, o, uid, hot, loop = false, onDone }: { g: Glyph; o: RenderOptions; uid: string; hot: number; loop?: boolean; onDone?: () => void }) {
  const [run, setRun] = useState(false), mo = motionOf(g), cycle = useMemo(() => (loop ? ambient(mo) : null), [loop, mo]), delay = loop ? (g.id.charCodeAt(0) * 37 + g.id.length * 211) % 1400 : 0;
  useEffect(() => { if (!hot || cycle) return; setRun(true); const t = setTimeout(() => { setRun(false); onDone?.(); }, mo.duration + mo.delay + 60); return () => clearTimeout(t); }, [hot, cycle]); // eslint-disable-line
  const on = run && !cycle, html = useMemo(() => renderIcon(g, { ...o, uid, xmlns: false, motion: cycle ? { ...cycle, delay } : on ? { ...mo, loop: false } : null, trigger: cycle ? 'loop' : 'load' }), [g, o, uid, cycle, on, mo, delay]);
  return <Svg key={cycle ? 'l' : on ? `r${hot}` : 's'} html={html} />;
}
