import type { AnimationId } from './types';
export type Part = 'all' | 'body' | 'secondary' | 'detail';
export type Prop = 'x' | 'y' | 'rotate' | 'scale' | 'scaleX' | 'scaleY' | 'opacity' | 'draw';
/** Keyframes as [time 0..1, value]. One model drives CSS, animated SVG, Lottie, GIF frames and the timeline editor. */
export interface Track { /** A layer group, or one drawn piece such as "o1" (second stroke of the outer lines). */ part: Part | (string & {}); prop: Prop; keys: [number, number][]; origin?: [number, number] }
export interface Motion {
  id: string; name: string; category: string; note: string;
  duration: number; delay: number; easing: string; loop: boolean; direction: 'normal' | 'reverse' | 'alternate';
  trigger: 'hover' | 'click' | 'load' | 'loop'; origin: [number, number]; tracks: Track[];
  /** Share of a continuous cycle spent still. Undefined means the motion plays once and never loops by itself. */ rest?: number;
  /** Whole-icon version for styles that merge or rasterise the pieces the tracks aim at. */ fallback?: Track[];
}
const OUT = 'cubic-bezier(0.23,1,0.32,1)', IO = 'cubic-bezier(0.77,0,0.175,1)', SOFT = 'cubic-bezier(0.45,0,0.55,1)';
export const EASINGS: Record<string, string> = { 'Smooth out': OUT, 'In and out': IO, 'Gentle wave': SOFT, 'Overshoot': 'cubic-bezier(0.34,1.56,0.64,1)', Linear: 'linear' };
const m = (id: AnimationId, name: string, category: string, note: string, duration: number, easing: string, tracks: Track[], x: Partial<Motion> = {}): Motion =>
  ({ id, name, category, note, duration, delay: 0, easing, loop: false, direction: 'normal', trigger: 'hover', origin: [12, 12], tracks, ...x });
