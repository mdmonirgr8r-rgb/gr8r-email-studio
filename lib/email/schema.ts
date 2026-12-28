import { z } from 'zod';
import { CUSTOM_FONT, FONT_IDS } from './fonts';
/**
 * The email document. The editor, the AI tools, the MCP server and every exporter read and write this one shape.
 * An email is a stack of sections. A section holds one to four columns. A column holds blocks.
 */
export const TOKENS = ['canvas', 'paper', 'ink', 'muted', 'accent', 'onaccent', 'tint', 'line'] as const;
export type Token = (typeof TOKENS)[number];
export const TOKEN_NAMES: Record<Token, string> = { canvas: 'Page', paper: 'Email background', ink: 'Text', muted: 'Quiet text', accent: 'Accent', onaccent: 'On accent', tint: 'Tint', line: 'Lines' };
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a six digit hex color');
/** A color is a theme token, so a brand kit can restyle the whole email, or a fixed hex. Empty means none. */
export const color = z.union([z.enum(TOKENS), hex, z.literal('')]);
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,40}$/);
const px = (max: number, min = 0) => z.number().min(min).max(max);
export const pad = z.tuple([px(200), px(120), px(200), px(120)]).describe('Padding in px: top, right, bottom, left');
const align = z.enum(['left', 'center', 'right']);
export const fontId = z.union([z.enum(FONT_IDS as [string, ...string[]]), z.string().regex(CUSTOM_FONT, 'Unknown font')]);
const font = z.union([z.enum(['heading', 'body']), fontId]);
const corners = z.tuple([px(300), px(300), px(300), px(300)]).describe('Radius per corner: top left, top right, bottom right, bottom left');
/** `to` and `dir` are the short form. `stops` is the full one and wins when it is there. */
const gradient = z.object({ to: color, dir: z.enum(['b', 'r', 'br', 'tr']), kind: z.enum(['linear', 'radial']).optional(), angle: z.number().min(0).max(360).optional().describe('Degrees, 180 runs down'), stops: z.array(z.object({ c: color, at: z.number().min(0).max(100), op: z.number().min(0).max(1).optional() })).min(2).max(8).optional() }).describe('Gradient over the fill. Outlook shows the fill');
export type Gradient = z.infer<typeof gradient>;
const num = (min: number, max: number) => z.number().min(min).max(max), one = { id: z.string().regex(/^[\w-]{1,24}$/), off: z.boolean().optional().describe('Hidden, and kept') }, cast = { x: num(-200, 200), y: num(-200, 200), blur: num(0, 200), spread: num(-100, 100), color, op: num(0, 1) };
export const TEXTURES = ['paper', 'linen', 'weave', 'dots', 'lines', 'grid'] as const, SHADERS = ['mesh', 'waves', 'marble', 'aurora'] as const;
/** Effects, drawn from top to bottom. What each one becomes in an email is decided in effects.ts. */
export const EFFECTS = {
  drop: z.object({ ...one, t: z.literal('drop'), ...cast }), inner: z.object({ ...one, t: z.literal('inner'), ...cast }),
  blur: z.object({ ...one, t: z.literal('blur'), r: num(0, 60) }), bgblur: z.object({ ...one, t: z.literal('bgblur'), r: num(0, 60) }),
  noise: z.object({ ...one, t: z.literal('noise'), style: z.enum(['noise', 'grain']), op: num(0, 1), size: num(1, 6), color, mono: z.boolean(), seed: num(0, 999) }),
  texture: z.object({ ...one, t: z.literal('texture'), kind: z.enum(TEXTURES), op: num(0, 1), scale: num(1, 8), color }),
  glass: z.object({ ...one, t: z.literal('glass'), tint: color, op: num(0, 1), r: num(0, 60), edge: num(0, 1), frost: num(0, 1).describe('Grain on the glass') }),
  shader: z.object({ ...one, t: z.literal('shader'), kind: z.enum(SHADERS), colors: z.array(color).min(2).max(4), scale: num(.5, 4), angle: num(0, 360), seed: num(0, 999), op: num(0, 1) }),
  tilt: z.object({ ...one, t: z.literal('tilt'), rx: num(-75, 75), ry: num(-75, 75), rz: num(-180, 180), scale: num(.3, 1.5), d: num(200, 3000).describe('Distance of the eye') }),
  persp: z.object({ ...one, t: z.literal('persp'), h: num(-60, 60), v: num(-60, 60), d: num(150, 1500) }),
} as const;
export const effect = z.discriminatedUnion('t', [EFFECTS.drop, EFFECTS.inner, EFFECTS.blur, EFFECTS.bgblur, EFFECTS.noise, EFFECTS.texture, EFFECTS.glass, EFFECTS.shader, EFFECTS.tilt, EFFECTS.persp]);
export type Effect = z.infer<typeof effect>; export type EffectType = Effect['t']; export type EffectOf<T extends EffectType> = Extract<Effect, { t: T }>;
const fx = z.array(effect).max(12).optional().describe('Effects');
const shadow = z.enum(['sm', 'md', 'lg']);
const border = z.object({ w: px(16, 0), color, sides: z.string().regex(/^[trbl]{1,4}$/).optional(), style: z.enum(['solid', 'dashed', 'dotted']).optional(), pos: z.enum(['in', 'mid', 'out']).optional().describe('Where the stroke lies on the edge. An email draws it inside') });
const layer = { use: z.record(z.string().max(12), z.string().max(24)).optional().describe('Shared styles of this email that this item follows, by property'), name: z.string().max(80).optional().describe('Name in the layers panel'), lock: z.boolean().optional() };
/** Only web, mail, phone and in-page links, or a merge tag. Anything else is refused at the door. */
export const safeUrl = (v: string) => v === '' || /^(https?:\/\/|mailto:|tel:|#)/i.test(v.trim()) || /^\{\{[\w.]+(\|[^{}]*)?\}\}$/.test(v.trim());
const url = z.string().max(2000).refine(safeUrl, 'Use a web, mail or phone link');
export const safeSrc = (v: string) => v === '' || /^https?:\/\//i.test(v) || /^\/(email|api\/email\/(assets|countdown|qr))\/?[\w./?=&%:+-]*$/.test(v) || /^\{\{[\w.]+\}\}$/.test(v);
const src = z.string().max(2000).refine(safeSrc, 'Use an image address that starts with https');
const text = z.string().max(20_000);
const base = { id, ...layer, todo: z.object({ note: z.string().max(80), was: z.string().max(24).optional() }).optional().describe('A place that whoever uses this template has to fill with their own'), mar: pad.optional().describe('Margin in px: top, right, bottom, left'), op: z.number().min(.05).max(1).optional().describe('Opacity'), blend: z.enum(['multiply', 'screen', 'overlay', 'darken', 'lighten']).optional().describe('Blend mode. Gmail and Outlook ignore it'), pad: pad.optional(), align: align.optional(), bg: color.optional(), bgrad: gradient.optional().describe('Gradient over bg'), fx, rot: z.number().min(-180).max(180).optional().describe('Rotation in degrees. An email gets a picture of it'), mw: px(760, 40).optional().describe('Largest width in px'), mpad: pad.optional().describe('Padding on phones'), malign: align.optional().describe('Alignment on phones'), flat: z.object({ src, w: px(1600, 1), h: px(4000, 1), key: z.string().max(40) }).optional().describe('Picture of this block for mail apps, made by the editor'), hide: z.enum(['mobile', 'desktop', 'all']).optional() };
const type = { font: font.optional(), size: px(320, 8).optional(), msize: px(200, 8).optional().describe('Font size on phones'), weight: z.number().int().min(100).max(900).optional(), lh: z.number().min(.7).max(3).optional(), ls: z.number().min(-24).max(20).optional(), color: color.optional(), deco: z.enum(['none', 'underline', 'line-through']).optional(), caps: z.boolean().optional(), tcase: z.enum(['upper', 'lower', 'title']).optional().describe('Letter case'), italic: z.boolean().optional(), para: px(80).optional().describe('Space between paragraphs'), tgrad: gradient.optional().describe('Gradient in the letters'), tstroke: z.object({ w: z.number().min(.25).max(12), color, pos: z.enum(['mid', 'out']).optional() }).optional().describe('Outline of the letters') };
export const NETS = ['x', 'instagram', 'linkedin', 'youtube', 'facebook', 'tiktok', 'threads', 'pinterest', 'github', 'dribbble', 'behance', 'website', 'email'] as const;
export const BLOCKS = {
  heading: z.object({ ...base, type: z.literal('heading'), html: text, level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(), ...type }),
  text: z.object({ ...base, type: z.literal('text'), html: text, ...type }),
  image: z.object({ ...base, type: z.literal('image'), src, alt: z.string().max(400), altFor: z.string().max(2000).optional().describe('Set when a person wrote the alt text: the picture it was written for'), w: px(800).optional().describe('Width in px, leave out for full width'), ratio: z.number().min(.1).max(10).optional().describe('Width divided by height of the file'), href: url.optional(), radius: px(400).optional(), corners: corners.optional(), border: border.optional(), shadow: shadow.optional(), motion: z.object({ kind: z.enum(['slides', 'spin', 'marquee', 'words']), pics: z.array(src).max(24).optional(), text: z.string().max(160).optional(), font: z.string().max(40).optional(), size: px(120, 16).optional(), weight: z.number().int().min(100).max(900).optional(), color: hex.optional(), back: hex.optional(), ratio: z.number().min(.3).max(4).optional(), pace: z.enum(['slow', 'normal', 'fast']).optional(), key: z.string().max(40).optional().describe('Set by the app when the GIF is drawn') }).optional().describe('Recipe of an animation. The app draws the GIF'), still: src.optional().describe('Static image for clients that do not play GIFs'), decorative: z.boolean().optional(), orig: src.optional().describe('The picture before it was cropped'), focal: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).optional(), mpw: z.number().min(10).max(100).optional().describe('Width on phones in percent'), dsrc: src.optional().describe('Another picture for dark mode. Apple Mail shows it') }),
  button: z.object({ ...base, type: z.literal('button'), label: z.string().max(200), href: url, kind: z.enum(['solid', 'outline', 'link']).optional(), fill: color.optional(), color: color.optional(), font: font.optional(), size: px(40, 10).optional(), weight: type.weight, ls: type.ls, caps: z.boolean().optional(), radius: px(60).optional(), px: px(80).optional(), py: px(40).optional(), full: z.boolean().optional(), w: px(700, 40).optional().describe('Fixed width'), h: px(200, 20).optional().describe('Fixed height'), bw: px(8).optional().describe('Border width'), corners: corners.optional(), grad: gradient.optional(), shadow: shadow.optional() }),
  divider: z.object({ ...base, type: z.literal('divider'), color: color.optional(), thick: px(24, 1).optional(), style: z.enum(['solid', 'dashed', 'dotted']).optional(), w: px(100, 1).optional().describe('Width in percent') }),
  spacer: z.object({ ...base, type: z.literal('spacer'), h: px(240, 1) }),
  logo: z.object({ ...base, type: z.literal('logo'), text: z.string().max(80), src: src.optional(), w: px(400).optional(), href: url.optional(), ...type }),
  menu: z.object({ ...base, type: z.literal('menu'), items: z.array(z.object({ label: z.string().max(80), href: url })).min(1).max(8), gap: px(60).optional(), ...type }),
  social: z.object({ ...base, type: z.literal('social'), items: z.array(z.object({ net: z.enum(NETS), href: url })).min(1).max(10), look: z.enum(['dark', 'light', 'gray', 'text']).optional(), size: px(48, 12).optional(), gap: px(48).optional(), color: color.optional() }),
  table: z.object({ ...base, type: z.literal('table'), rows: z.array(z.array(z.string().max(1000)).min(1).max(5)).min(1).max(40), widths: z.array(z.number().min(5).max(100)).max(5).optional().describe('Percent per column'), aligns: z.array(align).max(5).optional(), rule: color.optional(), cell: px(40).optional().describe('Vertical cell padding'), head: z.boolean().optional(), foot: z.boolean().optional().describe('Last row is a total'), ...type }),
  progress: z.object({ ...base, type: z.literal('progress'), value: px(100), color: color.optional(), track: color.optional(), h: px(80, 1).optional(), radius: px(40).optional() }),
  countdown: z.object({ ...base, type: z.literal('countdown'), to: z.iso.datetime({ offset: true }), alt: z.string().max(200), fg: hex.optional(), back: hex.optional(), w: px(700, 200).optional(), look: z.enum(['boxes', 'flip', 'line']).optional().describe('Design. Leave out for the plain one'), box: hex.optional().describe('Color behind the digits, for boxes and flip'), end: z.enum(['text', 'hide']).optional().describe('What stands there when the time is up. Leave out for zeros'), say: z.string().max(60).optional().describe('The words for end: text'), tz: z.string().max(60).regex(/^[A-Za-z][\w+-]*(\/[\w+-]+){0,2}$/).optional().describe('Time zone, such as Europe/London'), tag: z.string().regex(/^[a-z][a-z0-9_.]{0,39}$/).optional().describe('List field with a deadline for each reader. `to` counts for readers without one'), night: z.object({ fg: hex, back: hex, box: hex.optional() }).optional().describe('Colors in dark mode') }),
  html: z.object({ ...base, type: z.literal('html'), html: text }),
  mjml: z.object({ ...base, type: z.literal('mjml'), code: text }),
} as const;
export type BlockType = keyof typeof BLOCKS;
export const block = z.discriminatedUnion('type', [BLOCKS.heading, BLOCKS.text, BLOCKS.image, BLOCKS.button, BLOCKS.divider, BLOCKS.spacer, BLOCKS.logo, BLOCKS.menu, BLOCKS.social, BLOCKS.table, BLOCKS.progress, BLOCKS.countdown, BLOCKS.html, BLOCKS.mjml]);
export const column = z.object({ id, ...layer, fx, corners: corners.optional(), grad: gradient.optional(), shadow: shadow.optional(), w: z.number().min(5).max(100).describe('Width in percent'), bg: color.optional(), pad: pad.optional(), radius: px(80).optional(), border: border.optional(), valign: z.enum(['top', 'middle', 'bottom']).optional(), blocks: z.array(block).max(40) });
export const section = z.object({ id, ...layer, group: z.object({ id: z.string().regex(/^[\w-]{1,24}$/), name: z.string().max(60) }).optional().describe('Sections next to each other with the same group id are one group in the layers panel'), mgap: px(80).optional().describe('Space between stacked columns on phones. Leave out to use gap'), part: z.enum(['code', 'coupon', 'reviews']).optional().describe('What this section is, for parts with more than one design'), fx, mpad: pad.optional().describe('Padding on phones'), corners: corners.optional(), grad: gradient.optional(), shadow: shadow.optional(), mar: z.tuple([px(200), px(200)]).optional().describe('Space above and below'), bg: color.optional(), img: src.optional().describe('Background image'), pad: pad.optional(), full: z.boolean().optional().describe('Background runs the full width of the window'), border: border.optional(), radius: z.tuple([px(80), px(80)]).optional().describe('Corner radius: top, bottom'), gap: px(80).optional(), stack: z.enum(['stack', 'keep', 'reverse']).optional().describe('What columns do on phones'), keep: z.boolean().optional().describe('Keep these colors in dark mode. Without a value, sections with a strong color keep them'), hide: z.enum(['mobile', 'desktop', 'all']).optional(), when: z.object({ tag: z.string().regex(/^[a-z][a-z0-9_]{0,40}$/), is: z.string().max(80).optional() }).optional().describe('Show only when the merge tag has a value, or equals this value'), cols: z.array(column).min(1).max(4), link: z.object({ id: z.uuid(), rev: z.number().int().min(1), at: z.number().int().min(0).max(19) }).optional().describe('Copy of a saved block that follows its changes. `at` is the place in that block') });
const palette = z.object(Object.fromEntries(TOKENS.map((t) => [t, hex])) as Record<Token, typeof hex>);
export const theme = z.object({ colors: palette, dark: palette.optional(), heading: fontId, body: fontId, size: px(24, 12), width: px(760, 320), radius: px(60), edge: px(40).optional().describe('Side margin of the whole email on phones, for designs that sit on a colored page'), weight: z.number().int().min(100).max(900).optional() });
const typo = z.object(type);
/** A shared style of one email. Items that follow it hold the values themselves, so every renderer reads plain values. See styles.ts. */
export const style = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('color'), id: z.string().regex(/^[\w-]{1,24}$/), name: z.string().trim().min(1).max(40), set: z.object({ hex }) }), z.object({ kind: z.literal('text'), id: z.string().regex(/^[\w-]{1,24}$/), name: z.string().trim().min(1).max(40), set: typo }),
  z.object({ kind: z.literal('space'), id: z.string().regex(/^[\w-]{1,24}$/), name: z.string().trim().min(1).max(40), set: z.object({ pad }) }), z.object({ kind: z.literal('radius'), id: z.string().regex(/^[\w-]{1,24}$/), name: z.string().trim().min(1).max(40), set: z.object({ radius: px(80), corners: corners.optional() }) }),
  z.object({ kind: z.literal('fx'), id: z.string().regex(/^[\w-]{1,24}$/), name: z.string().trim().min(1).max(40), set: z.object({ fx: z.array(effect).max(12) }) }),
]);
export type Style = z.infer<typeof style>; export type StyleKind = Style['kind'];
export const emailDoc = z.object({ styles: z.array(style).max(80).optional(), v: z.literal(1), kind: z.enum(['marketing', 'transactional']), subject: z.string().max(300), preheader: z.string().max(300), sender: z.object({ name: z.string().max(120), email: z.string().max(200), replyTo: z.string().max(200) }), theme, sections: z.array(section).max(80) })
  .superRefine((d, c) => { const seen = new Set<string>(); for (const s of d.sections) for (const i of [s.id, ...s.cols.flatMap((k) => [k.id, ...k.blocks.map((b) => b.id)])]) { if (seen.has(i)) c.addIssue({ code: 'custom', message: `The id ${i} is used twice` }); seen.add(i); } });
