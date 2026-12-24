import { secBg, typeOf, buttonOf } from './look';
import { allBlocks, patch, remove } from './ops';
import { contrast, luma, mixHex, paint, type Color, type EmailDoc } from './schema';
import { words } from './sanitize';
/** Repairs that need no decision from a person. Everything else stays a line with a place to go to. */
export type Fix = 'contrast' | 'size' | 'https' | 'empty';
export const FIXES: Record<Fix, string> = { contrast: 'Uses the nearest shade that can be read', size: 'Sets the text to 12 px', https: 'Changes http to https', empty: 'Removes the empty text' };
/** The nearest shade of a color that can be read on its ground. */
export function legible(c: string, on: string, need: number) { const to = luma(on) > .18 ? '#000000' : '#ffffff'; for (let i = 0; i <= 20; i++) { const v = i ? mixHex(c, to, i / 20) : c; if (contrast(v, on) >= need) return v; } return to; }
const place = (d: EmailDoc, id: string) => { for (const s of d.sections) for (const c of s.cols) { const b = c.blocks.find((x) => x.id === id); if (b) return { s, c, b }; } return null; };
export function applyFix(d: EmailDoc, fix: Fix, ids: string[]): EmailDoc {
  return [...new Set(ids)].reduce((doc, id) => { const f = place(doc, id); if (!f) return doc; const { s, c, b } = f, t = doc.theme, ground = paint(t, b.bg || c.bg || secBg(s) || 'canvas') || '#ffffff';
    if (fix === 'empty') return 'html' in b && !words(b.html) ? remove(doc, id) : doc;
    if (fix === 'https') return JSON.stringify(b).includes('"http://') || JSON.stringify(b).includes('\\"http://') ? patch(doc, id, Object.fromEntries(Object.entries(JSON.parse(JSON.stringify(b).replace(/http:\/\//g, 'https://'))).filter(([k]) => k !== 'id' && k !== 'type'))) : doc;
    if (fix === 'size') return typeOf(t, b).size < 12 ? patch(doc, id, { size: 12 }) : doc;
    if (b.type === 'button') { const u = buttonOf(t, b), solid = u.kind === 'solid', on = solid ? paint(t, u.fill) : ground, ink = paint(t, u.color), need = u.size >= 24 || (u.size >= 18.5 && u.weight >= 700) ? 3 : 4.5; if (contrast(ink, on) >= need) return doc; return solid ? patch(doc, id, { fill: legible(on, ink, need) as Color, color: ink as Color }) : patch(doc, id, { color: legible(ink, on, need) as Color, ...(u.kind === 'outline' ? { fill: legible(paint(t, u.fill), on, 3) as Color } : {}) }); }
    const y = typeOf(t, b), ink = paint(t, y.color), need = y.size >= 24 || (y.size >= 18.5 && y.weight >= 700) ? 3 : 4.5; return contrast(ink, ground) >= need ? doc : patch(doc, id, { color: legible(ink, ground, need) as Color }); }, d);
}
export const canFix = (d: EmailDoc, id?: string) => !!id && allBlocks(d).some((b) => b.id === id);