const t = (part: Part, prop: Prop, ...keys: [number, number][]): Track => ({ part, prop, keys });
export const MOTIONS: Motion[] = [
  m('ring', 'Ring', 'Hover', 'Swings from the top and settles, like a bell on a hook.', 900, SOFT, [t('all', 'rotate', [0, 0], [.15, 16], [.32, -13], [.5, 9], [.68, -6], [.84, 3], [1, 0])], { origin: [12, 3] }),
  m('beat', 'Heartbeat', 'Pulse', 'Two quick contractions and a rest.', 900, SOFT, [t('all', 'scale', [0, 1], [.16, 1.16], [.32, .97], [.48, 1.1], [.7, 1], [1, 1])]),
  m('spin', 'Rotate', 'Rotate', 'One full, decelerating turn.', 800, IO, [t('all', 'rotate', [0, 0], [1, 360])]),
  m('bounce', 'Bounce', 'Bounce', 'A light hop with a soft landing.', 650, SOFT, [t('all', 'y', [0, 0], [.32, -3], [.6, 0], [.78, -1.1], [1, 0]), t('all', 'scaleY', [0, 1], [.12, .94], [.32, 1.03], [.6, .95], [.78, 1], [1, 1])], { origin: [12, 21] }),
  m('nudge-right', 'Move right', 'Hover', 'Leans towards where the action leads.', 450, SOFT, [t('all', 'x', [0, 0], [.45, 2.4], [1, 0])]),
  m('nudge-left', 'Move left', 'Hover', 'Leans back towards the previous step.', 450, SOFT, [t('all', 'x', [0, 0], [.45, -2.4], [1, 0])]),
  m('nudge-up', 'Move up', 'Hover', 'A short lift.', 450, SOFT, [t('all', 'y', [0, 0], [.45, -2.4], [1, 0])]),
  m('nudge-down', 'Move down', 'Hover', 'A short drop, made for downloads.', 450, SOFT, [t('all', 'y', [0, 0], [.45, 2.4], [1, 0])]),
  m('pop', 'Pop', 'Scale', 'Compresses, then lands a touch larger.', 420, SOFT, [t('all', 'scale', [0, 1], [.25, .9], [.65, 1.08], [1, 1])]),
  m('draw', 'Draw', 'Draw', 'Strokes trace themselves. Filled layers fade in.', 1100, IO, [t('all', 'draw', [0, 0], [1, 1])]),
  m('open', 'Open', 'Transform', 'The secondary part lifts, as folders and envelopes do.', 700, SOFT, [t('secondary', 'y', [0, 0], [.4, -1.8], [1, 0]), t('detail', 'y', [0, 0], [.4, -1.2], [1, 0]), t('body', 'scaleY', [0, 1], [.4, .96], [1, 1])], { origin: [12, 21] }),
  m('pulse', 'Pulse', 'Pulse', 'Details breathe while the body holds.', 1100, SOFT, [t('secondary', 'scale', [0, 1], [.5, .84], [1, 1]), t('detail', 'opacity', [0, 1], [.5, .35], [1, 1]), t('body', 'scale', [0, 1], [.5, 1.04], [1, 1])]),
  m('wiggle', 'Wiggle', 'Hover', 'A small shake that asks for attention.', 550, SOFT, [t('all', 'rotate', [0, 0], [.2, -8], [.45, 7], [.7, -4], [1, 0])]),
  m('float', 'Float', 'Loop', 'Slow vertical drift for ambient use.', 2600, SOFT, [t('all', 'y', [0, 0], [.5, -1.6], [1, 0])], { loop: true, trigger: 'loop' }),
  m('blink', 'Blink', 'Hover', 'The inner part closes and reopens.', 420, SOFT, [t('secondary', 'scaleY', [0, 1], [.45, .08], [1, 1]), t('detail', 'opacity', [0, 1], [.45, .1], [1, 1])]),
  m('tilt', 'Tilt', 'Transform', 'Leans to one side and returns.', 600, SOFT, [t('all', 'rotate', [0, 0], [.4, -14], [.75, 3], [1, 0])]),
  m('flip', 'Flip', 'Transform', 'Turns around its vertical axis.', 700, IO, [t('all', 'scaleX', [0, 1], [.5, -1], [1, 1])]),
  m('drop', 'Drop', 'Bounce', 'Falls in from above and settles.', 600, SOFT, [t('all', 'y', [0, 0], [.01, -5], [.5, 0], [.7, -1.2], [1, 0]), t('all', 'opacity', [0, 1], [.01, .2], [.3, 1], [1, 1])]),
  m('fly', 'Fly', 'Transform', 'Leaves along its diagonal and returns from below.', 800, SOFT, [t('all', 'x', [0, 0], [.45, 7], [.46, -7], [1, 0]), t('all', 'y', [0, 0], [.45, -7], [.46, 7], [1, 0]), t('all', 'opacity', [0, 1], [.4, 0], [.55, 0], [.85, 1], [1, 1])]),
  m('fade-in', 'Fade in', 'Entrance', 'Rises two units while fading in.', 400, OUT, [t('all', 'opacity', [0, 0], [1, 1]), t('all', 'y', [0, 2], [1, 0])], { trigger: 'load' }),
  m('fade-out', 'Fade out', 'Exit', 'Settles down and disappears.', 300, OUT, [t('all', 'opacity', [0, 1], [1, 0]), t('all', 'y', [0, 0], [1, 2])], { trigger: 'click' }),
  m('scale-in', 'Scale in', 'Entrance', 'Grows from 92 percent, never from zero.', 420, OUT, [t('all', 'scale', [0, .92], [1, 1]), t('all', 'opacity', [0, 0], [.6, 1], [1, 1])], { trigger: 'load' }),
  m('scale-out', 'Scale out', 'Exit', 'Shrinks slightly as it leaves.', 260, OUT, [t('all', 'scale', [0, 1], [1, .92]), t('all', 'opacity', [0, 1], [1, 0])], { trigger: 'click' }),
  m('slide-reveal', 'Reveal', 'Reveal', 'Parts arrive one after another.', 800, OUT, [t('body', 'opacity', [0, 0], [.35, 1], [1, 1]), t('secondary', 'opacity', [0, 0], [.3, 0], [.65, 1], [1, 1]), t('secondary', 'y', [0, 3], [.3, 3], [.75, 0], [1, 0]), t('detail', 'opacity', [0, 0], [.55, 0], [.95, 1], [1, 1])], { trigger: 'load' }),
  m('loader', 'Loading spin', 'Loading', 'Constant rotation for progress states.', 1000, 'linear', [t('all', 'rotate', [0, 0], [1, 360])], { loop: true, trigger: 'loop' }),
  m('press', 'Press', 'Click', 'Sinks under the pointer.', 260, SOFT, [t('all', 'scale', [0, 1], [.4, .88], [1, 1])], { trigger: 'click' }),
];
export const MOTION_MAP = new Map(MOTIONS.map((x) => [x.id, x]));
const DEFAULT: Record<Prop, number> = { x: 0, y: 0, rotate: 0, scale: 1, scaleX: 1, scaleY: 1, opacity: 1, draw: 1 };
export const PARTS: Part[] = ['all', 'body', 'secondary', 'detail'];