export type Color = z.infer<typeof color>; export type Pad = z.infer<typeof pad>; export type Theme = z.infer<typeof theme>; export type Palette = Record<Token, string>;
export type Block = z.infer<typeof block>; export type Column = z.infer<typeof column>; export type Section = z.infer<typeof section>; export type EmailDoc = z.infer<typeof emailDoc>;
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>;
export type Typo = Pick<BlockOf<'text'>, 'font' | 'size' | 'msize' | 'weight' | 'lh' | 'ls' | 'color' | 'deco' | 'caps' | 'tcase' | 'italic' | 'para' | 'tgrad' | 'tstroke'>;

/** What leaves the editor. Hidden layers stay in the design and never reach a reader. */
export const visible = (d: EmailDoc): EmailDoc => (d.sections.some((s) => s.hide === 'all' || s.cols.some((c) => c.blocks.some((b) => b.hide === 'all'))) ? { ...d, sections: d.sections.filter((s) => s.hide !== 'all').map((s) => ({ ...s, cols: s.cols.map((c) => ({ ...c, blocks: c.blocks.filter((b) => b.hide !== 'all') })) })) } : d);
export const uid = (p = 'b') => `${p}${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join('')}`;
export const PAPER: Palette = { canvas: '#ffffff', paper: '#ffffff', ink: '#191919', muted: '#6b6b6b', accent: '#fe370b', onaccent: '#ffffff', tint: '#f7f7f7', line: '#e4e4e4' };
export const blankTheme = (): Theme => ({ colors: { ...PAPER }, heading: 'helvetica', body: 'helvetica', size: 16, width: 600, radius: 6 });
export const blankDoc = (): EmailDoc => ({ v: 1, kind: 'marketing', subject: '', preheader: '', sender: { name: '', email: '', replyTo: '' }, theme: blankTheme(), sections: [] });
export const isToken = (c?: string): c is Token => !!c && (TOKENS as readonly string[]).includes(c);
export const paint = (t: Theme, c: Color | undefined, dark = false): string => (!c ? '' : isToken(c) ? (dark ? darkOf(t) : t.colors)[c] : c);

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), toHex = (v: number[]) => '#' + v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
export const mixHex = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
export const luma = (h: string) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [luma(a), luma(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
/** Dark palette. Emails that are already dark stay as designed. Light ones keep their hue and swap light for dark. */
export function darkOf(t: Theme): Palette {
  if (t.dark) return t.dark; const c = t.colors; if (luma(c.paper) < .25) return c;
  const paper = mixHex('#17181a', c.paper, .03), ink = mixHex('#f1f1f1', c.paper, .1); let accent = c.accent; const q = rgb(accent); if (Math.max(...q) - Math.min(...q) < 26 && luma(accent) < .1) accent = ink; for (let i = 0; i < 8 && contrast(accent, paper) < 4.5; i++) accent = mixHex(accent, '#ffffff', .16);
  return { canvas: mixHex('#0e0f10', c.canvas, .03), paper, ink, muted: mixHex(ink, paper, .36), accent, onaccent: contrast('#ffffff', accent) >= contrast('#111111', accent) ? '#ffffff' : '#111111', tint: mixHex(paper, c.tint, .08), line: mixHex(paper, '#ffffff', .16) };
}
