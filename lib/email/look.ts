import { fontCss } from './fonts';
import { contrast, darkOf, isToken, luma, mixHex, paint, type Token, type Block, type BlockOf, type Column, type Color, type Pad, type Gradient, type Section, type Theme, type Typo } from './schema';
/** Defaults and measurements shared by the canvas and the exporters, so what you edit is what gets sent. */
export const HEAD = { 1: 38, 2: 26, 3: 19 } as const;
export const DEFAULT_PAD: Record<Block['type'], Pad> = { heading: [0, 0, 12, 0], text: [0, 0, 16, 0], image: [0, 0, 0, 0], button: [8, 0, 8, 0], divider: [16, 0, 16, 0], spacer: [0, 0, 0, 0], logo: [0, 0, 0, 0], menu: [0, 0, 0, 0], social: [0, 0, 0, 0], table: [0, 0, 16, 0], progress: [4, 0, 12, 0], countdown: [0, 0, 0, 0], html: [0, 0, 0, 0], mjml: [0, 0, 0, 0] };
export const SHADOWS = { sm: '0 1px 3px rgba(0,0,0,.14)', md: '0 6px 18px -4px rgba(0,0,0,.18)', lg: '0 18px 44px -10px rgba(0,0,0,.28)' } as const;
const DIRS = { b: '180deg', r: '90deg', br: '135deg', tr: '45deg' } as const;
/** A gradient as CSS. The solid fill stays underneath, for mail apps that skip it. */
export const rgba = (t: Theme, c: Color | undefined, op = 1) => { const h = paint(t, c) || '#000000', n = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(','); return op >= 1 ? h : `rgba(${n},${Math.round(op * 100) / 100})`; };
/** Every gradient as a list of stops, also the short ones of older emails. */
export const stopsOf = (from: Color | undefined, g: Gradient) => (g.stops ? [...g.stops].sort((a, b) => a.at - b.at) : [{ c: from || ('paper' as Color), at: 0 }, { c: g.to, at: 100 }]) as { c: Color; at: number; op?: number }[];
export const angleOf = (g: Gradient) => g.angle ?? parseInt(DIRS[g.dir], 10);
export const gradCss = (t: Theme, from: Color | undefined, g?: Gradient) => { if (!g || !(g.to || g.stops)) return undefined; if (!g.stops && !g.kind && g.angle === undefined) return `linear-gradient(${DIRS[g.dir]},${paint(t, from) || 'transparent'},${paint(t, g.to)})`; const l = stopsOf(from, g).map((s) => `${rgba(t, s.c, s.op)} ${Math.round(s.at * 10) / 10}%`).join(','); return g.kind === 'radial' ? `radial-gradient(circle at 50% 50%,${l})` : `linear-gradient(${angleOf(g)}deg,${l})`; };
export const round = (r?: number, c?: readonly number[]) => (c?.some(Boolean) ? c.map((v) => `${v}px`).join(' ') : r ? `${r}px` : undefined);
export const padOf = (b: Block): Pad => b.pad ?? DEFAULT_PAD[b.type];
export const secPad = (s: Section): Pad => s.pad ?? [24, 40, 24, 40];
export interface Type { family: string; size: number; msize?: number; weight: number; lh: number; ls: number; color: Color; deco: string; caps: boolean; tt?: 'uppercase' | 'lowercase' | 'capitalize'; italic: boolean; para?: number; align: 'left' | 'center' | 'right' }
const CASES: Record<string, Type['tt']> = { upper: 'uppercase', lower: 'lowercase', title: 'capitalize' };
const face = (t: Theme, f: string | undefined, d: 'heading' | 'body') => fontCss(f === 'heading' || (!f && d === 'heading') ? t.heading : !f || f === 'body' ? t.body : f);
export const fontIdOf = (t: Theme, f: string | undefined, d: 'heading' | 'body') => (f === 'heading' || (!f && d === 'heading') ? t.heading : !f || f === 'body' ? t.body : f);
export function typeOf(t: Theme, b: Block): Type {
  const x = b as Typo, h = b.type === 'heading' || b.type === 'logo', small = b.type === 'menu' || b.type === 'table' || b.type === 'social';
  const size = x.size ?? (b.type === 'heading' ? HEAD[(b as BlockOf<'heading'>).level ?? 1] : b.type === 'logo' ? 20 : small ? 14 : t.size);
  return { family: face(t, x.font, h ? 'heading' : 'body'), size, msize: x.msize ?? (size > 34 ? Math.max(30, Math.round(size * .72)) : undefined), weight: x.weight ?? (h ? (t.weight ?? 600) : 400), lh: x.lh ?? (h ? 1.14 : small ? 1.5 : 1.6), ls: x.ls ?? (h && size > 28 ? Math.round(size * -.02 * 10) / 10 : 0), color: x.color ?? 'ink', deco: x.deco ?? 'none', caps: x.tcase ? x.tcase === 'upper' : !!x.caps, tt: CASES[x.tcase ?? (x.caps ? 'upper' : 'none')], italic: !!x.italic, para: x.para, align: b.align ?? 'left' };
}
export function buttonOf(t: Theme, b: BlockOf<'button'>) {
  const kind = b.kind ?? 'solid', fill: Color = b.fill ?? 'accent';
  return { kind, fill, color: (b.color ?? (kind === 'solid' ? 'onaccent' : fill)) as Color, family: face(t, b.font, 'body'), size: b.size ?? 15, weight: b.weight ?? 600, ls: b.ls ?? 0, caps: !!b.caps, radius: b.radius ?? t.radius, px: b.px ?? 26, py: b.py ?? 14, full: !!b.full, align: b.align ?? 'left' };
}
/** Horizontal space between columns, split so every edge column keeps the section edge. */
export const gutter = (s: Section, i: number): [number, number] => { const g = s.cols.length > 1 ? (s.gap ?? 24) : 0, n = s.cols.length, cut = (k: number) => Math.round((g * k) / n); /* Every column gives up the same share of the gaps, so columns of one width stay equal, the middle one too. */ return [cut(i), i < n - 1 ? g - cut(i + 1) : 0]; };
export const inner = (t: Theme, s: Section) => t.width - secPad(s)[1] - secPad(s)[3] - (s.border && /[lr]/.test(s.border.sides ?? 'trbl') ? s.border.w * 2 : 0);
export const colWidth = (t: Theme, s: Section, i: number) => { const [l, r] = gutter(s, i), c = s.cols[i], p = c.pad ?? [0, 0, 0, 0]; return Math.floor((inner(t, s) * c.w) / 100 - l - r - p[1] - p[3] - (c.border ? c.border.w * 2 : 0)); };
/** Margins become padding while a block has no background of its own, because mail apps treat margins differently. */
const withMargin = (b: Block): Pad => { const p = padOf(b), m = b.mar; return m && !b.bg ? [p[0] + m[0], p[1] + m[1], p[2] + m[2], p[3] + m[3]] : p; };
/** Padding of a block once its margin and the padding of its column card are folded in. */
export function outerPad(c: Column, i: number): Pad { const p = withMargin(c.blocks[i]), k = c.pad; if (!k) return p; return [p[0] + (i ? 0 : k[0]), p[1] + k[1], p[2] + (i < c.blocks.length - 1 ? 0 : k[2]), p[3] + k[3]]; }
/** A largest width is padding on the open side, which every mail app understands. On phones the padding goes back to normal. */
export function narrow(b: Block, p: Pad, room: number): Pad { const free = b.mw ? Math.round(room - (p[1] + p[3]) - b.mw) : 0; if (free <= 0) return p; const a = b.align ?? (b.type === 'image' || b.type === 'countdown' || b.type === 'divider' ? 'center' : 'left'), l = a === 'left' ? 0 : a === 'right' ? free : Math.floor(free / 2); return [p[0], p[1] + free - l, p[2], p[3] + l]; }
/** The solid color a block stands on. */
export const groundOf = (t: Theme, under: Color | undefined) => paint(t, under) || paint(t, 'canvas') || '#ffffff';
/** Icons and clocks without colors of their own follow the ground, so they can be read on dark designs too. */
export const socialLook = (t: Theme, b: { look?: 'dark' | 'light' | 'gray' | 'text' }, under: Color | undefined) => b.look ?? (luma(groundOf(t, under)) < .3 ? 'light' : 'dark');
export const clockColors = (t: Theme, b: { fg?: string; back?: string }, under: Color | undefined) => { const back = b.back ?? groundOf(t, under); return { back, fg: b.fg ?? [paint(t, 'ink'), '#ffffff', '#191919'].find((c) => contrast(c, back) >= 4.5) ?? '#191919' }; };
export const secBg = (s: Section): Color => s.bg ?? 'paper';
/** A strong color is part of the brand. White, gray, cream and pale tints are not. */
export const keepsColor = (h: string) => { if (!/^#[\da-f]{6}$/i.test(h)) return false; const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) >= 90; };
/** Whether a section looks the same in dark mode. Colored ones do unless a person says otherwise. */
export const keepsDark = (t: Theme, s: Section) => s.keep ?? keepsColor(paint(t, secBg(s) || 'canvas'));
/** Bands in a fixed color, the text color or the accent keep their design in dark mode. Only light grounds turn dark. */
const stays = (c: Color) => !!c && (!isToken(c) || c === 'ink' || c === 'accent' || c === 'onaccent' || c === 'muted');
/** Colors for things that stand on `under`. In dark mode they follow the ground, and are lifted until they can be read. The canvas and the exporter both use this. */
export function shades(t: Theme, dark: boolean, under: Color) {
  const light = (c: Color) => paint(t, c), p = darkOf(t); if (!dark || p === t.colors || stays(under)) return { ground: (c: Color) => (dark && c && !stays(c) ? p[c as Token] : light(c)), text: light, mark: light, button: (fill: Color, ink: Color) => ({ fill: light(fill), ink: light(ink) }) };
  const mark = (c: Color) => (isToken(c) ? p[c] : c), bg = p[(under || 'canvas') as Token], read = (v: string, on: string, need: number) => { for (let i = 0; i < 10 && contrast(v, on) < need; i++) v = mixHex(v, luma(on) < .2 ? '#ffffff' : '#111111', .2); return v; };
  return { ground: (c: Color) => (c && !stays(c) ? p[c as Token] : light(c)), mark, text: (c: Color) => (c ? read(mark(c), bg, Math.min(4.5, contrast(light(c), light(under || 'canvas')))) : ''), /* A filled button is a decision of the brand and is never recolored. */ button: (fill: Color, ink: Color) => ({ fill: light(fill), ink: light(ink) }) };
}
export const css = (t: Theme, c: Color | undefined, dark = false) => paint(t, c, dark) || 'transparent';
export const sidesOf = (s?: string) => ['t', 'r', 'b', 'l'].map((x) => (s ?? 'trbl').includes(x));
