'use client';
import { useEffect, useRef } from 'react';
import { calm } from '@/lib/client/gl';
/** Emails in small, as they look out of an open envelope: the paper, then blocks on it as x, y, width, height and color, in parts of the paper. */
type Block = [x: number, y: number, w: number, h: number, color: string];
const LETTERS: [paper: string, ...Block[]][] = [
  ['#f78616', [.12, .1, .5, .1, '#2a1505'], [.12, .28, .76, .42, '#ffb765'], [.12, .78, .34, .12, '#2a1505']],
  ['#cfe0fb', [.12, .1, .3, .34, '#1f4fe0'], [.5, .12, .38, .08, '#101b3c'], [.5, .26, .3, .08, '#101b3c'], [.12, .56, .22, .3, '#ffffff'], [.39, .56, .22, .3, '#ffd058'], [.66, .56, .22, .3, '#fa8a63']],
  ['#f6f4ef', [.12, .1, .76, .08, '#17171a'], [.12, .26, .36, .4, '#d9330d'], [.54, .28, .34, .06, '#8b8d94'], [.54, .4, .34, .06, '#8b8d94'], [.54, .52, .22, .06, '#8b8d94'], [.12, .76, .34, .12, '#17171a']],
  ['#ffd33a', [.12, .12, .62, .16, '#d3240c'], [.12, .34, .44, .16, '#d3240c'], [.12, .62, .76, .06, '#5a4300'], [.12, .76, .3, .12, '#17171a']],
  ['#bfe8d4', [.12, .1, .4, .08, '#14342b'], [.12, .27, .76, .36, '#1f7a5b'], [.12, .72, .56, .06, '#4d7f6d'], [.12, .84, .3, .09, '#14342b']],
];
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`, chance = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, soft = (t: number) => t * t * (3 - 2 * t), part = (t: number) => Math.min(1, Math.max(0, t));
interface Mail { x: number; y: number; /** Where it comes from. */ fx: number; fy: number; late: number; lean: number; open: number; paper: number; unread: boolean; /** When it opens by itself, and whether it stays open. */ wave: number; stay: boolean }
/** Mail on the drawing board. The envelopes fly in once, each to its own square, and a few open to show that they arrived. After that they open where the pointer goes. Squares under something marked with data-quiet stay empty, so words are never disturbed. */
export function Post({ className = '' }: { className?: string }) {
  const box = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = box.current!, g = el.getContext('2d'); if (!g) return; const still = calm(), hand = { x: -1e4, y: -1e4 }; let mail: Mail[] = [], w = 0, h = 0, s = 80, dpr = 1, raf = 0, seen = false, last = 0, age = 0;
    const lay = () => {
      /* A tab that opens in the background can say that its window is 0 wide. The squares must never get a size below zero, or the loop has no end. */ const me = el.getBoundingClientRect(), vw = Math.max(320, me.width, innerWidth), c = vw >= 1024 ? Math.min(160, (vw - 48) / 8) : vw >= 640 ? (vw - 40) / 4 : (vw - 16) / 4; w = me.width; h = me.height; dpr = Math.min(2, devicePixelRatio || 1); el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); s = c / 2 >= 64 ? c / 2 : c;
      const quiet = [...el.parentElement!.querySelectorAll('[data-quiet]')].map((q) => { const r = q.getBoundingClientRect(); return [r.left - me.left - 14, r.top - me.top - 10, r.right - me.left + 14, r.bottom - me.top + 10]; }), half = Math.ceil(w / 2 / s), next: Mail[] = [];
      for (let j = 0; j * s < h; j++) for (let i = -half; i < half; i++) { const x = w / 2 + (i + .5) * s, y = (j + .63) * s, ew = s * .32; if (chance(i, j) < (vw < 640 ? 0 : .3) || x < ew || x > w - ew || quiet.some((q) => x + ew > q[0] && x - ew < q[2] && (j + 1) * s > q[1] && j * s < q[3])) continue; const left = x < w / 2, r = chance(j, i); next.push({ x, y, fx: left ? -80 - r * 260 : w + 80 + r * 260, fy: y + (chance(i + 9, j) - .35) * 520, late: .1 + r * .75 + Math.abs(x - w / 2) / w * .3, lean: (left ? -1 : 1) * (.35 + r * .5), open: 0, paper: (((i * 2 + j * 3) % 5) + 5) % 5, unread: chance(i + 7, j + 1) < .16, wave: chance(i + 2, j + 8) < .36 ? 1.6 + x / w * .7 : 0, stay: chance(i + 2, j + 8) < .17 }); }
      mail = next;
    };
    /** One envelope around 0, 0. `o` is how far it is open. */
    const envelope = (m: Mail, o: number) => {
      const ew = s * .62, eh = ew * .64, l = -ew / 2, t = -eh / 2, flap = eh * .58, up = soft(part(o * 2 - 1)), down = soft(part(1 - o * 2)), rise = soft(part(o * 1.5 - .5)), line = mix([62, 62, 70], [254, 110, 50], part(o * 1.6)), front = mix([19, 19, 22], [42, 20, 14], part(o * 1.6));
      g.lineWidth = 1.25; g.lineJoin = 'round'; g.strokeStyle = line; g.fillStyle = mix([12, 12, 13], [24, 12, 9], o); g.beginPath(); g.rect(l, t, ew, eh); g.fill();
      if (up > 0) { g.beginPath(); g.moveTo(l, t); g.lineTo(0, t - flap * up); g.lineTo(-l, t); g.closePath(); g.fill(); g.stroke(); }
      if (rise > 0) { const [paper, ...blocks] = LETTERS[m.paper], pw = ew * .82, ph = eh * 1.6, px = -pw / 2, py = t + eh * .2 - rise * eh * 1.12; g.save(); g.beginPath(); g.rect(l, t - eh * 2, ew, eh * 3 - 1); g.clip(); g.fillStyle = paper; g.fillRect(px, py, pw, ph); for (const [x, y, bw, bh, color] of blocks) { g.fillStyle = color; g.fillRect(px + x * pw, py + y * ph, bw * pw, bh * ph); } g.restore(); }
      g.fillStyle = front; g.beginPath(); g.moveTo(l, t); g.lineTo(0, t + flap); g.lineTo(-l, t); g.lineTo(-l, -t); g.lineTo(l, -t); g.closePath(); g.fill(); g.stroke();
      if (down > 0) { g.beginPath(); g.moveTo(l, t); g.lineTo(0, t + flap * down); g.lineTo(-l, t); g.closePath(); g.fill(); g.stroke(); }
      if (m.unread && o < .3) { g.fillStyle = '#fe370b'; g.fillRect(-l - 4.5, t - 4.5, 9, 9); }
    };
    const draw = (dt: number) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); let busy = !still && age < 4.2; const reach = Math.max(110, s * 1.5);
      for (const m of mail) { const near = part(1.25 - Math.hypot(m.x - hand.x, m.y - hand.y) / reach), wave = m.wave && age > m.wave && (m.stay || age < m.wave + .95) ? 1 : 0, want = still ? +m.stay : Math.max(near, wave); m.open = still ? want : m.open + (want - m.open) * (1 - Math.exp(-dt * (want > m.open ? 9 : 2.6))); if (m.open < .004) m.open = 0; if (Math.abs(want - m.open) > .004) busy = true; }
      for (const m of [...mail].sort((a, b) => a.open - b.open || a.y - b.y)) {
        const p = still ? 1 : part((age - m.late) / 1.05), e = 1 - (1 - p) ** 3; if (!p) continue; const bow = Math.sin(e * Math.PI) * -46, x = m.fx + (m.x - m.fx) * e, y = m.fy + (m.y - m.fy) * e + bow;
        if (p < 1) { /* The way it came, as a dotted line that fades. */ g.save(); g.globalAlpha = (1 - p) * .5; g.setLineDash([3, 7]); g.strokeStyle = '#ff8a4c'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k <= 10; k++) { const q = Math.max(0, e - .34) + Math.min(e, .34) * k / 10; g[k ? 'lineTo' : 'moveTo'](m.fx + (m.x - m.fx) * q, m.fy + (m.y - m.fy) * q + Math.sin(q * Math.PI) * -46); } g.stroke(); g.restore(); }
        g.save(); g.translate(x, y); g.rotate(m.lean * (1 - e)); if (p < 1) g.globalAlpha = Math.min(1, p * 4); envelope(m, m.open); g.restore();
      }
      return busy;
    };
    const step = (now: number) => { raf = 0; if (!seen) return; const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now; age += dt; if (draw(dt)) raf = requestAnimationFrame(step); else last = 0; }, wake = () => { if (!raf && seen) raf = requestAnimationFrame(step); };
    const size = new ResizeObserver(() => { const open = mail.length > 0; lay(); if (open && !still) age = Math.max(age, 9); draw(0); wake(); }), look = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); size.observe(el); look.observe(el);
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); hand.x = e.clientX - r.left; hand.y = e.clientY - r.top; wake(); }, out = () => { hand.x = hand.y = -1e4; wake(); };
    if (!still) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', out); }
    /* Words change their size when the font arrives. */ void document.fonts?.ready.then(() => { if (el.isConnected && age < .2) { lay(); draw(0); wake(); } });
    return () => { cancelAnimationFrame(raf); size.disconnect(); look.disconnect(); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', out); };
  }, []);
  return <canvas ref={box} aria-hidden className={`pointer-events-none absolute inset-0 -z-[1] h-full w-full ${className}`} />;
}
