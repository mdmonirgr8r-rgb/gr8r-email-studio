'use client';
import { useEffect, useRef, useState } from 'react';
import { Edge } from './edge';
import { calm, stage, type Stage } from '@/lib/client/gl';
import { APPS } from './apps';
/** A glass over the email: around it the mail app that shows everything, and under it one that does not. The two pictures come from the simulation of the editor, so what changes is what really changes. */
const FRAG = `uniform vec2 size;uniform float dpr;uniform vec2 at;uniform float r;uniform float turn;uniform float tall;uniform sampler2D one;uniform sampler2D two;
vec3 pic(vec2 p){vec2 uv=vec2(p.x/(size.x/dpr),p.y/(size.x/dpr*tall));return mix(texture2D(one,uv).rgb,texture2D(two,uv).rgb,turn);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/dpr,o=p-at;float d=length(o)/r;if(d>1.18){gl_FragColor=vec4(0.);return;}
float shade=smoothstep(1.18,.98,d)*.22;if(d>1.){gl_FragColor=vec4(0.,0.,0.,shade);return;}
float bend=pow(d,9.);vec2 q=at+o*(1.-.095*bend);vec2 n=o/max(length(o),.001);vec3 c=vec3(pic(q+n*bend*.8).r,pic(q).g,pic(q-n*bend*.8).b);
float up=dot(n,normalize(vec2(-.6,-.8)));c+=smoothstep(.9,1.,d)*max(up,0.)*.35;c-=smoothstep(.86,1.,d)*max(-up,0.)*.16;
float ring=smoothstep(1.-3./r,1.-1.5/r,d);c=mix(c,mix(vec3(1.,.76,.48),vec3(.996,.216,.043),clamp(.5-up*.6,0.,1.)),ring);float a=smoothstep(1.,1.-1./r,d);gl_FragColor=vec4(c*a,a);}`;
const UNDER = ['outlook', 'gmail'] as const;
export function Lens() {
  const [app, setApp] = useState<(typeof UNDER)[number]>('outlook'), [on, setOn] = useState(false), box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), to = useRef({ x: .66, y: .24, turn: 0 }), s = useRef<Stage | null>(null), chosen = APPS.find((a) => a.id === app)!;
  /** Moves the glass. Numbers are parts of the picture, from 0 to 1. */
  const aim = (x: number, y: number) => { to.current.x = Math.min(.97, Math.max(.03, x)); to.current.y = Math.min(.95, Math.max(.05, y)); box.current?.style.setProperty('--x', `${to.current.x * 100}%`); box.current?.style.setProperty('--y', `${to.current.y * 100}%`); s.current?.wake(); };
  const follow = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); aim((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  useEffect(() => {
    const still = calm(), now = { x: to.current.x, y: to.current.y, turn: to.current.turn }; let ready = 0;
    const st = stage(cv.current!, FRAG, (g, _t, dt) => { const k = still ? 1 : 1 - Math.exp(-dt * 11), t = to.current; now.x += (t.x - now.x) * k; now.y += (t.y - now.y) * k; now.turn += (t.turn - now.turn) * (still ? 1 : 1 - Math.exp(-dt * 9)); g.set('at', now.x * g.w, now.y * g.h); g.set('r', Math.max(72, Math.min(150, g.w * .2))); g.set('turn', now.turn); g.set('tall', 1100 / 900); return Math.abs(t.x - now.x) + Math.abs(t.y - now.y) + Math.abs(t.turn - now.turn) > .0006; });
    if (!st) return; s.current = st; const { gl } = st;
    /* The pictures come when the section is near, not with the first screen. */ const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); UNDER.forEach((id, i) => { const pic = new Image(); pic.onload = () => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.uniform1i(gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), i ? 'two' : 'one'), i); if (++ready === UNDER.length) { setOn(true); st.wake(); } }; pic.src = `/site/client-${id}.webp`; }); }, { rootMargin: '700px' }); near.observe(cv.current!);
    return () => { near.disconnect(); s.current = null; st.stop(); };
  }, []);
  const pick = (id: typeof app) => { setApp(id); to.current.turn = UNDER.indexOf(id); s.current?.wake(); };
  return <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.35fr] lg:gap-16"><div><h2 id="s-apps" className="site-h2 max-w-[14ch]">One email, three mail apps, no surprises</h2><p className="site-lead mt-5">Around the glass you see Apple Mail. Under it is the app you choose. Move it over the headline, the button and the corners.</p>
      <div role="radiogroup" aria-label="Under the glass" className="mt-7 inline-flex rounded-[11px] border border-line p-1">{UNDER.map((id) => { const a = APPS.find((x) => x.id === id)!; return <button key={id} role="radio" aria-checked={app === id} tabIndex={app === id ? 0 : -1} onKeyDown={(e) => { if (/^Arrow/.test(e.key)) { e.preventDefault(); const n = UNDER[(UNDER.indexOf(app) + 1) % 2]; pick(n); (e.currentTarget.parentElement!.children[UNDER.indexOf(n)] as HTMLElement).focus(); } }} onClick={() => pick(id)} className={`h-9 rounded-[7px] px-4 text-[15px] transition-colors ${app === id ? 'bg-ink text-canvas' : 'text-muted hover:text-ink'}`}>{a.name}</button>; })}</div>
      <ul className="mt-8 grid gap-5">{APPS.map((a) => <li key={a.id} className={`border-l pl-4 transition-colors ${a.id === app ? 'border-accent' : 'border-line'}`}><h3 className="text-[15px] font-medium">{a.name}</h3><p className="mt-0.5 text-[15px] text-muted">{a.text}</p></li>)}</ul><p className="mt-7 text-sm text-muted">These are simulations from the editor. A test in your own inbox is one click away.</p></div>
    <Edge label={`Under the glass: ${chosen.name}`}><div ref={box} onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) follow(e); }} onPointerDown={follow} className="lens relative aspect-[9/8] touch-pan-y overflow-hidden rounded-[var(--in)]" style={{ '--x': '66%', '--y': '24%' } as React.CSSProperties}>
      <img src="/site/client-apple.webp" alt="An email in Apple Mail: its own font, and round corners on the button and the cards" width={900} height={1100} loading="lazy" className="absolute inset-x-0 top-0 w-full" style={{ height: 'auto' }} /><img src={`/site/client-${app}.webp`} alt="" width={900} height={1100} loading="lazy" className={`lens-plain absolute inset-x-0 top-0 w-full ${on ? 'invisible' : ''}`} style={{ height: 'auto' }} />
      <canvas ref={cv} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${on ? '' : 'invisible'}`} /><button type="button" aria-label="The glass. Move it with the arrow keys" className="lens-knob" onKeyDown={(e) => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (d) { e.preventDefault(); aim(to.current.x + d[0] * .05, to.current.y + d[1] * .05); } }} /></div></Edge></div>;
}
