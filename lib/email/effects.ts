import { mixHex, paint, uid, type Block, type Color, type Effect, type EffectOf, type EffectType, type Theme } from './schema';
import { groundOf, rgba } from './look';
/**
 * One place that knows what an effect is, how it is drawn, and what an email can do with it.
 * The canvas and the exporter both read from here, so neither can show something that the other does not know about.
 */
export type Target = 'text' | 'image' | 'button' | 'box';
/** css: a rule in the style sheet, dropped by some apps. layer: a small picture behind the content. picture: the block is drawn as an image. */
export type Way = 'css' | 'layer' | 'picture';
export const FX: Record<EffectType, { name: string; icon: string; on: Partial<Record<Target, Way>>; note: string }> = {
  inner: { name: 'Inner shadow', icon: 'frame', on: { button: 'css', box: 'css', image: 'picture' }, note: 'Outlook on Windows skips it.' },
  drop: { name: 'Drop shadow', icon: 'copy', on: { text: 'css', image: 'css', button: 'css', box: 'css' }, note: 'Outlook on Windows skips it. Some Gmail apps do too.' },
  blur: { name: 'Layer blur', icon: 'target', on: { text: 'picture', image: 'picture', button: 'picture' }, note: '' },
  bgblur: { name: 'Background blur', icon: 'layers', on: { box: 'css', button: 'css' }, note: 'Apple Mail shows it. Everywhere else the fill is solid.' },
  noise: { name: 'Noise', icon: 'grid', on: { image: 'picture', button: 'layer', box: 'layer' }, note: 'Outlook on Windows shows it on sections only.' },
  texture: { name: 'Texture', icon: 'table', on: { image: 'picture', button: 'layer', box: 'layer' }, note: 'Outlook on Windows shows it on sections only.' },
  glass: { name: 'Glass', icon: 'cloud', on: { image: 'picture', box: 'css', button: 'css' }, note: 'Apple Mail blurs what is behind it. Everywhere else it is a solid color, mixed to look the same.' },
  shader: { name: 'Shader', icon: 'magic-wand', on: { image: 'picture', box: 'layer', button: 'layer' }, note: 'Outlook on Windows shows it on sections only.' },
  tilt: { name: '3D transform', icon: 'package', on: { text: 'picture', image: 'picture', button: 'picture' }, note: '' },
  persp: { name: 'Perspective', icon: 'expand', on: { text: 'picture', image: 'picture', button: 'picture' }, note: '' },
};
export const targetOf = (b: Block): Target | null => (b.type === 'image' || (b.type === 'logo' && b.src) ? 'image' : b.type === 'button' ? (b.kind === 'link' ? 'text' : 'button') : b.type === 'heading' || b.type === 'text' || b.type === 'logo' ? 'text' : null);
const id = () => uid('e');
/** A new effect with values that can be seen at once. */
export const freshEffect = (t: EffectType): Effect => ({
  drop: { id: id(), t: 'drop', x: 0, y: 8, blur: 24, spread: -4, color: '#000000', op: .22 }, inner: { id: id(), t: 'inner', x: 0, y: 2, blur: 8, spread: 0, color: '#000000', op: .25 }, blur: { id: id(), t: 'blur', r: 4 }, bgblur: { id: id(), t: 'bgblur', r: 12 },
  noise: { id: id(), t: 'noise', style: 'noise', op: .12, size: 1, color: '#000000', mono: true, seed: 7 }, texture: { id: id(), t: 'texture', kind: 'paper', op: .1, scale: 2, color: '#000000' }, glass: { id: id(), t: 'glass', tint: '#ffffff', op: .35, r: 16, edge: .5, frost: 0 },
  shader: { id: id(), t: 'shader', kind: 'mesh', colors: ['accent', 'tint', 'ink'], scale: 1, angle: 30, seed: 12, op: 1 }, tilt: { id: id(), t: 'tilt', rx: 12, ry: -18, rz: 4, scale: .9, d: 900 }, persp: { id: id(), t: 'persp', h: 24, v: 0, d: 600 },
} as Record<EffectType, Effect>)[t];
const OLD = { sm: [0, 1, 3, 0, .14], md: [0, 6, 18, -4, .18], lg: [0, 18, 44, -10, .28] } as const;
/** The three ready shadows of older emails, as an effect that can be edited. */
export const oldShadow = (s: keyof typeof OLD): EffectOf<'drop'> => { const [x, y, blur, spread, op] = OLD[s]; return { id: `old-${s}`, t: 'drop', x, y, blur, spread, op, color: '#000000' }; };
interface Has { shadow?: keyof typeof OLD; fx?: Effect[] }
/** Everything on an item, also what is switched off. */
export const effectsOf = (n: object): Effect[] => { const x = n as Has; return [...(x.shadow ? [oldShadow(x.shadow)] : []), ...(x.fx ?? [])]; };
export const active = (n: object, target: Target | null) => (target ? effectsOf(n).filter((e) => !e.off && FX[e.t].on[target]) : []);
/** Rotation, 3D and layer blur cannot live in a mail app. A block that has one is drawn as a picture for the email, and stays editable here. */
export const needsPicture = (b: Block) => { const t = targetOf(b); return !!t && (!!b.rot || active(b, t).some((e) => FX[e.t].on[t] === 'picture')); };

