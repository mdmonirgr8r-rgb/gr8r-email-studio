'use client';
import { useEffect, useRef } from 'react';
import { calm } from '@/lib/client/gl';
import { Sign, PLACES } from './signs';
/** Where each sign lies on the ball, seen from the front: from the middle to the right and up, in parts of the radius. */
const AT: [number, number][] = [[-.62, .5], [-.27, .72], [.2, .58], [-.8, .13], [-.42, .24], [-.03, .33], [.42, .8], [.36, .29], [.66, .54], [-.17, -.04], [.27, -.03], [.79, .15]], LEAN = .42, [CO, SI] = [Math.cos(LEAN), Math.sin(LEAN)];
/** Leans the ball back and turns it. */
const turn = (x: number, y: number, z: number, by: number): [number, number, number] => { const u = x * Math.cos(by) + z * Math.sin(by), w = z * Math.cos(by) - x * Math.sin(by); return [u, y * CO + w * SI, w * CO - y * SI]; };
const DOTS = (() => { const l: [number, number, number][] = []; for (let a = -86; a <= 86; a += 4) { const r = Math.cos(a * Math.PI / 180), n = Math.max(4, Math.round(90 * r)); for (let i = 0; i < n; i++) { const o = i / n * Math.PI * 2; l.push([r * Math.sin(o), Math.sin(a * Math.PI / 180), r * Math.cos(o)]); } } return l; })();
/** A ball of dots with the signs of other services on it. It swings slowly, follows a drag, and rests out of sight. */
export function Globe() {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), signs = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = box.current!, c = cv.current!, g = c.getContext('2d'); if (!g) return; const still = calm(), home = AT.map(([x, y]) => { const z = Math.sqrt(1 - x * x - y * y); return [x, y * CO - z * SI, z * CO + y * SI] as [number, number, number]; }); let w = 0, dpr = 1, raf = 0, seen = false, last = 0, t = 0, pull = 0, held = -1;
    const draw = () => { const R = w / 2 - 2, by = (still ? 0 : Math.sin(t * .22) * .3) + pull; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, w); const sun = [Math.cos(t * .35 - .6) * .7, .55, .45], tone: [number, number, number][][] = [[], [], [], [], [], []];
      for (const d of DOTS) { const [x, y, z] = turn(d[0], d[1], d[2], by); if (z < -.02) continue; const hot = x * sun[0] + y * sun[1] + z * sun[2], rim = 1 - z; tone[hot > .93 ? 5 : hot > .86 ? 4 : rim > .72 ? 3 : rim > .45 ? 2 : rim > .2 ? 1 : 0].push([w / 2 + x * R, w / 2 - y * R, (.85 + rim * .7) * Math.max(1, w / 620)]); }
      tone.forEach((l, i) => { g.fillStyle = ['#6a6b77', '#767784', '#8b8d9b', '#a9abb8', '#d65527', '#ffa05c'][i]; for (const [x, y, s] of l) { const q = i > 3 ? s + .5 : s; g.fillRect(x - q / 2, y - q / 2, q, q); } });
      home.forEach((p, i) => { const [x, y, z] = turn(p[0], p[1], p[2], by), s = signs.current?.children[i] as HTMLElement | undefined; if (s) { s.style.transform = `translate(-50%, -50%) translate(${(x - AT[i][0]) * R}px, ${-(y - AT[i][1]) * R}px)`; s.style.opacity = String(Math.max(0, Math.min(1, z * 6))); } }); };
    const step = (now: number) => { raf = 0; if (!seen) return; if (now - last > 30) { t += Math.min(.05, (now - last) / 1000); last = now; if (held < 0) pull *= .97; draw(); } if (!still) raf = requestAnimationFrame(step); }, wake = () => { if (!raf && seen) raf = requestAnimationFrame(step); };
    const size = new ResizeObserver(() => { w = el.clientWidth; dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = Math.round(w * dpr); draw(); }), look = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); size.observe(el); look.observe(el);
    let from = 0; const down = (e: PointerEvent) => { held = e.pointerId; from = e.clientX - pull * w / 2; el.setPointerCapture(held); }, move = (e: PointerEvent) => { if (held !== e.pointerId) return; pull = Math.max(-1, Math.min(1, (e.clientX - from) / (w / 2))); if (still) draw(); }, up = () => { held = -1; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => { cancelAnimationFrame(raf); size.disconnect(); look.disconnect(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  }, []);
  return <div ref={box} className="globe"><canvas ref={cv} aria-hidden className="absolute inset-0 h-full w-full" /><ul ref={signs} aria-label="Works with">{PLACES.map(([id, name], i) => <li key={id} className="sign" style={{ left: `${50 + AT[i][0] * 50}%`, top: `${50 - AT[i][1] * 50}%` }}><Sign id={id} size={18} /><span className="max-lg:sr-only">{name}</span></li>)}</ul></div>;
}