/** A track aimed at a part this icon lacks falls back to the whole icon, so motion never silently vanishes. */
export function resolveTracks(mo: Motion, has: Set<string>): Track[] {
  const live = mo.tracks.filter((k) => k.part === 'all' || has.has(k.part));
  if (live.length) return live;
  if (mo.fallback) return mo.fallback;
  const first = mo.tracks[0];
  return first ? mo.tracks.filter((k) => k.part === first.part).map((k) => ({ ...k, part: 'all' as Part })) : [];
}
function bez(e: string) {
  const q = /cubic-bezier\(([^)]+)\)/.exec(e);
  if (!q) return (x: number) => x;
  const [a, b, c, d] = q[1].split(',').map(Number);
  const f = (p: number, r: number, t: number) => 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * r + t ** 3;
  return (x: number) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; f(a, c, mid) < x ? (lo = mid) : (hi = mid); } return f(b, d, (lo + hi) / 2); };
}
/** Value of a track at normalised time (per-segment easing, matching CSS keyframes). */
export function valueAt(keys: [number, number][], time: number, easing: string): number {
  if (time <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (time <= keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb] = keys[i];
    return va + (vb - va) * bez(easing)((time - a) / (b - a || 1));
  }
  return keys[keys.length - 1][1];
}
export type Pose = Record<string, Partial<Record<Prop, number>> | undefined>;
export const originOf = (tracks: Track[], part: string, mo: Motion): [number, number] => tracks.find((k) => k.part === part && k.origin)?.origin ?? mo.origin;
export function poseAt(mo: Motion, has: Set<string>, time: number): Pose {
  const p: Pose = {};
  if (mo.direction === 'reverse') time = 1 - time;
  for (const k of resolveTracks(mo, has)) (p[k.part] ??= {})[k.prop] = valueAt(k.keys, time, mo.easing);
  return p;
}
const r = (v: number) => String(Math.round(v * 1000) / 1000);
const decl = (v: Partial<Record<Prop, number>>) => {
  const g = (k: Prop) => v[k] ?? DEFAULT[k], sx = g('scale') * g('scaleX'), sy = g('scale') * g('scaleY');
  const tf: string[] = [];
  if ('x' in v || 'y' in v) tf.push(`translate(${r(g('x'))}px,${r(g('y'))}px)`);
  if ('rotate' in v) tf.push(`rotate(${r(g('rotate'))}deg)`);
  if ('scale' in v || 'scaleX' in v || 'scaleY' in v) tf.push(`scale(${r(sx)},${r(sy)})`);
  return [tf.length ? `transform:${tf.join(' ')}` : '', 'opacity' in v ? `opacity:${r(g('opacity'))}` : ''].filter(Boolean).join(';');
};
/** Emit real CSS keyframes. Selectors are prefixed with the SVG's uid so several icons can share a page. */
export function motionCss(mo: Motion, has: Set<string>, uid: string, o: { trigger?: Motion['trigger']; host?: string } = {}): string {
  const trig = o.trigger ?? mo.trigger, tracks = resolveTracks(mo, has), host = o.host ?? `#${uid}`;
  const shorthand = `${mo.duration}ms ${mo.easing} ${mo.delay}ms ${mo.loop || trig === 'loop' ? 'infinite' : '1'} ${mo.direction} both`;
  let css = '';
  for (const part of new Set<string>([...PARTS, ...tracks.map((k) => k.part)])) {
    const own = tracks.filter((k) => k.part === part);
    if (!own.length) continue;
    const sel = `.${uid}-${part}`, when = trig === 'hover' ? `${host}:hover ${sel}` : trig === 'click' ? `${host}:active ${sel}` : `${host} ${sel}`;
    const plain = own.filter((k) => k.prop !== 'draw');
    if (plain.length) {
      const times = [...new Set(plain.flatMap((k) => k.keys.map((x) => x[0])))].sort((a, b) => a - b);
      css += `@keyframes ${uid}-${part}{${times.map((time) => `${r(time * 100)}%{${decl(Object.fromEntries(plain.map((k) => [k.prop, valueAt(k.keys, time, 'linear')])))}}`).join('')}}`;
      css += `${host} ${sel}{transform-box:view-box;transform-origin:${originOf(tracks, part, mo).join('px ')}px}${when}{animation:${uid}-${part} ${shorthand}}`;
    }
    const draw = own.find((k) => k.prop === 'draw');
    if (draw) {
      const k = part === 'all' ? '' : `${part}-`, f = (name: string, fn: (v: number) => string) => `@keyframes ${uid}-${k}${name}{${draw.keys.map(([time, v]) => `${r(time * 100)}%{${fn(v)}}`).join('')}}`;
      css += f('draw', (v) => `stroke-dasharray:1 1;stroke-dashoffset:${r(1 - v)}`) + f('ink', (v) => `opacity:${r(v)}`);
      css += `${when} [pathLength="1"]{animation:${uid}-${k}draw ${shorthand}}${when} [data-ink]{animation:${uid}-${k}ink ${shorthand}}`;
    }
  }
  return css + `@media (prefers-reduced-motion:reduce){${host} *{animation:none!important}}`;
}
/** Static transform attributes for one frame. Used for GIF frames and for scrubbing exports. */
export function poseAttrs(v: Partial<Record<Prop, number>> | undefined, [ox, oy]: [number, number]): string {
  if (!v) return '';
  const g = (k: Prop) => v[k] ?? DEFAULT[k];
  const sx = g('scale') * g('scaleX'), sy = g('scale') * g('scaleY');
  return ` transform="translate(${r(g('x') + ox)} ${r(g('y') + oy)}) rotate(${r(g('rotate'))}) scale(${r(sx || .001)} ${r(sy || .001)}) translate(${-ox} ${-oy})"${v.opacity !== undefined ? ` opacity="${r(v.opacity)}"` : ''}`;
}
