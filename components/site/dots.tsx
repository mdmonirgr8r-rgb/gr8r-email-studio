'use client';
import { useEffect, useRef } from 'react';
import { calm } from '@/lib/client/gl';
/** One word, printed in dots across the page. The dots near the pointer grow and glow, and calm down again. */
export function Dots({ word }: { word: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, g = c.getContext('2d'); if (!g) return; const still = calm(), step = 10; let w = 0, h = 0, cols = 0, rows = 0, ink = new Float32Array(0), heat = new Float32Array(0), raf = 0; const hand = { x: -1e4, y: -1e4 };
    const draw = () => { raf = 0; g.clearRect(0, 0, w, h); let warm = false; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const o = j * cols + i, x = i * step + step / 2, y = j * step + step / 2, near = Math.max(0, 1 - Math.hypot(x - hand.x, y - hand.y) / 110); heat[o] += (near - heat[o]) * (near > heat[o] ? .35 : .06); if (heat[o] > .01) warm = true; const k = ink[o], r = .7 + k * 2.6 + heat[o] * 1.4 * (.3 + k); g.fillStyle = heat[o] > .5 && k > .2 ? '#ffc27a' : heat[o] > .12 ? (k > .2 ? '#fe5a2b' : '#7a2d1c') : k > .55 ? '#8f919d' : k > .15 ? '#5b5c66' : '#2c2c32'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } if (warm && !still) raf = requestAnimationFrame(draw); };
    const make = () => { if (!c.isConnected || !c.clientWidth || !c.clientHeight) return; const dpr = Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); cols = Math.ceil(w / step); rows = Math.ceil(h / step); const s = document.createElement('canvas'); s.width = cols; s.height = rows; const k = s.getContext('2d', { willReadFrequently: true })!, font = getComputedStyle(c).fontFamily; k.font = `600 100px ${font}`; const wide = k.measureText(word).width / 100, high = Math.min(rows * 1.18, cols * .94 / wide); k.font = `600 ${high}px ${font}`; k.textAlign = 'center'; k.textBaseline = 'alphabetic'; k.fillStyle = '#fff'; k.fillText(word, cols / 2, rows * .93); const px = k.getImageData(0, 0, cols, rows).data; ink = new Float32Array(cols * rows); heat = new Float32Array(cols * rows); for (let o = 0; o < ink.length; o++) ink[o] = px[o * 4 + 3] / 255 * (.78 + .22 * Math.sin(o % cols / 9 + Math.floor(o / cols) / 5)); draw(); };
    const size = new ResizeObserver(make); size.observe(c); void document.fonts?.ready.then(make);
    const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); hand.x = e.clientX - r.left; hand.y = e.clientY - r.top; if (!raf && hand.y > -120) raf = requestAnimationFrame(draw); }, out = () => { hand.x = hand.y = -1e4; if (!raf) raf = requestAnimationFrame(draw); }; if (!still) { c.addEventListener('pointermove', move, { passive: true }); c.addEventListener('pointerleave', out); }
    return () => { cancelAnimationFrame(raf); size.disconnect(); c.removeEventListener('pointermove', move); c.removeEventListener('pointerleave', out); };
  }, [word]);
  return <canvas ref={cv} aria-hidden className="block h-[160px] w-full sm:h-[260px]" />;
}
