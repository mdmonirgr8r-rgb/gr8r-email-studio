import { words } from './sanitize';
import type { Block, Column, Section } from './schema';
export const TYPE_NAMES: Record<Block['type'], string> = { heading: 'Heading', text: 'Text', image: 'Image', button: 'Button', divider: 'Divider', spacer: 'Spacer', logo: 'Logo', menu: 'Navigation', social: 'Social links', table: 'Table', progress: 'Progress bar', countdown: 'Countdown', html: 'Custom HTML', mjml: 'Custom MJML' };
const PRICE = /[$\u20ac\u00a3\u00a5\u09f3]\s?\d|\d\s?(USD|EUR|GBP)|\{\{product_price/;
/** A picture with a price next to it is a product. */
const isProduct = (c: Column) => c.blocks.some((b) => b.type === 'image') && c.blocks.some((b) => (b.type === 'table' && b.rows.length === 1 && PRICE.test(b.rows[0].join(' '))) || ((b.type === 'text' || b.type === 'heading') && PRICE.test(words(b.html)) && words(b.html).length < 40));
/** What a layer is for, read from what it holds and where it stands. A name given by the person always wins. */
export function blockName(b: Block, c?: Column): string {
  if (b.name) return b.name; const i = c?.blocks.findIndex((x) => x.id === b.id) ?? -1, next = c?.blocks[i + 1], prev = c?.blocks[i - 1];
  if (c && isProduct(c)) { if (b.type === 'image') return 'Product image'; if (b.type === 'heading') return 'Product name'; if (b.type === 'button') return 'Product button'; if (b.type === 'table') return 'Name and price'; if (b.type === 'text' && PRICE.test(words(b.html)) && words(b.html).length < 40) return 'Price'; }
  if (b.type === 'text') { if (/\{\{\s*unsubscribe_url/.test(b.html)) return 'Unsubscribe'; if (/\{\{\s*preferences_url/.test(b.html)) return 'Email preferences'; const n = words(b.html).length; if (next?.type === 'heading' && n < 60) return 'Eyebrow'; if (/<(ul|ol)>/.test(b.html)) return 'List'; if (prev?.type === 'heading') return 'Description'; return 'Text'; }
  if (b.type === 'heading') return (b.level ?? 1) === 1 ? 'Headline' : (b.level ?? 1) === 2 ? 'Heading' : 'Title'; if (b.type === 'button') return b.kind === 'link' ? 'Link' : 'Button'; if (b.type === 'image') return b.w && b.w <= 64 ? 'Icon' : b.src.endsWith('.gif') || b.still ? 'GIF' : 'Image';
  if (b.type === 'table') return b.foot ? 'Totals table' : 'Table'; return TYPE_NAMES[b.type];
}
export const blockLabel = (b: Block): string => ('html' in b ? words(b.html) : b.type === 'button' ? b.label : b.type === 'image' ? b.alt : b.type === 'logo' ? b.text : b.type === 'menu' ? b.items.map((i) => i.label).join(', ') : b.type === 'table' ? words(b.rows[0].join(' ')) : '').slice(0, 60);
export const columnName = (s: Section, i: number) => s.cols[i].name ?? (isProduct(s.cols[i]) ? (s.cols.length > 1 ? `Product ${i + 1}` : 'Product') : s.cols.length === 1 ? 'Column' : s.cols.length === 2 ? ['Left column', 'Right column'][i] : `Column ${i + 1}`);
/** Names that say only what a section is made of. They give way to what it is for as soon as it has content. */
const PLAIN = /^(section|sections?\s*\d+|one column|two columns|three columns|four columns|\d columns?|\d equal columns|\d : \d|one third, two thirds|two thirds, one third|custom section|image|title|heading|content|copy|body|)$/i;
export function sectionName(s: Section): string {
  if (s.name && !PLAIN.test(s.name.trim())) return s.name; const l = s.cols.flatMap((c) => c.blocks), has = (t: Block['type']) => l.some((b) => b.type === t); if (!l.length) return s.name || 'Empty section';
  if (l.some((b) => 'html' in b && /\{\{\s*unsubscribe_url/.test(b.html))) return 'Footer'; if (has('logo') && l.length < 4) return 'Header'; const n = s.cols.filter(isProduct).length; if (n) return n > 1 ? 'Products' : 'Product'; const h = l.find((b) => b.type === 'heading') as { html: string; level?: number } | undefined; if (h && (h.level ?? 1) === 1) return 'Hero'; if (has('social')) return 'Social links'; if (has('countdown')) return 'Countdown'; if (h && words(h.html)) return words(h.html).slice(0, 32); if (has('table')) return 'Details'; if (l.every((b) => b.type === 'image')) return s.cols.length > 1 ? 'Gallery' : 'Image'; if (l.every((b) => b.type === 'button')) return 'Call to action'; return s.name || 'Text';
}
/** The name in the list of layers: the words themselves, or what the picture shows. Only what holds no words is called by its kind. */
export const layerName = (b: Block, c?: Column): string => b.name ?? (blockLabel(b).trim() || (b.type === 'spacer' ? `Spacer, ${b.h} px` : blockName(b, c)));
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** What a closed section or column holds, so nobody has to open it to know. */
export const holds = (s: Section, c?: Column): string => { if (c) { const w = `${Math.round(c.w)}%`, l = c.blocks.map((b) => blockLabel(b).trim()).filter(Boolean); return [w, l[0] ?? (c.blocks.length ? many(c.blocks.length, 'layer') : 'empty')].join(', '); } return s.cols.length > 1 ? many(s.cols.length, 'column') : many(s.cols.reduce((n, x) => n + x.blocks.length, 0), 'layer'); };