const u = (v: number) => (v ? `${v}px` : '0');
export const shadowCss = (t: Theme, l: Effect[], inner = true) => l.filter((e): e is EffectOf<'drop'> | EffectOf<'inner'> => e.t === 'drop' || (inner && e.t === 'inner')).map((e) => `${e.t === 'inner' ? 'inset ' : ''}${u(e.x)} ${u(e.y)} ${u(e.blur)} ${u(e.spread)} ${rgba(t, e.color, e.op)}`).join(',') || undefined;
export const letterShadow = (t: Theme, l: Effect[]) => l.filter((e): e is EffectOf<'drop'> => e.t === 'drop').map((e) => `${u(e.x)} ${u(e.y)} ${u(e.blur)} ${rgba(t, e.color, e.op)}`).join(',') || undefined;
export const glassOf = (l: Effect[]) => l.find((e): e is EffectOf<'glass'> => e.t === 'glass');
export const backdrop = (l: Effect[]) => { const r = l.reduce((n, e) => Math.max(n, e.t === 'glass' || e.t === 'bgblur' ? e.r : 0), 0); return r ? `blur(${r}px)${glassOf(l) ? ' saturate(140%)' : ''}` : undefined; };
/** What glass looks like where nothing can be blurred: its tint, mixed into the ground it lies on. */
export const glassSolid = (t: Theme, g: EffectOf<'glass'>, under: Color) => mixHex(groundOf(t, under), paint(t, g.tint) || '#ffffff', g.op);

/** Noise, textures and shaders are pictures made from numbers. The address holds all of them, so the canvas and the email show the same pixels. */
export interface Layer { q: string; cover: boolean }
export function layersOf(t: Theme, l: Effect[]): Layer[] {
  const hex = (c: Color) => (paint(t, c) || '#000000').slice(1), pc = (v: number) => Math.round(v * 100), out: Layer[] = [];
  for (const e of l) {
    if (e.t === 'noise') out.push({ q: `k=${e.style}&o=${pc(e.op)}&z=${Math.round(e.size)}&c=${hex(e.color)}&m=${e.mono ? 1 : 0}&s=${Math.round(e.seed)}`, cover: false });
    if (e.t === 'glass' && e.frost) out.push({ q: `k=grain&o=${pc(e.frost * .5)}&z=1&c=ffffff&m=1&s=3`, cover: false });
    if (e.t === 'texture') out.push({ q: `k=${e.kind}&o=${pc(e.op)}&z=${Math.round(e.scale)}&c=${hex(e.color)}`, cover: false });
    if (e.t === 'shader') out.push({ q: `k=${e.kind}&o=${pc(e.op)}&z=${pc(e.scale)}&a=${Math.round(e.angle)}&s=${Math.round(e.seed)}&c=${e.colors.map(hex).join('-')}`, cover: true });
  } return out;
}
export const layerUrl = (q: string) => `/api/email/fx?${q}`;

