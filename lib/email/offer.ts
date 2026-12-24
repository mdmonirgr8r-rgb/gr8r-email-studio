import { PRESET_MAP } from './presets';
import { words } from './sanitize';
import type { Block, Section } from './schema';
/** A discount as a code to type, or as a coupon to show. Both are ordinary sections. This finds the four things they say, and writes them into the other design. */
export type OfferDesign = 'code' | 'coupon';
interface Offer { amount: string; title: string; code: string; note: string }
const html = (b?: Block) => (b && 'html' in b ? b.html : ''), esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Emails from before the two became one carry no mark, so their shape decides. */
export function offerOf(s: Section): OfferDesign | null {
  const l = s.cols.map((c) => c.blocks); if (s.part && s.part !== 'code' && s.part !== 'coupon') return null;
  if (l.length === 1 && l[0].length === 3 && l[0].every((b) => b.type === 'text') && (s.part === 'code' || s.name === 'Discount code')) return 'code';
  return l.length === 2 && l[0].length === 2 && l[1].length === 2 && l[0][0].type === 'heading' && l[1][0].type === 'heading' && l[1][1].type === 'text' && (s.part === 'coupon' || s.name === 'Coupon') ? 'coupon' : null;
}
export function readOffer(s: Section): Offer | null {
  const d = offerOf(s); if (!d) return null; const [a, b] = s.cols.map((c) => c.blocks);
  if (d === 'coupon') { const note = html(b[1]), m = /<b>([^<]{2,40})<\/b>/.exec(note); return { amount: `${words(html(a[0]))} ${words(html(a[1]))}`.trim(), title: words(html(b[0])), code: m ? words(m[1]) : '', note }; }
  const t = html(a[2]), m = /^((?:up to )?(?:[$€£¥]\s?\d[\d.,]*|\d[\d.,]*\s?(?:%|[$€£¥]|[A-Z]{3}))(?: off)?)\b[ .,:]*/i.exec(t); return { amount: m ? m[1] : '', title: words(html(a[0])), code: words(html(a[1])), note: m ? t.slice(m[0].length) : t };
}
/** The same offer in the other design. Name, background and spacing of the section stay. */
export function redesignOffer(s: Section, to: OfferDesign): Partial<Section> {
  const o = readOffer(s); if (!o || offerOf(s) === to) return {}; const [n] = PRESET_MAP.get(to)!.make() as Section[], set = (c: number, b: number, h: string) => { (n.cols[c].blocks[b] as { html: string }).html = h; };
  if (to === 'coupon') { const m = /^(.*?)\s*(off)?$/i.exec(o.amount)!; set(0, 0, esc(m[1] || 'Offer')); set(0, 1, m[1] ? m[2] ?? 'off' : 'for you'); set(1, 0, esc(o.title)); const note = o.note.replace(/^(your|all|every|any)\b/i, (w) => `On ${w.toLowerCase()}`).replace(/^./, (c) => c.toUpperCase()); set(1, 1, o.code && !note.includes(o.code) ? `${note}${note ? ' ' : ''}Code: <b>${esc(o.code)}</b>` : note); }
  else { const plain = o.note.replace(/\s*Code: <b>[^<]*<\/b>\.?$/, '').replace(/^On (your|all|every|any)\b/, '$1'); set(0, 0, esc(o.title)); set(0, 1, esc(o.code || 'YOURCODE')); set(0, 2, o.amount && !/^offer for you$/i.test(o.amount) ? `${esc(o.amount)}${plain ? `${/ off$/i.test(o.amount) && /^(on|your|for|all|every|any)\b/i.test(plain) ? ' ' : '. '}${plain}` : ''}` : plain); }
  return { part: to, cols: n.cols, gap: n.gap, stack: n.stack, ...(s.name === 'Discount code' || s.name === 'Coupon' ? { name: n.name } : {}) };
}
