'use client';
import { useEffect, useRef } from 'react';
import { calm, stage } from '@/lib/client/gl';
/** Small squares of the drawing board that warm up where the pointer goes, and cool down again. Behind words they stay dark, so the words stay easy to read. */
const FRAG = `uniform vec2 size;uniform float dpr;uniform vec2 grid;uniform vec2 from;uniform sampler2D heat;uniform float quiet;
vec3 ramp(float h){vec3 a=vec3(.30,.05,.12),b=vec3(.996,.216,.043),c=vec3(1.,.76,.48);return h<.5?mix(a,b,h*2.):mix(b,c,(h-.5)*2.);}
void main(){vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/dpr,q=(px-from)/20.,id=floor(q),f=abs(fract(q)-.5);float h=texture2D(heat,(id+.5)/grid).r;
float s=mix(.12,.475,smoothstep(.02,.7,h)),in_=step(max(f.x,f.y),s);vec2 m=(px/(size/dpr)-vec2(.5,quiet))/vec2(.3,.24);float hush=mix(.16,1.,smoothstep(.55,1.25,length(m)));float a=in_*smoothstep(.015,.5,h)*.92*hush;gl_FragColor=vec4(ramp(clamp(h,0.,1.))*a,a);}`;
export function Heat({ className = '', quiet = .36 }: { className?: string; /** How far down the words are, from 0 to 1. */ quiet?: number }) {
  const box = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = box.current!, still = calm(); let cols = 1, rows = 1, now = new Float32Array(1), next = new Float32Array(1), bytes = new Uint8Array(1), left = 0, born = 0; const hand = { x: -1, y: -1, px: -1, py: -1 };
    const warm = (x: number, y: number, by: number, r = 1.7) => { const cx = (x - left) / 20, cy = y / 20; for (let j = Math.max(0, Math.floor(cy - r - 1)); j <= Math.min(rows - 1, cy + r + 1); j++) for (let i = Math.max(0, Math.floor(cx - r - 1)); i <= Math.min(cols - 1, cx + r + 1); i++) { const d = Math.hypot(i + .5 - cx, j + .5 - cy) / r; if (d < 1.2) now[j * cols + i] = Math.min(1.1, now[j * cols + i] + by * Math.exp(-d * d * 2.2)); } };
    /** Sparks along the lower edge. They rise for a few seconds after the page opens and then rest, so nothing moves by itself for long. */
    const embers = (n: number, by: number) => { for (let k = 0; k < n; k++) { const side = Math.random() < .5 ? Math.random() * .27 : .73 + Math.random() * .27; warm(side * el.clientWidth, el.clientHeight * (.3 + Math.random() ** .6 * .6), by * (.4 + Math.random() * .6), .8 + Math.random() * 1.4); } };
    const s = stage(el, FRAG, (st, t, dt) => {
      born ||= t; const age = t - born; if (!still && age < 4.5) embers(2, .55); if (hand.x >= 0) { const far = Math.hypot(hand.x - hand.px, hand.y - hand.py), n = Math.min(24, Math.ceil(far / 14)); for (let k = 1; k <= n; k++) warm(hand.px + (hand.x - hand.px) * k / n, hand.py + (hand.y - hand.py) * k / n, .34); hand.px = hand.x; hand.py = hand.y; }
      let most = 0; if (!still) { const cool = Math.exp(-dt * 1.15), spread = Math.min(.22, dt * 3.2); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const o = j * cols + i, v = now[o], sum = (i ? now[o - 1] : v) + (i < cols - 1 ? now[o + 1] : v) + (j ? now[o - cols] : v) + (j < rows - 1 ? now[o + cols] : v), w = (v + (sum / 4 - v) * spread) * cool; next[o] = w; if (w > most) most = w; } [now, next] = [next, now]; }
      for (let i = 0; i < now.length; i++) bytes[i] = Math.min(255, now[i] * 255); st.gl.texImage2D(st.gl.TEXTURE_2D, 0, st.gl.LUMINANCE, cols, rows, 0, st.gl.LUMINANCE, st.gl.UNSIGNED_BYTE, bytes); st.set('quiet', quiet); return !still && (age < 4.5 || most > .015);
    }, (st) => { left = (st.w / 2) % 20 - 20; cols = Math.ceil((st.w - left) / 20) + 1; rows = Math.ceil(st.h / 20) + 1; now = new Float32Array(cols * rows); next = new Float32Array(cols * rows); bytes = new Uint8Array(cols * rows); st.set('grid', cols, rows); st.set('from', left, 0); if (still) embers(46, .8); });
    if (!s) return; const { gl } = s; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (y < 0 || y > r.height) { hand.x = -1; return; } if (hand.x < 0) { hand.px = x; hand.py = y; } hand.x = x; hand.y = y; s.wake(); }, out = () => { hand.x = -1; };
    if (!still) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', out); } return () => { removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', out); s.stop(); };
  }, [quiet]);
  return <canvas ref={box} aria-hidden className={`pointer-events-none absolute inset-0 -z-[1] h-full w-full ${className}`} />;
}
