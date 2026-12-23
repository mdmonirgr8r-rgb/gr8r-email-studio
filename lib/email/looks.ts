import type { BlockOf, EmailDoc, Palette, Section, Theme, Typo } from './schema';
/** Complete styles for a whole email. They change the theme, so every block that follows the theme changes with it. */
export interface Look { id: string; name: string; note: string; colors: Palette; heading: string; body: string; weight: number; radius: number; button: 'solid' | 'outline' }
const P = (canvas: string, paper: string, ink: string, muted: string, accent: string, onaccent: string, tint: string, line: string): Palette => ({ canvas, paper, ink, muted, accent, onaccent, tint, line });
export const LOOKS: Look[] = [
  { id: 'clean', name: 'Clean', note: 'White, plain and quick to read', colors: P('#f3f4f6', '#ffffff', '#17181c', '#5d626d', '#2459e0', '#ffffff', '#eef3ff', '#e1e4ea'), heading: 'inter', body: 'inter', weight: 600, radius: 8, button: 'solid' },
  { id: 'editorial', name: 'Editorial', note: 'Serif headlines on white paper', colors: P('#ffffff', '#ffffff', '#141414', '#5f5f5f', '#141414', '#ffffff', '#f3f3f1', '#d9d9d6'), heading: 'newsreader', body: 'georgia', weight: 500, radius: 0, button: 'outline' },
  { id: 'warm', name: 'Warm', note: 'Apricot, brick and round corners', colors: P('#ffd9b8', '#fff6ec', '#3a1c12', '#7c5543', '#b83a1b', '#ffffff', '#ffe7d0', '#f0cdaf'), heading: 'playfair', body: 'dmsans', weight: 600, radius: 14, button: 'solid' },
  { id: 'midnight', name: 'Midnight', note: 'Deep blue with pale text', colors: P('#0a1026', '#121a38', '#eef1ff', '#a9b2d6', '#8fa8ff', '#0a1026', '#1b2550', '#2c3868'), heading: 'manrope', body: 'manrope', weight: 700, radius: 10, button: 'solid' },
  { id: 'pop', name: 'Pop', note: 'Loud color and heavy type', colors: P('#ffd43a', '#ffffff', '#16121f', '#5b5468', '#c4156f', '#ffffff', '#fff2bd', '#16121f'), heading: 'archivo', body: 'dmsans', weight: 900, radius: 40, button: 'solid' },
  { id: 'soft', name: 'Soft', note: 'Lilac, low contrast grounds', colors: P('#e9e4f7', '#fbfaff', '#2b2540', '#655d80', '#6b4bd8', '#ffffff', '#f0ebff', '#dcd5ef'), heading: 'jost', body: 'jost', weight: 500, radius: 24, button: 'solid' },
  { id: 'minimal', name: 'Minimal', note: 'Black, white and nothing else', colors: P('#ffffff', '#ffffff', '#111111', '#666666', '#111111', '#ffffff', '#f6f6f6', '#e6e6e6'), heading: 'helvetica', body: 'helvetica', weight: 500, radius: 0, button: 'solid' },
  { id: 'luxury', name: 'Luxury', note: 'Bottle green and champagne', colors: P('#0c1f1a', '#12291f', '#f2ead8', '#b9b59f', '#d8bd84', '#12291f', '#1a3529', '#33503f'), heading: 'cormorant', body: 'jost', weight: 500, radius: 0, button: 'outline' },
  { id: 'saas', name: 'Modern SaaS', note: 'Crisp interface style in teal', colors: P('#e8f1f1', '#ffffff', '#0d2326', '#4f6568', '#0b7a75', '#ffffff', '#e6f5f3', '#d3e1e0'), heading: 'grotesk', body: 'inter', weight: 700, radius: 8, button: 'solid' },
  { id: 'commerce', name: 'Bold Commerce', note: 'Big black headlines, red buttons', colors: P('#111111', '#ffffff', '#111111', '#5a5a5a', '#d6201f', '#ffffff', '#f4f4f4', '#dddddd'), heading: 'anton', body: 'helvetica', weight: 400, radius: 4, button: 'solid' },
];
export const lookTheme = (t: Theme, l: Look): Theme => ({ ...t, colors: l.colors, dark: undefined, heading: l.heading, body: l.body, weight: l.weight, radius: l.radius });
/** Fixed colors inside blocks stay as they are. Only the button style is reset, so it can follow the look. */
export const applyLook = (d: EmailDoc, l: Look): EmailDoc => ({ ...d, theme: lookTheme(d.theme, l), sections: d.sections.map((s): Section => ({ ...s, cols: s.cols.map((c) => ({ ...c, blocks: c.blocks.map((b) => (b.type === 'button' && b.kind !== 'link' ? { ...b, kind: l.button, radius: undefined, corners: undefined } : b.type === 'social' && (b.look === 'dark' || b.look === 'light') ? { ...b, look: undefined } : b)) })) })) });
type Btn = Partial<BlockOf<'button'>>;
export const BUTTONS: { id: string; name: string; set: Btn }[] = [
  { id: 'sharp', name: 'Sharp', set: { kind: 'solid', radius: 0, corners: undefined } }, { id: 'soft', name: 'Soft', set: { kind: 'solid', radius: 8, corners: undefined } }, { id: 'rounded', name: 'Rounded', set: { kind: 'solid', radius: 40, corners: undefined } },
  { id: 'outline', name: 'Outline', set: { kind: 'outline', color: undefined, bw: 1.5 } }, { id: 'solid', name: 'Solid', set: { kind: 'solid', color: undefined, bw: undefined } }, { id: 'wide', name: 'Full width', set: { full: true, py: 16 } },
];
export interface TextStyle { name: string; set: Typo }
/** Type presets. Sizes are set, colors and fonts follow the theme. */
export const TYPE: TextStyle[] = [
  { name: 'Display', set: { font: 'heading', size: 56, msize: 38, lh: 1.02, ls: -1.6 } }, { name: 'Title', set: { font: 'heading', size: 38, msize: 30, lh: 1.1, ls: -.8 } }, { name: 'Heading', set: { font: 'heading', size: 26, msize: 23, lh: 1.2, ls: -.3 } }, { name: 'Subheading', set: { font: 'heading', size: 19, lh: 1.3, ls: 0 } },
  { name: 'Lead', set: { font: 'body', size: 19, weight: 400, lh: 1.55, ls: 0 } }, { name: 'Body', set: { font: 'body', size: 16, weight: 400, lh: 1.6, ls: 0 } }, { name: 'Small', set: { font: 'body', size: 13, weight: 400, lh: 1.5, ls: 0 } }, { name: 'Quote', set: { font: 'heading', size: 28, msize: 24, weight: 400, lh: 1.35, italic: true } },
];
