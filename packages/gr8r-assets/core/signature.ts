import { MOTION_MAP, type Motion, type Prop, type Track } from './motion';
import { flatten, splitSubs, tidy, type Pt } from './path';
import type { Glyph, Shape } from './types';
/**
 * Signature motion: every icon is animated by its own parts. A spec such as "seq:o1-3" names a movement and the
 * strokes it acts on. Hinges, pivots and centres are measured from the drawing, so the same verb produces different
 * keyframes for different icons.
 */
export const FIELDS = ['b', 's', 'd', 'o', 'f', 'g'] as const;
export type Field = (typeof FIELDS)[number];
const subs = (q: Shape, k: Field) => (q[k] ? splitSubs(tidy(q[k]!)) : []);
type Box = { x0: number; y0: number; x1: number; y1: number; cx: number; cy: number; w: number; h: number };
const box = (ds: string[]): Box => { const p = ds.flatMap((d) => flatten(d, 6)).flatMap((s) => s.pts), xs = p.map((v) => v[0]), ys = p.map((v) => v[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys); return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; };
const r2 = (v: number) => Math.round(v * 100) / 100;
type K = [number, number][];
interface Target { at: string; box: Box; d: string }
const targets = (q: Shape, ref: string): Target[] => {
  if (ref.includes('+')) return ref.split('+').flatMap((x) => targets(q, x));
  const m = /^([bsdofg])(?:(\d+)(?:-(\d+))?)?$/.exec(ref); if (!m) return [];
  const k = m[1] as Field, l = subs(q, k), a = m[2] === undefined ? 0 : +m[2], b = m[2] === undefined ? l.length - 1 : Math.min(l.length - 1, +(m[3] ?? m[2]));
  return l.map((d, i) => ({ at: `${k}${i}`, box: box([d]), d })).slice(a, b + 1);
};
interface Ctx { q: Shape; t: Target[]; box: Box; all: Box; arg: string; ref: string; list: (ref: string) => Target[] }
interface Move { label: string; category: string; ms: number; ease?: string; rest?: number; fallback?: [prop: Prop, keys: K, origin?: 'c' | 't' | 'b'][]; make: (c: Ctx) => Track[] }
const SOFT = 'cubic-bezier(0.45,0,0.55,1)', IO = 'cubic-bezier(0.77,0,0.175,1)';
const at = (o: Target[] | 'all', prop: Prop, keys: K, origin?: Pt): Track[] => (o === 'all' ? [{ part: 'all', prop, keys, origin }] : o.map((x) => ({ part: x.at, prop, keys, origin })));
/** Without an explicit target the whole icon moves as one piece. */
const who = (c: Ctx): Target[] | 'all' => (c.ref ? c.t : 'all');
const mid = (b: Box): Pt => [r2(b.cx), r2(b.cy)], top = (b: Box): Pt => [r2(b.cx), r2(b.y0)], base = (b: Box): Pt => [r2(b.cx), r2(b.y1)];
/** Staggers one keyframe shape across the pieces of a target. Every piece starts and ends at rest. */
const stagger = (c: Ctx, prop: Prop, f: (from: number, to: number, i: number) => K, origin?: (t: Target) => Pt, len = .3): Track[] => c.t.flatMap((t, i) => { const n = Math.max(1, c.t.length - 1), from = r2(.08 + (c.t.length > 1 ? (i / n) * (.88 - len) : .1)); return at([t], prop, f(from, r2(Math.min(.98, from + len)), i), origin?.(t)); });
const vis: (a: number, b: number) => K = (a, b) => [[0, 1], [.06, .12], [a, .12], [b, 1], [1, 1]];
const go = (dx: number, dy: number, label: string): Move => ({ label, category: 'Hover', ms: 700, rest: .5, make: (c) => { const w = who(c); return [...(dx ? at(w, 'x', [[0, 0], [.4, dx], [.41, -dx], [1, 0]]) : []), ...(dy ? at(w, 'y', [[0, 0], [.4, dy], [.41, -dy], [1, 0]]) : []), ...at(w, 'opacity', [[0, 1], [.38, 0], [.43, 0], [.75, 1], [1, 1]])]; }, fallback: [...(dx ? [['x', [[0, 0], [.4, dx * .6], [1, 0]]] as [Prop, K]] : []), ...(dy ? [['y', [[0, 0], [.4, dy * .6], [1, 0]]] as [Prop, K]] : [])] });
const SETTLE: Move['fallback'] = [['scale', [[0, 1], [.3, .94], [.65, 1.04], [1, 1]]]];
const swingBy = (label: string, a: number[], pick: (c: Ctx) => Pt, ms: number, rest?: number): Move => ({ label, category: 'Hover', ms, rest, make: (c) => at(who(c), 'rotate', a.map((v, i) => [r2(i / (a.length - 1)), v]), pick(c)), fallback: [['rotate', a.map((v, i) => [r2(i / (a.length - 1)), r2(v * .5)])]] });
const ends = (d: string): [Pt, Pt] => { const p = flatten(d, 4)[0].pts; return [p[0], p[p.length - 1]]; };
/** Hands turn about whichever end sits nearer the middle of the dial. */
const hub = (c: Ctx): Pt => { const [a, b] = ends(c.t[0].d), m = c.q.b ? box(subs(c.q, 'b')) : c.all, d = (p: Pt) => Math.hypot(p[0] - m.cx, p[1] - m.cy); return (d(a) <= d(b) ? a : b).map(r2) as Pt; };

export const MOVES: Record<string, Move> = {
  swing: { label: 'swing', category: 'Hover', ms: 1100, rest: .4, make: (c) => { const a = r2(Math.min(20, 170 / Math.max(6, c.box.h))); return at(who(c), 'rotate', [[0, 0], [.16, a], [.36, r2(-a * .8)], [.56, r2(a * .5)], [.76, r2(-a * .25)], [1, 0]], top(c.box)); } },
  bell: { label: 'ring', category: 'Hover', ms: 1100, rest: .4, make: (c) => [...at(c.list('b'), 'rotate', [[0, 0], [.15, 15], [.33, -13], [.5, 9], [.68, -6], [.84, 3], [1, 0]], [12, 3]), ...at(c.list('o'), 'x', [[0, 0], [.18, -2.6], [.36, 2.4], [.54, -1.6], [.72, 1], [1, 0]])], fallback: [['rotate', [[0, 0], [.2, 10], [.45, -8], [.7, 4], [1, 0]], 't']] },
  turn: { label: 'turn', category: 'Rotate', ms: 1300, ease: IO, rest: .35, make: (c) => at(who(c), 'rotate', [[0, 0], [1, 360]], mid(c.box)), fallback: [['rotate', [[0, 0], [1, 360]]]] },
  'turn-l': { label: 'turn back', category: 'Rotate', ms: 1200, ease: IO, rest: .4, make: (c) => at(who(c), 'rotate', [[0, 0], [1, -360]], mid(c.box)) },
  'spin-r': { label: 'spiral', category: 'Rotate', ms: 3600, ease: 'linear', rest: 0, make: (c) => at(who(c), 'rotate', [[0, 0], [1, -360]], mid(c.box)), fallback: [['rotate', [[0, 0], [1, -360]]]] },
  orbit: { label: 'orbit', category: 'Rotate', ms: 2600, ease: 'linear', rest: 0, make: (c) => at(who(c), 'rotate', [[0, 0], [1, 360]], c.q.b ? mid(box(subs(c.q, 'b'))) : [12, 12]), fallback: SETTLE },
  mesh: { label: 'mesh', category: 'Rotate', ms: 2600, ease: 'linear', rest: 0, make: (c) => [...at(c.list('b'), 'rotate', [[0, 0], [1, 90]], mid(box(subs(c.q, 'b')))), ...at(c.list('s'), 'rotate', [[0, 0], [1, r2(-720 / 7)]], mid(box(subs(c.q, 's'))))], fallback: [['rotate', [[0, 0], [.5, 12], [1, 0]]]] },
  twist: { label: 'twist', category: 'Rotate', ms: 900, rest: .45, make: (c) => at(who(c), 'rotate', [[0, 0], [.45, 60], [1, 0]], mid(c.box)), fallback: [['rotate', [[0, 0], [.45, 30], [1, 0]]]] },
  roll: { label: 'roll', category: 'Rotate', ms: 1400, rest: .3, make: (c) => [...at(who(c), 'rotate', [[0, 0], [.35, 50], [.75, -25], [1, 0]], mid(c.box)), ...at(who(c), 'x', [[0, 0], [.35, 2], [.75, -1], [1, 0]])] },
  door: { label: 'door opens', category: 'Transform', ms: 1000, rest: .4, make: (c) => at(c.t, 'scaleX', [[0, 1], [.4, .35], [.6, .35], [1, 1]], [r2(c.box.x0), r2(c.box.cy)]), fallback: SETTLE },
  lid: { label: 'lid opens', category: 'Transform', ms: 950, rest: .45, make: (c) => at(who(c), 'rotate', [[0, 0], [.35, -16], [.6, -16], [1, 0]], [r2(c.box.x0), r2(c.box.y1)]), fallback: [['y', [[0, 0], [.4, -1.2], [1, 0]]]] },
  tip: { label: 'opens', category: 'Transform', ms: 950, rest: .45, make: (c) => [...at('all', 'rotate', [[0, 0], [.35, -9], [.6, -9], [.85, 1.500], [1, 0]], [r2(c.all.x0), r2(c.all.y1)])] },
  gate: { label: 'lifts', category: 'Transform', ms: 1200, rest: .4, make: (c) => at(who(c), 'rotate', [[0, 0], [.35, -30], [.65, -30], [1, 0]], [r2(c.box.x0), r2(c.box.cy)]), fallback: SETTLE },
  'gate-u': { label: 'opens', category: 'Transform', ms: 1000, rest: .4, make: (c) => at(c.t, 'scaleY', [[0, 1], [.4, .25], [.6, .25], [1, 1]], top(c.box)), fallback: SETTLE },
  seq: { label: 'sequence', category: 'Reveal', ms: 1300, rest: .3, make: (c) => stagger(c, 'opacity', vis), fallback: SETTLE },
  rise: { label: 'grows', category: 'Reveal', ms: 1100, rest: .35, make: (c) => stagger(c, 'scaleY', (a, b) => [[0, 1], [.06, .15], [a, .15], [b, 1], [1, 1]], (t) => base(t.box)), fallback: SETTLE },
  wave: { label: 'levels', category: 'Loop', ms: 1100, rest: 0, make: (c) => c.t.flatMap((t, i) => at([t], 'scaleY', i % 2 ? [[0, 1], [.25, .5], [.5, 1.1], [.75, .7], [1, 1]] : [[0, 1], [.25, 1.15], [.5, .55], [.75, 1.05], [1, 1]], mid(t.box))), fallback: SETTLE },
  flash: { label: 'signal', category: 'Pulse', ms: 1100, rest: .35, make: (c) => at(who(c), 'opacity', [[0, 1], [.2, .12], [.45, 1], [.65, .12], [.9, 1], [1, 1]]), fallback: SETTLE },
  blinkdot: { label: 'recording', category: 'Pulse', ms: 1300, rest: 0, make: (c) => at(who(c), 'opacity', [[0, 1], [.5, .15], [1, 1]]), fallback: SETTLE },
  flicker: { label: 'flicker', category: 'Loop', ms: 1200, rest: 0, make: (c) => [...at(who(c), 'scaleY', [[0, 1], [.2, 1.1], [.4, .92], [.6, 1.07], [.8, .95], [1, 1]], base(c.box)), ...at(who(c), 'rotate', [[0, 0], [.2, 3], [.4, -3], [.6, 2], [.8, -2], [1, 0]], base(c.box))], fallback: SETTLE },
  pulse: { label: 'pulse', category: 'Pulse', ms: 1000, rest: .35, make: (c) => at(who(c), 'scale', [[0, 1], [.35, .82], [.7, 1.06], [1, 1]], mid(c.box)), fallback: SETTLE },
  beat: { label: 'heartbeat', category: 'Pulse', ms: 1000, rest: .15, make: (c) => at(who(c), 'scale', [[0, 1], [.16, 1.14], [.32, .97], [.48, 1.09], [.7, 1], [1, 1]], mid(c.box)), fallback: [['scale', [[0, 1], [.16, 1.1], [.32, .97], [.48, 1.06], [.7, 1], [1, 1]]]] },
  needle: { label: 'reading', category: 'Transform', ms: 1300, rest: .4, make: (c) => at(c.t, 'rotate', [[0, 0], [.3, -38], [.65, 18], [.85, -6], [1, 0]], hub(c)), fallback: SETTLE },
  tick: { label: 'ticks', category: 'Rotate', ms: 1600, ease: IO, rest: .3, make: (c) => at(c.t, 'rotate', [[0, 0], [1, 360]], [r2(c.arg ? +c.arg.split(',')[0] : 12), r2(c.arg ? +c.arg.split(',')[1] : 12)]), fallback: SETTLE },
  metronome: { label: 'keeps time', category: 'Loop', ms: 1400, rest: 0, make: (c) => at(c.t, 'rotate', [[0, 0], [.5, -56], [1, 0]], ends(c.t[0].d)[0].map(r2) as Pt), fallback: [['rotate', [[0, 0], [.25, -5], [.75, 5], [1, 0]], 'b']] },
  draw: { label: 'draws', category: 'Draw', ms: 1200, ease: IO, rest: .45, make: (c) => at(who(c), 'draw', [[0, 0], [.85, 1], [1, 1]]), fallback: SETTLE },
  shake: { label: 'shake', category: 'Hover', ms: 600, rest: .6, make: (c) => at(who(c), 'rotate', [[0, 0], [.15, -9], [.35, 8], [.55, -6], [.75, 4], [1, 0]], mid(c.box)) },
  strum: { label: 'strum', category: 'Hover', ms: 700, rest: .5, make: (c) => at(who(c), 'rotate', [[0, 0], [.12, 3], [.24, -3], [.38, 2.4], [.52, -2], [.7, 1.2], [1, 0]], mid(c.box)) },
  hop: { label: 'hop', category: 'Bounce', ms: 750, rest: .5, make: (c) => at(who(c), 'y', [[0, 0], [.32, -2.6], [.58, 0], [.76, -.8], [1, 0]]), fallback: [['y', [[0, 0], [.32, -2], [.58, 0], [.76, -.6], [1, 0]]]] },
  drop: { label: 'drops in', category: 'Bounce', ms: 750, rest: .55, make: (c) => [...at(who(c), 'y', [[0, 0], [.01, -5], [.5, 0], [.7, -1.1], [1, 0]]), ...at(who(c), 'opacity', [[0, 1], [.01, .1], [.35, 1], [1, 1]])], fallback: [['y', [[0, 0], [.35, -2], [.7, .4], [1, 0]]]] },
  fall: { label: 'drifts down', category: 'Transform', ms: 1700, rest: .3, make: (c) => [...at(who(c), 'y', [[0, 0], [.01, -3.500], [1, 0]]), ...at(who(c), 'rotate', [[0, 0], [.01, 10], [.35, -12], [.7, 7], [1, 0]], mid(c.box)), ...at(who(c), 'opacity', [[0, 1], [.01, .2], [.25, 1], [1, 1]])] },
  tilt: { label: 'tilt', category: 'Transform', ms: 800, rest: .5, make: (c) => at(who(c), 'rotate', [[0, 0], [.4, -13], [.75, 4], [1, 0]], mid(c.box)) },
  chop: { label: 'swings', category: 'Transform', ms: 800, rest: .5, make: (c) => at(who(c), 'rotate', [[0, 0], [.35, -16], [.6, 9], [.8, -3], [1, 0]], [r2(c.box.x0), r2(c.box.y1)]), fallback: SETTLE },
  gavel: { label: 'strikes', category: 'Transform', ms: 850, rest: .5, make: (c) => at([...c.list('b'), ...c.list('o0'), ...c.list('o1-2'), ...c.list('o4-5')], 'rotate', [[0, 0], [.35, -20], [.55, 8], [.7, -4], [.85, 2], [1, 0]], [3.5, 20]), fallback: [['rotate', [[0, 0], [.35, -10], [.6, 6], [1, 0]]]] },
  'go-r': go(4, 0, 'moves right'), 'go-l': go(-4, 0, 'moves left'), 'go-u': go(0, -4, 'moves up'), 'go-d': go(0, 4, 'moves down'),
  'go-ur': go(4, -4, 'departs'), 'go-dl': go(-4, 4, 'arrives'), 'go-dr': go(4, 4, 'moves on'),
  slide: { label: 'slides', category: 'Transform', ms: 1000, rest: .4, make: (c) => { const v = +(c.arg || 1.6); return at(who(c), 'x', [[0, 0], [.35, v], [.7, -v * .6], [1, 0]]); }, fallback: [['x', [[0, 0], [.35, 1.2], [.7, -.8], [1, 0]]]] },
  toggle: { label: 'switches', category: 'Click', ms: 1100, rest: .4, ease: IO, make: (c) => { const b = box(subs(c.q, 'b')); return at(c.t, 'x', [[0, 0], [.35, r2(2 * (b.cx - c.box.cx))], [.6, r2(2 * (b.cx - c.box.cx))], [1, 0]]); }, fallback: SETTLE },
  'slide-diag': { label: 'extends', category: 'Transform', ms: 800, rest: .5, make: (c) => [...at(who(c), 'x', [[0, 0], [.2, -2], [.6, .8], [1, 0]]), ...at(who(c), 'y', [[0, 0], [.2, 2], [.6, -.8], [1, 0]])] },
  eject: { label: 'comes out', category: 'Reveal', ms: 1000, rest: .45, make: (c) => at(c.t, 'y', [[0, 0], [.2, -3.500], [.7, .5], [1, 0]]), fallback: SETTLE },
  'eject-u': { label: 'pops up', category: 'Reveal', ms: 900, rest: .45, make: (c) => at(c.t, 'y', [[0, 0], [.3, 3], [.6, -.9], [.8, .2], [1, 0]]), fallback: SETTLE },
  sink: { label: 'slots in', category: 'Transform', ms: 900, rest: .5, make: (c) => at(who(c), 'y', [[0, 0], [.35, -2.200], [.7, .5], [1, 0]]), fallback: [['y', [[0, 0], [.35, -1.500], [.7, .4], [1, 0]]]] },
  press: { label: 'press', category: 'Click', ms: 420, rest: .7, make: (c) => (c.ref ? at(c.t, 'y', [[0, 0], [.4, 1.200], [.75, -.2], [1, 0]]) : at('all', 'scale', [[0, 1], [.4, .88], [.75, 1.03], [1, 1]])), fallback: SETTLE },
  pump: { label: 'pumps', category: 'Loop', ms: 900, rest: 0, make: (c) => at(c.t, 'y', [[0, 0], [.5, 2], [1, 0]]), fallback: SETTLE },
  stamp: { label: 'stamps', category: 'Click', ms: 800, rest: .5, make: (c) => at(who(c), 'y', [[0, 0], [.35, -3], [.55, .7], [.75, -.2], [1, 0]]), fallback: [['y', [[0, 0], [.35, -2], [.55, .5], [1, 0]]]] },
  stack: { label: 'stacks', category: 'Reveal', ms: 1200, rest: .4, make: (c) => { const x = c.ref ? c : { ...c, t: [...c.list('b'), ...c.list('s')].sort((a, b) => b.box.y1 - a.box.y1) }; return [...stagger(x, 'y', (a, b) => [[0, 0], [.05, -4], [a, -4], [b, 0], [1, 0]]), ...stagger(x, 'opacity', (a, b) => [[0, 1], [.05, 0], [a, 0], [r2(b - .1), 1], [1, 1]])]; }, fallback: SETTLE },
  part: { label: 'separates', category: 'Transform', ms: 900, rest: .45, make: (c) => [...at(c.t, 'x', [[0, 0], [.4, -1.400], [.6, -1.400], [1, 0]]), ...at(c.list(c.arg), 'x', [[0, 0], [.4, 1.400], [.6, 1.400], [1, 0]])], fallback: SETTLE },
  keys: { label: 'plays', category: 'Click', ms: 1000, rest: .4, make: (c) => stagger(c, 'y', (a, b) => [[0, 0], [a, 0], [r2((a + b) / 2), 1], [b, 0], [1, 0]], undefined, .22), fallback: SETTLE },
  type: { label: 'typing', category: 'Loop', ms: 1200, rest: .1, make: (c) => stagger(c, 'y', (a, b) => [[0, 0], [a, 0], [r2((a + b) / 2), -1.800], [b, 0], [1, 0]], undefined, .4), fallback: SETTLE },
  drip: { label: 'drips', category: 'Loop', ms: 1200, rest: .1, make: (c) => [...stagger(c, 'y', (a, b) => [[0, 0], [a, 0], [b, 2.600], [r2(b + .01), -1.500], [1, 0]], undefined, .4), ...stagger(c, 'opacity', (a, b) => [[0, 1], [a, 1], [b, 0], [r2(b + .01), 0], [1, 1]], undefined, .4)], fallback: [['y', [[0, 0], [.5, 1], [1, 0]]]] },
  bubbles: { label: 'bubbles', category: 'Loop', ms: 1500, rest: 0, make: (c) => [...stagger(c, 'y', (a, b) => [[0, 0], [a, 0], [b, -3], [r2(b + .01), 1], [1, 0]], undefined, .45), ...stagger(c, 'opacity', (a, b) => [[0, 1], [a, 1], [b, 0], [r2(b + .01), 0], [1, 1]], undefined, .45)], fallback: SETTLE },
  breathe: { label: 'breathes', category: 'Loop', ms: 3000, rest: 0, make: (c) => at(who(c), 'scale', [[0, 1], [.45, 1.050], [.9, .97], [1, 1]], mid(c.box)), fallback: SETTLE },
  step: { label: 'steps', category: 'Loop', ms: 1100, rest: .2, make: (c) => (c.ref ? c.t.flatMap((t, i) => at([t], 'y', i % 2 ? [[0, 0], [.5, 0], [.75, -1.400], [1, 0]] : [[0, 0], [.25, -1.400], [.5, 0], [1, 0]])) : at('all', 'rotate', [[0, 0], [.25, -4], [.75, 4], [1, 0]], base(c.all))), fallback: SETTLE },
  'roll-r': { label: 'rolls forward', category: 'Transform', ms: 1100, rest: .45, make: (c) => at(who(c), 'x', [[0, 0], [.45, 2.600], [.8, -.5], [1, 0]]) },
  drive: { label: 'drives', category: 'Loop', ms: 1200, rest: .15, make: () => [...at('all', 'x', [[0, 0], [.4, 1.600], [.8, -.6], [1, 0]]), ...at('all', 'y', [[0, 0], [.15, -.5], [.3, 0], [.5, -.4], [.65, 0], [1, 0]])] },
  sway: { label: 'sways', category: 'Loop', ms: 2400, rest: 0, make: (c) => at(who(c), 'rotate', [[0, 0], [.25, 5], [.75, -5], [1, 0]], base(c.box)), fallback: [['rotate', [[0, 0], [.25, 3], [.75, -3], [1, 0]], 'b']] },
  'sway-l': { label: 'catches wind', category: 'Loop', ms: 1800, rest: 0, make: (c) => at(who(c), 'scaleX', [[0, 1], [.3, .88], [.6, 1.040], [.8, .94], [1, 1]], [r2(c.box.x0), r2(c.box.cy)]), fallback: SETTLE },
  bob: { label: 'bobs', category: 'Loop', ms: 2600, rest: 0, make: (c) => [...at(who(c), 'y', [[0, 0], [.25, -1.100], [.75, .8], [1, 0]]), ...at(who(c), 'rotate', [[0, 0], [.35, 4], [.8, -4], [1, 0]], mid(c.box))] },
  rock: { label: 'rocks', category: 'Loop', ms: 2400, rest: 0, make: (c) => at(who(c), 'rotate', [[0, 0], [.25, 6], [.75, -6], [1, 0]], base(c.box)), fallback: [['rotate', [[0, 0], [.25, 4], [.75, -4], [1, 0]], 'b']] },
  float: { label: 'floats', category: 'Loop', ms: 2800, rest: 0, make: (c) => at(who(c), 'y', [[0, 0], [.5, -1.700], [1, 0]]) },
  'float-part': { label: 'rises', category: 'Loop', ms: 2400, rest: 0, make: (c) => [...at(c.t, 'y', [[0, 0], [.6, -2], [.61, 1], [1, 0]]), ...at(c.t, 'opacity', [[0, 1], [.6, 0], [.61, 0], [1, 1]])], fallback: SETTLE },
  drift: { label: 'drifts', category: 'Loop', ms: 3200, rest: 0, make: (c) => at(who(c), 'x', [[0, 0], [.3, 1.300], [.75, -1.100], [1, 0]]), fallback: [['x', [[0, 0], [.3, .9], [.75, -.8], [1, 0]]]] },
  scan: { label: 'searches', category: 'Hover', ms: 1400, rest: .35, make: (c) => [...at(who(c), 'x', [[0, 0], [.25, 1.700], [.5, 0], [.75, -1.700], [1, 0]]), ...at(who(c), 'y', [[0, 0], [.25, -1.500], [.5, -2.200], [.75, -.7], [1, 0]])] },
  look: { label: 'looks around', category: 'Hover', ms: 1500, rest: .35, make: (c) => at(who(c), 'x', [[0, 0], [.2, -1.600], [.4, -1.600], [.6, 1.600], [.8, 1.600], [1, 0]]), fallback: SETTLE },
  shine: { label: 'turns to the light', category: 'Transform', ms: 1000, rest: .5, make: (c) => at(who(c), 'scaleX', [[0, 1], [.35, .8], [.7, 1.040], [1, 1]], mid(c.box)) },
  flip: { label: 'flips', category: 'Transform', ms: 900, ease: IO, rest: .5, make: (c) => at(who(c), 'scaleX', [[0, 1], [.25, .06], [.5, 1], [.75, .06], [1, 1]], mid(c.box)) },
  page: { label: 'page turns', category: 'Transform', ms: 1000, rest: .45, make: (c) => at(who(c), 'scaleX', [[0, 1], [.4, .55], [.75, 1.030], [1, 1]], [r2(c.box.x0), r2(c.box.cy)]), fallback: SETTLE },
  'flip-page': { label: 'date changes', category: 'Transform', ms: 1000, rest: .45, make: (c) => { const l = c.ref ? c.t : c.list('d').slice(1); return [...at(l, 'y', [[0, 0], [.35, -2.500], [.36, 2.500], [.8, 0], [1, 0]]), ...at(l, 'opacity', [[0, 1], [.3, 0], [.4, 0], [.75, 1], [1, 1]])]; }, fallback: SETTLE },
  peel: { label: 'peels', category: 'Transform', ms: 900, rest: .5, make: (c) => at(who(c), 'rotate', [[0, 0], [.4, -9], [.8, 2], [1, 0]], [r2(c.box.x0), r2(c.box.y0)]) },
  unroll: { label: 'unrolls', category: 'Reveal', ms: 1000, rest: .5, make: (c) => at(who(c), 'scaleY', [[0, 1], [.05, .4], [.7, 1.030], [1, 1]], top(c.box)) },
  blink: { label: 'blinks', category: 'Hover', ms: 520, rest: .75, make: (c) => at(c.t, 'scaleY', [[0, 1], [.45, .08], [1, 1]], mid(c.box)), fallback: SETTLE },
  write: { label: 'writes', category: 'Transform', ms: 1100, rest: .4, make: (c) => [...at(who(c), 'x', [[0, 0], [.2, -1.500], [.4, 0], [.6, 1.300], [.8, 2], [1, 0]]), ...at(who(c), 'y', [[0, 0], [.2, .8], [.4, -.6], [.6, .8], [.8, -.4], [1, 0]])], fallback: [['x', [[0, 0], [.4, -1], [.7, 1], [1, 0]]]] },
  sweep: { label: 'sweeps', category: 'Transform', ms: 1200, rest: .35, make: (c) => at(who(c), 'rotate', [[0, 0], [.25, 13], [.75, -13], [1, 0]], c.ref ? [r2(c.box.x0), r2(c.box.y0)] : top(c.box)), fallback: [['rotate', [[0, 0], [.25, 6], [.75, -6], [1, 0]]]] },
  rub: { label: 'rubs', category: 'Transform', ms: 800, rest: .5, make: (c) => at(who(c), 'x', [[0, 0], [.17, -1.700], [.33, 1.700], [.5, -1.700], [.67, 1.700], [.84, -.8], [1, 0]]) },
  saw: { label: 'saws', category: 'Transform', ms: 1000, rest: .4, make: (c) => [...at(who(c), 'x', [[0, 0], [.2, -2.200], [.45, 2], [.7, -1.800], [1, 0]]), ...at(who(c), 'y', [[0, 0], [.2, -.4], [.45, .5], [.7, 0], [1, 0]])] },
  pinch: { label: 'grips', category: 'Transform', ms: 800, rest: .5, make: (c) => at(who(c), 'scaleX', [[0, 1], [.35, 1.100], [.65, .84], [1, 1]], mid(c.box)) },
  kickflip: { label: 'flips', category: 'Bounce', ms: 950, rest: .5, make: () => [...at('all', 'rotate', [[0, 0], [.15, -12], [.7, 360], [1, 360]], [12, 13]), ...at('all', 'y', [[0, 0], [.4, -4], [.75, 0], [1, 0]])] },
  lift: { label: 'lifts', category: 'Transform', ms: 1500, rest: .25, make: () => at('all', 'y', [[0, 0], [.35, -2.800], [.55, -2.800], [.85, .4], [1, 0]]) },
  punch: { label: 'punches', category: 'Hover', ms: 520, rest: .65, make: () => at('all', 'x', [[0, 0], [.25, -1.500], [.55, 3.500], [1, 0]]) },
  dribble: { label: 'dribbles', category: 'Bounce', ms: 800, rest: 0, make: (c) => at('all', 'y', [[0, 0], [.5, -3], [1, 0]], base(c.all)) },
  wobble: { label: 'wobbles', category: 'Hover', ms: 1200, rest: .4, make: (c) => at('all', 'rotate', [[0, 0], [.15, 10], [.35, -8], [.55, 6], [.75, -3], [1, 0]], base(c.all)) },
  spring: { label: 'compresses', category: 'Bounce', ms: 1000, rest: .3, make: (c) => at('all', 'scaleY', [[0, 1], [.3, .72], [.55, 1.080], [.75, .95], [1, 1]], base(c.all)) },
  squeeze: { label: 'squeezes', category: 'Click', ms: 800, rest: .4, make: (c) => at(c.t, 'scaleX', [[0, 1], [.4, .7], [1, 1]], mid(c.box)), fallback: SETTLE },
  switch: { label: 'closes', category: 'Click', ms: 1000, rest: .4, make: (c) => at(c.t, 'rotate', [[0, 0], [.35, 36], [.65, 36], [1, 0]], ends(c.t[0].d)[0].map(r2) as Pt), fallback: SETTLE },
  'swap-in': { label: 'flips bits', category: 'Reveal', ms: 1100, rest: .35, make: (c) => [...at(c.t, 'y', [[0, 0], [.4, -1.500], [1, 0]]), ...at(c.list(c.arg), 'y', [[0, 0], [.4, 1.500], [1, 0]])], fallback: SETTLE },
  flow: { label: 'flows', category: 'Reveal', ms: 1400, rest: .2, make: (c) => { const l = [...c.list('b0'), ...c.list('o0'), ...c.list('s'), ...c.list('o1'), ...c.list('b1')]; return stagger({ ...c, t: l }, 'opacity', vis); }, fallback: SETTLE },
  flutter: { label: 'flutters', category: 'Loop', ms: 420, rest: 0, make: (c) => at(c.t, 'scaleX', [[0, 1], [.5, .62], [1, 1]], [12, r2(c.box.cy)]), fallback: SETTLE },
  fade: { label: 'mixes', category: 'Loop', ms: 2000, rest: 0, make: (c) => c.t.flatMap((t, i) => at([t], 'y', i % 2 ? [[0, 0], [.3, 2.500], [.7, -.5], [1, 0]] : [[0, 0], [.3, -2.500], [.7, 1], [1, 0]])), fallback: SETTLE },
  barber: { label: 'turns', category: 'Loop', ms: 1400, ease: 'linear', rest: 0, make: (c) => at(c.t, 'y', [[0, 0], [.5, -1.500], [1, 0]]), fallback: SETTLE },
  blinds: { label: 'closes', category: 'Reveal', ms: 1300, rest: .4, make: (c) => at(c.t, 'scaleY', [[0, 1], [.35, .15], [.5, .15], [1, 1]], top(c.box)), fallback: SETTLE },
  'open-shell': { label: 'opens', category: 'Transform', ms: 1200, rest: .4, make: (c) => at('all', 'scaleY', [[0, 1], [.35, .82], [.7, 1.040], [1, 1]], base(c.all)) },
  'reveal-up': { label: 'rises', category: 'Entrance', ms: 900, rest: .6, make: () => [...at('all', 'y', [[0, 0], [.02, 4], [.8, -.2], [1, 0]]), ...at('all', 'opacity', [[0, 1], [.02, 0], [.5, 1], [1, 1]])] },
  plug: { label: 'plugs in', category: 'Click', ms: 800, rest: .5, make: () => at('all', 'y', [[0, 0], [.35, 3], [.65, -.6], [1, 0]]) },
  pour: { label: 'pours', category: 'Transform', ms: 1400, rest: .4, make: (c) => at('all', 'rotate', [[0, 0], [.35, -15], [.65, -15], [1, 0]], mid(c.all)) },
  swipe: { label: 'swipes', category: 'Hover', ms: 800, rest: .5, make: () => at('all', 'x', [[0, 0], [.3, -2.500], [.7, 2.500], [1, 0]]) },
  jiggle: { label: 'jiggles', category: 'Hover', ms: 750, rest: .5, make: (c) => [...at('all', 'rotate', [[0, 0], [.2, -5], [.45, 4], [.7, -2], [1, 0]], base(c.all)), ...at('all', 'scale', [[0, 1], [.3, 1.050], [1, 1]], base(c.all))] },
  'wiggle-in': { label: 'steers', category: 'Hover', ms: 1100, rest: .35, make: (c) => c.t.flatMap((t, i) => at([t], i % 2 ? 'y' : 'x', [[0, 0], [.3, .9], [.7, -.9], [1, 0]])), fallback: SETTLE },
  shackle: { label: 'locks', category: 'Click', ms: 900, rest: .5, make: (c) => [...at(c.t, 'y', [[0, 0], [.3, -2], [.55, .5], [.75, 0], [1, 0]]), ...at(c.list('b'), 'y', [[0, 0], [.5, 0], [.62, .5], [.8, 0], [1, 0]])], fallback: SETTLE },
  unshackle: { label: 'unlocks', category: 'Click', ms: 1000, rest: .5, make: (c) => at(c.t, 'rotate', [[0, 0], [.25, 12], [.55, -10], [.8, 2], [1, 0]], [7.5, 10]), fallback: SETTLE },
  fill: { label: 'charges', category: 'Loading', ms: 1500, rest: .25, make: (c) => at(c.t, 'scaleX', [[0, 1], [.05, .08], [.75, 1], [1, 1]], [r2(c.box.x0), r2(c.box.cy)]), fallback: SETTLE },
  shutter: { label: 'shutter fires', category: 'Click', ms: 700, rest: .65, make: (c) => at(c.t, 'scale', [[0, 1], [.3, .12], [.45, .12], [.8, 1.070], [1, 1]], mid(c.box)), fallback: SETTLE },
  grow: { label: 'grows', category: 'Entrance', ms: 1300, rest: .5, make: (c) => at(who(c), 'scale', [[0, 1], [.04, .5], [.75, 1.050], [1, 1]], base(c.box)), fallback: SETTLE },
  'needle-c': { label: 'finds north', category: 'Transform', ms: 1500, rest: .35, make: (c) => at(c.t, 'rotate', [[0, 0], [.25, 70], [.5, -40], [.7, 18], [.87, -7], [1, 0]], mid(c.box)), fallback: SETTLE },
  'wave-x': { label: 'twists', category: 'Loop', ms: 1800, rest: 0, make: (c) => { const l = c.list('o'); return l.flatMap((t, i) => at([t], 'x', [[0, 0], [.25, r2(Math.sin(i * 1.200) * 1.600 + .3)], [.75, r2(-Math.sin(i * 1.200) * 1.600 - .3)], [1, 0]])); }, fallback: [['x', [[0, 0], [.25, 1], [.75, -1], [1, 0]]]] },
  'swing-b': { label: 'steers', category: 'Hover', ms: 1000, rest: .4, make: (c) => at([...c.t, ...c.list('o')], 'rotate', [[0, 0], [.3, 20], [.65, -20], [1, 0]], [12, 16]), fallback: [['rotate', [[0, 0], [.3, 7], [.65, -7], [1, 0]], 'b']] },
  hourglass: { label: 'turns over', category: 'Rotate', ms: 1600, ease: IO, rest: .4, make: (c) => at('all', 'rotate', [[0, 0], [.35, 180], [.6, 180], [1, 360]], mid(c.all)) },
  scanline: { label: 'scans', category: 'Hover', ms: 1500, rest: .3, make: (c) => at(c.t.filter((t) => t.box.h < .6 && t.box.w > 8), 'y', [[0, 0], [.25, -5], [.75, 5], [1, 0]]), fallback: SETTLE },
  'jiggle-p': { label: 'jiggles', category: 'Hover', ms: 750, rest: .5, make: (c) => at(who(c), 'rotate', [[0, 0], [.2, -12], [.45, 10], [.7, -5], [1, 0]], base(c.box)), fallback: SETTLE },
  'swap-x': { label: 'trades places', category: 'Transform', ms: 1000, rest: .45, make: (c) => c.t.flatMap((t, i) => at([t], 'y', [[0, 0], [.4, i % 2 ? 1.300 : -1.300], [1, 0]])), fallback: SETTLE },
  'drip-s': { label: 'drips', category: 'Loop', ms: 1300, rest: .2, make: (c) => [...at(who(c), 'y', [[0, 0], [.45, 2], [.46, -2], [1, 0]]), ...at(who(c), 'opacity', [[0, 1], [.4, 0], [.5, 0], [.8, 1], [1, 1]])], fallback: SETTLE },
  'drive-p': { label: 'drives', category: 'Transform', ms: 1200, rest: .3, make: (c) => at(who(c), 'x', [[0, 0], [.4, 1.700], [.8, -.7], [1, 0]]), fallback: [['x', [[0, 0], [.4, 1.500], [.8, -.6], [1, 0]]]] },
  'fly-p': { label: 'takes off', category: 'Transform', ms: 1100, rest: .35, make: (c) => [...at(who(c), 'y', [[0, 0], [.45, -3], [.46, 3], [1, 0]]), ...at(who(c), 'opacity', [[0, 1], [.4, 0], [.5, 0], [.8, 1], [1, 1]])], fallback: SETTLE },
  'type-p': { label: 'pops up', category: 'Hover', ms: 800, rest: .5, make: (c) => at(who(c), 'scale', [[0, 1], [.25, .75], [.65, 1.120], [1, 1]], base(c.box)), fallback: SETTLE },
  'needle-p': { label: 'turns', category: 'Rotate', ms: 1700, ease: IO, rest: .3, make: (c) => at(who(c), 'rotate', [[0, 0], [1, 360]], mid(c.box)), fallback: SETTLE },
  'reveal-p': { label: 'rises', category: 'Entrance', ms: 900, rest: .5, make: (c) => [...at(who(c), 'y', [[0, 0], [.05, 2.500], [.8, -.2], [1, 0]]), ...at(who(c), 'opacity', [[0, 1], [.05, .1], [.5, 1], [1, 1]])], fallback: SETTLE },
  'roll-p': { label: 'rolls', category: 'Transform', ms: 1200, rest: .4, make: (c) => at(who(c), 'rotate', [[0, 0], [.4, 32], [.8, -14], [1, 0]], mid(c.box)), fallback: SETTLE },
  'blink-p': { label: 'blinks', category: 'Hover', ms: 700, rest: .6, make: (c) => at(who(c), 'scaleY', [[0, 1], [.4, .35], [.75, 1.050], [1, 1]], mid(c.box)), fallback: SETTLE },
  'turn-s': { label: 'unlocks', category: 'Transform', ms: 950, rest: .45, make: (c) => at(who(c), 'rotate', [[0, 0], [.4, 38], [.6, 38], [1, 0]], mid(c.box)), fallback: SETTLE },
  'lift-p': { label: 'lifts', category: 'Transform', ms: 1300, rest: .3, make: (c) => at(who(c), 'y', [[0, 0], [.35, -1.900], [.55, -1.900], [.85, .3], [1, 0]]), fallback: SETTLE },
  'float-p': { label: 'floats', category: 'Loop', ms: 2600, rest: 0, make: (c) => at(who(c), 'y', [[0, 0], [.5, -1.400], [1, 0]]), fallback: SETTLE },
  'fill-p': { label: 'charges', category: 'Loading', ms: 1400, rest: .3, make: (c) => at(c.t.slice(-1), 'scaleX', [[0, 1], [.05, .1], [.75, 1], [1, 1]], [r2(c.t[c.t.length - 1].box.x0), r2(c.box.cy)]), fallback: SETTLE },
  half: { label: 'turns over', category: 'Rotate', ms: 1600, ease: IO, rest: .35, make: (c) => at(who(c), 'rotate', [[0, 0], [.35, 180], [.6, 180], [1, 360]], mid(c.box)), fallback: SETTLE },
  fly: { label: 'flies', category: 'Transform', ms: 1000, rest: .4, make: () => [...at('all', 'x', [[0, 0], [.45, 7], [.46, -7], [1, 0]]), ...at('all', 'y', [[0, 0], [.45, -7], [.46, 7], [1, 0]]), ...at('all', 'opacity', [[0, 1], [.4, 0], [.55, 0], [.85, 1], [1, 1]])] },
};
const words = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Commands and symbols are read, not watched. They play once as they appear, except the few whose job is ongoing. */
const ONCE = new Set(['Arrows', 'Actions', 'Charts', 'Files & Documents', 'Design', 'Development']), KEEP = new Set(['refresh', 'download', 'upload', 'folder', 'folder-open', 'link', 'terminal', 'text-cursor']);
const cache = new WeakMap<Shape, Motion>();
/** The icon's own animation. Falls back to a library preset only if the spec names one. */
export function motionOf(g: Pick<Glyph, 'id' | 'name' | 'shape' | 'anim'> & { category?: string }): Motion {
  const hit = cache.get(g.shape); if (hit) return hit;
  const [verb, ref = '', arg = ''] = g.anim.split(':'), mv = MOVES[verb]; let mo: Motion;
  if (!mv) { const p = MOTION_MAP.get(g.anim as never); if (!p) throw new Error(`${g.id}: unknown motion ${g.anim}`); mo = { ...p, id: `${g.id}-${verb}`, name: `${g.name} ${p.name.toLowerCase()}` }; }
  else {
    const q = g.shape, all = box(FIELDS.flatMap((k) => subs(q, k))), t = ref ? targets(q, ref) : [];
    if (ref && !t.length) throw new Error(`${g.id}: ${g.anim} points at a part that is not drawn`);
    const c: Ctx = { q, t, ref, arg, all, box: t.length ? box(t.map((x) => x.d)) : all, list: (r) => targets(q, r) };
    const og = (o?: 'c' | 't' | 'b'): Pt => (o === 't' ? top(all) : o === 'b' ? base(all) : mid(all)), tracks = mv.make(c);
    if (!tracks.length) throw new Error(`${g.id}: ${g.anim} produced no movement`);
    mo = { id: `${g.id}-${verb}`, name: `${g.name} ${mv.label}`, category: mv.category, note: `${words(mv.label)}. Made for ${g.name}.`, duration: mv.ms, delay: 0, easing: mv.ease ?? SOFT, loop: false, direction: 'normal', trigger: 'hover', origin: mid(all), rest: mv.rest, tracks: tracks.map((k) => (k.origin ? k : { ...k, origin: undefined })), fallback: (mv.fallback ?? SETTLE)!.map(([prop, keys, o]) => ({ part: 'all', prop, keys, origin: og(o) })) };
  }
  if (ONCE.has(g.category ?? '') && !KEEP.has(g.id)) mo = { ...mo, rest: undefined };
  cache.set(g.shape, mo); return mo;
}
/** "signature" (or nothing) means the icon's own motion, anything else names a library preset. */
export const motionFor = (g: Pick<Glyph, 'id' | 'name' | 'shape' | 'anim'> & { category?: string }, spec?: string | null): Motion => (spec && MOTION_MAP.get(spec as never)) || motionOf(g);
/** Continuous version for the gallery: the movement, then a pause. Null when an icon should play once and rest. */
export function ambient(mo: Motion): Motion | null {
  if (mo.loop) return mo; if (mo.rest === undefined || mo.rest >= .7) return null; if (!mo.rest) return { ...mo, loop: true };
  const live = 1 - mo.rest, sq = (l: Track[]) => l.map((k) => { const last = k.keys[k.keys.length - 1], first = k.keys[0][1]; const keys = k.keys.map(([t, v]): [number, number] => [Math.round(t * live * 1000) / 1000, v]); return { ...k, keys: [...keys, [1, k.prop === 'rotate' && last[1] % 360 === 0 ? last[1] : last[1] === first ? first : last[1]] as [number, number]] }; });
  return { ...mo, loop: true, duration: Math.round(mo.duration / live), tracks: sq(mo.tracks), fallback: mo.fallback && sq(mo.fallback) };
}
