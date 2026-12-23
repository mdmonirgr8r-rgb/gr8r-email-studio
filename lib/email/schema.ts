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
const gradient = z.object({ to: color, dir: z.enum(['b', 'r', 'br', 'tr']) }).describe('Gradient from the fill to this color. Outlook shows the fill');
const shadow = z.enum(['sm', 'md', 'lg']);
const border = z.object({ w: px(16, 0), color, sides: z.string().regex(/^[trbl]{1,4}$/).optional(), style: z.enum(['solid', 'dashed', 'dotted']).optional() });
const layer = { name: z.string().max(80).optional().describe('Name in the layers panel'), lock: z.boolean().optional() };
/** Only web, mail, phone and in-page links, or a merge tag. Anything else is refused at the door. */
export const safeUrl = (v: string) => v === '' || /^(https?:\/\/|mailto:|tel:|#)/i.test(v.trim()) || /^\{\{[\w.]+(\|[^{}]*)?\}\}$/.test(v.trim());
const url = z.string().max(2000).refine(safeUrl, 'Use a web, mail or phone link');
export const safeSrc = (v: string) => v === '' || /^https?:\/\//i.test(v) || /^\/(email|api\/email\/(assets|countdown))\/?[\w./?=&%:+-]*$/.test(v) || /^\{\{[\w.]+\}\}$/.test(v);
const src = z.string().max(2000).refine(safeSrc, 'Use an image address that starts with https');
const text = z.string().max(20_000);
const base = { id, ...layer, mar: pad.optional().describe('Margin in px: top, right, bottom, left'), op: z.number().min(.05).max(1).optional().describe('Opacity'), blend: z.enum(['multiply', 'screen', 'overlay', 'darken', 'lighten']).optional().describe('Blend mode. Gmail and Outlook ignore it'), pad: pad.optional(), align: align.optional(), bg: color.optional(), hide: z.enum(['mobile', 'desktop', 'all']).optional() };
const type = { font: font.optional(), size: px(320, 8).optional(), msize: px(200, 8).optional().describe('Font size on phones'), weight: z.number().int().min(100).max(900).optional(), lh: z.number().min(.7).max(3).optional(), ls: z.number().min(-24).max(20).optional(), color: color.optional(), deco: z.enum(['none', 'underline', 'line-through']).optional(), caps: z.boolean().optional(), tcase: z.enum(['upper', 'lower', 'title']).optional().describe('Letter case'), italic: z.boolean().optional() };
export const NETS = ['x', 'instagram', 'linkedin', 'youtube', 'facebook', 'tiktok', 'threads', 'pinterest', 'github', 'dribbble', 'behance', 'website', 'email'] as const;
export const BLOCKS = {
  heading: z.object({ ...base, type: z.literal('heading'), html: text, level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(), ...type }),
  text: z.object({ ...base, type: z.literal('text'), html: text, ...type }),
  image: z.object({ ...base, type: z.literal('image'), src, alt: z.string().max(400), altFor: z.string().max(2000).optional().describe('Set when a person wrote the alt text: the picture it was written for'), w: px(800).optional().describe('Width in px, leave out for full width'), ratio: z.number().min(.1).max(10).optional().describe('Width divided by height of the file'), href: url.optional(), radius: px(400).optional(), corners: corners.optional(), border: border.optional(), shadow: shadow.optional(), still: src.optional().describe('Static image for clients that do not play GIFs'), decorative: z.boolean().optional(), orig: src.optional().describe('The picture before it was cropped'), focal: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).optional() }),
  button: z.object({ ...base, type: z.literal('button'), label: z.string().max(200), href: url, kind: z.enum(['solid', 'outline', 'link']).optional(), fill: color.optional(), color: color.optional(), font: font.optional(), size: px(40, 10).optional(), weight: type.weight, ls: type.ls, caps: z.boolean().optional(), radius: px(60).optional(), px: px(80).optional(), py: px(40).optional(), full: z.boolean().optional(), bw: px(8).optional().describe('Border width'), corners: corners.optional(), grad: gradient.optional(), shadow: shadow.optional() }),
  divider: z.object({ ...base, type: z.literal('divider'), color: color.optional(), thick: px(24, 1).optional(), style: z.enum(['solid', 'dashed', 'dotted']).optional(), w: px(100, 1).optional().describe('Width in percent') }),
  spacer: z.object({ ...base, type: z.literal('spacer'), h: px(240, 1) }),
  logo: z.object({ ...base, type: z.literal('logo'), text: z.string().max(80), src: src.optional(), w: px(400).optional(), href: url.optional(), ...type }),
  menu: z.object({ ...base, type: z.literal('menu'), items: z.array(z.object({ label: z.string().max(80), href: url })).min(1).max(8), gap: px(60).optional(), ...type }),
  social: z.object({ ...base, type: z.literal('social'), items: z.array(z.object({ net: z.enum(NETS), href: url })).min(1).max(10), look: z.enum(['dark', 'light', 'gray', 'text']).optional(), size: px(48, 12).optional(), gap: px(48).optional(), color: color.optional() }),
  table: z.object({ ...base, type: z.literal('table'), rows: z.array(z.array(z.string().max(1000)).min(1).max(5)).min(1).max(40), widths: z.array(z.number().min(5).max(100)).max(5).optional().describe('Percent per column'), aligns: z.array(align).max(5).optional(), rule: color.optional(), cell: px(40).optional().describe('Vertical cell padding'), head: z.boolean().optional(), foot: z.boolean().optional().describe('Last row is a total'), ...type }),
  progress: z.object({ ...base, type: z.literal('progress'), value: px(100), color: color.optional(), track: color.optional(), h: px(80, 1).optional(), radius: px(40).optional() }),
  countdown: z.object({ ...base, type: z.literal('countdown'), to: z.iso.datetime({ offset: true }), alt: z.string().max(200), fg: hex.optional(), back: hex.optional(), w: px(700, 200).optional() }),
  html: z.object({ ...base, type: z.literal('html'), html: text }),
  mjml: z.object({ ...base, type: z.literal('mjml'), code: text }),
} as const;
export type BlockType = keyof typeof BLOCKS;
export const block = z.discriminatedUnion('type', [BLOCKS.heading, BLOCKS.text, BLOCKS.image, BLOCKS.button, BLOCKS.divider, BLOCKS.spacer, BLOCKS.logo, BLOCKS.menu, BLOCKS.social, BLOCKS.table, BLOCKS.progress, BLOCKS.countdown, BLOCKS.html, BLOCKS.mjml]);
export const column = z.object({ id, ...layer, corners: corners.optional(), grad: gradient.optional(), shadow: shadow.optional(), w: z.number().min(5).max(100).describe('Width in percent'), bg: color.optional(), pad: pad.optional(), radius: px(80).optional(), border: border.optional(), valign: z.enum(['top', 'middle', 'bottom']).optional(), blocks: z.array(block).max(40) });
export const section = z.object({ id, ...layer, corners: corners.optional(), grad: gradient.optional(), shadow: shadow.optional(), mar: z.tuple([px(200), px(200)]).optional().describe('Space above and below'), bg: color.optional(), img: src.optional().describe('Background image'), pad: pad.optional(), full: z.boolean().optional().describe('Background runs the full width of the window'), border: border.optional(), radius: z.tuple([px(80), px(80)]).optional().describe('Corner radius: top, bottom'), gap: px(80).optional(), stack: z.enum(['stack', 'keep', 'reverse']).optional().describe('What columns do on phones'), hide: z.enum(['mobile', 'desktop', 'all']).optional(), when: z.object({ tag: z.string().regex(/^[a-z][a-z0-9_]{0,40}$/), is: z.string().max(80).optional() }).optional().describe('Show only when the merge tag has a value, or equals this value'), cols: z.array(column).min(1).max(4), link: z.object({ id: z.uuid(), rev: z.number().int().min(1), at: z.number().int().min(0).max(19) }).optional().describe('Copy of a saved block that follows its changes. `at` is the place in that block') });
const palette = z.object(Object.fromEntries(TOKENS.map((t) => [t, hex])) as Record<Token, typeof hex>);
export const theme = z.object({ colors: palette, dark: palette.optional(), heading: fontId, body: fontId, size: px(24, 12), width: px(760, 320), radius: px(60), edge: px(40).optional().describe('Side margin of the whole email on phones, for designs that sit on a colored page'), weight: z.number().int().min(100).max(900).optional() });
export const emailDoc = z.object({ v: z.literal(1), kind: z.enum(['marketing', 'transactional']), subject: z.string().max(300), preheader: z.string().max(300), sender: z.object({ name: z.string().max(120), email: z.string().max(200), replyTo: z.string().max(200) }), theme, sections: z.array(section).max(80) })
  .superRefine((d, c) => { const seen = new Set<string>(); for (const s of d.sections) for (const i of [s.id, ...s.cols.flatMap((k) => [k.id, ...k.blocks.map((b) => b.id)])]) { if (seen.has(i)) c.addIssue({ code: 'custom', message: `The id ${i} is used twice` }); seen.add(i); } });
export type Color = z.infer<typeof color>; export type Pad = z.infer<typeof pad>; export type Theme = z.infer<typeof theme>; export type Palette = Record<Token, string>;
export type Block = z.infer<typeof block>; export type Column = z.infer<typeof column>; export type Section = z.infer<typeof section>; export type EmailDoc = z.infer<typeof emailDoc>;
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>;
export type Typo = Pick<BlockOf<'text'>, 'font' | 'size' | 'msize' | 'weight' | 'lh' | 'ls' | 'color' | 'deco' | 'caps' | 'tcase' | 'italic'>;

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