/** The fill of a box from the bottom up: a solid color for every mail app, then a gradient, picture or shader, then grain and texture. */
export interface Surface { solid: string; list: { image: string; size: string; repeat: string }[] }
export function surface(t: Theme, o: { fill: string; grad?: string; img?: string; fx: Effect[]; url: (q: string) => string }): Surface {
  const l = layersOf(t, o.fx), at = (x: Layer) => ({ image: `url(${o.url(x.q)})`, size: x.cover ? 'cover' : 'auto', repeat: x.cover ? 'no-repeat' : 'repeat' });
  return { solid: o.fill, list: [...l.filter((x) => !x.cover).map(at), ...l.filter((x) => x.cover).map(at), ...(o.grad ? [{ image: o.grad, size: 'auto', repeat: 'no-repeat' }] : []), ...(o.img ? [{ image: `url(${JSON.stringify(o.img)})`, size: 'cover', repeat: 'no-repeat' }] : [])] };
}
export const surfaceCss = (s: Surface) => (s.list.length ? { backgroundColor: s.solid || 'transparent', backgroundImage: s.list.map((x) => x.image).join(','), backgroundSize: s.list.map((x) => x.size).join(','), backgroundRepeat: s.list.map((x) => x.repeat).join(','), backgroundPosition: s.list.map((x) => (x.size === 'cover' ? 'center' : '0 0')).join(',') } : { backgroundColor: s.solid || undefined });
/* Turning. The outer size is worked out with the same matrix that CSS uses, so nothing is cut and nothing overlaps. */
type M = number[]; const mul = (a: M, b: M): M => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((n, k) => n + a[(i >> 2) * 4 + k] * b[k * 4 + (i % 4)], 0)), rad = Math.PI / 180;
const rx = (d: number): M => { const c = Math.cos(d * rad), s = Math.sin(d * rad); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]; }, ry = (d: number): M => { const c = Math.cos(d * rad), s = Math.sin(d * rad); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]; }, rz = (d: number): M => { const c = Math.cos(d * rad), s = Math.sin(d * rad); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }, eye = (d: number): M => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -1 / d, 1], size = (k: number): M => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export interface Turn { css: string; m: M }
export function turnOf(b: { rot?: number }, l: Effect[]): Turn | null {
  const css: string[] = []; let m: M | null = null; const add = (c: string, n: M) => { css.push(c); m = m ? mul(m, n) : n; };
  for (const e of l) { if (e.t === 'tilt') { add(`perspective(${e.d}px)`, eye(e.d)); add(`rotateX(${e.rx}deg)`, rx(e.rx)); add(`rotateY(${e.ry}deg)`, ry(e.ry)); add(`rotateZ(${e.rz}deg)`, rz(e.rz)); add(`scale(${e.scale})`, size(e.scale)); } if (e.t === 'persp') { add(`perspective(${e.d}px)`, eye(e.d)); add(`rotateY(${e.h}deg)`, ry(e.h)); add(`rotateX(${e.v}deg)`, rx(e.v)); } }
  if (b.rot) add(`rotate(${b.rot}deg)`, rz(b.rot)); return m ? { css: css.join(' '), m } : null;
}
/** The box around a turned rectangle, measured from its middle. */
export function around(t: Turn, w: number, h: number) { const p = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => { const v = [0, 1, 3].map((r) => t.m[r * 4] * x + t.m[r * 4 + 1] * y + t.m[r * 4 + 3]), k = Math.max(.15, v[2]); return [v[0] / k, v[1] / k]; }), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) }; }
/** Room that blur and shadows need outside of the block when it becomes a picture. */
export const spill = (l: Effect[]) => Math.min(120, Math.ceil(l.reduce((n, e) => Math.max(n, e.t === 'blur' ? e.r * 2 : e.t === 'drop' ? Math.max(0, e.blur + e.spread + Math.max(Math.abs(e.x), Math.abs(e.y))) : 0), 0)));
export const blurCss = (l: Effect[]) => { const r = l.reduce((n, e) => n + (e.t === 'blur' ? e.r : 0), 0); return r ? `blur(${r}px)` : undefined; };

const hash = (s: string) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
/** Says which state of a block a picture shows. Any change that can be seen makes another key, and the old picture is not used any more. */
/** JSON with its keys in a fixed order. The database and the schema check both reorder them, and a value is still the same value. */
export const stable = (v: unknown): string => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)) ?? 'null';
export const pictureKey = (t: Theme, b: Block, room: number) => { const { id: _i, name: _n, lock: _l, flat: _f, use: _u, hide: _h, pad: _p, mar: _m, mpad: _mp, malign: _ma, bg: _b, ...rest } = b as Block & Record<string, unknown>; return hash(stable([Object.entries(rest).filter(([k, v]) => v !== undefined && !['href', 'alt', 'altFor', 'decorative', 'orig', 'focal', 'still', 'mpw'].includes(k)).sort(([x], [y]) => (x < y ? -1 : 1)), t.colors, t.heading, t.body, t.size, t.weight, t.radius, Math.round(room)])); };
export const pictureOf = (t: Theme, b: Block, room: number) => (b.flat && needsPicture(b) && b.flat.key === pictureKey(t, b, room) ? b.flat : null);
/** A picture is the same for every reader, so text that is filled in per reader has to stay text. */
export const personal = (b: Block) => /\{\{[\w.]+/.test('html' in b ? b.html : b.type === 'button' ? b.label : b.type === 'logo' ? b.text : '');

export interface FxPreset { name: string; note: string; on: Target[]; fx: Omit<Effect, 'id'>[] }
const F = (e: Omit<Effect, 'id'>) => e;
export const FX_PRESETS: FxPreset[] = [
  { name: 'Soft lift', note: 'Two calm shadows', on: ['image', 'button', 'box'], fx: [F({ t: 'drop', x: 0, y: 2, blur: 4, spread: 0, color: '#000000', op: .08 } as Effect), F({ t: 'drop', x: 0, y: 14, blur: 32, spread: -8, color: '#000000', op: .2 } as Effect)] },
  { name: 'Hard edge', note: 'A solid block behind it', on: ['image', 'button', 'box'], fx: [F({ t: 'drop', x: 6, y: 6, blur: 0, spread: 0, color: 'ink', op: 1 } as Effect)] },
  { name: 'Glow', note: 'Accent light all around', on: ['image', 'button', 'box', 'text'], fx: [F({ t: 'drop', x: 0, y: 0, blur: 28, spread: 0, color: 'accent', op: .55 } as Effect)] },
  { name: 'Pressed in', note: 'Light from above, inside', on: ['button', 'box'], fx: [F({ t: 'inner', x: 0, y: 2, blur: 6, spread: 0, color: '#000000', op: .28 } as Effect), F({ t: 'inner', x: 0, y: -1, blur: 0, spread: 0, color: '#ffffff', op: .35 } as Effect)] },
  { name: 'Film grain', note: 'Fine grain on the fill', on: ['image', 'button', 'box'], fx: [F({ t: 'noise', style: 'grain', op: .22, size: 1, color: '#000000', mono: true, seed: 21 } as Effect)] },
  { name: 'Paper', note: 'Uncoated paper', on: ['image', 'button', 'box'], fx: [F({ t: 'texture', kind: 'paper', op: .12, scale: 3, color: '#3a2c1c' } as Effect)] },
  { name: 'Frosted glass', note: 'Best over a picture', on: ['box', 'button'], fx: [F({ t: 'glass', tint: '#ffffff', op: .3, r: 20, edge: .55, frost: .15 } as Effect)] },
  { name: 'Color field', note: 'A shader from your colors', on: ['box', 'button'], fx: [F({ t: 'shader', kind: 'mesh', colors: ['accent', 'tint', 'paper'], scale: 1, angle: 30, seed: 41, op: 1 } as Effect)] },
  { name: 'Leaning card', note: 'Turned in space', on: ['image', 'button', 'text'], fx: [F({ t: 'tilt', rx: 10, ry: -20, rz: 3, scale: .92, d: 900 } as Effect), F({ t: 'drop', x: 14, y: 22, blur: 36, spread: -10, color: '#000000', op: .35 } as Effect)] },
];
export const stamp = (l: Omit<Effect, 'id'>[]): Effect[] => l.map((e) => ({ ...e, id: id() }) as Effect);
