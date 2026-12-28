import { fontOf } from './fonts';
import { colWidth, fontIdOf, padOf } from './look';
import { active, effectsOf, FX, needsPicture, personal, pictureOf, targetOf, type Target } from './effects';
import { words } from './sanitize';
import { blockName, columnName, sectionName } from './names';
import { visible, type Block, type EmailDoc } from './schema';
/** What every visual part of an email turns into when it leaves the editor. Nothing is dropped without a line here. */
export type Fate = 'everywhere' | 'most' | 'picture' | 'waiting' | 'plain';
export const FATES: Record<Fate, [string, string]> = { everywhere: ['Works everywhere', 'text-ok-deep'], most: ['Not in every app', 'text-warn'], picture: ['Sent as a picture', 'text-ok-deep'], waiting: ['Picture not made yet', 'text-bad'], plain: ['Sent without it', 'text-bad'] };
export interface Line { id: string; name: string; what: string; fate: Fate; note: string }
const PLAIN = 'This text is filled in for each reader, so it cannot become a picture. The email shows it without this effect.';
type Any = { grad?: unknown; bgrad?: unknown; border?: { pos?: string; w: number }; op?: number; blend?: string; tgrad?: unknown; tstroke?: unknown };
function lines(id: string, name: string, x: Any, target: Target | null, state: 'made' | 'waiting' | 'plain'): Line[] {
  const out: Line[] = [], add = (what: string, fate: Fate, note: string) => out.push({ id, name, what, fate, note }), baked = state === 'made';
  if ((x as Block).rot && target) add('Rotation', baked ? 'picture' : state, baked ? 'Mail apps cannot turn things, so they get a picture.' : state === 'plain' ? PLAIN : 'Open Preview or Export once, and it is drawn.');
  for (const e of active(x, target)) { const way = FX[e.t].on[target!]; if (way === 'picture') add(FX[e.t].name, baked ? 'picture' : state, baked ? 'Looks the same in every app.' : state === 'plain' ? PLAIN : 'Open Preview or Export once, and it is drawn.'); else if (baked) add(FX[e.t].name, 'picture', 'Part of the picture.'); else add(FX[e.t].name, 'most', FX[e.t].note); }
  if (baked) return out;
  if ((x as { motion?: unknown }).motion) add('Animation', 'most', 'Outlook on Windows shows the first picture, which says everything.');
  if ((x as { dsrc?: string }).dsrc) add('Dark mode picture', 'most', 'Apple Mail shows it. Others keep the normal picture.');
  if (x.grad || x.bgrad) add('Gradient', 'most', 'Outlook on Windows shows the solid fill.'); if (x.tgrad) add('Gradient in the letters', 'most', 'Apple Mail shows it. Others show the text color.'); if (x.tstroke) add('Outline of the letters', 'most', 'Apple Mail shows it. Others show plain letters.');
  if (x.border?.w && x.border.pos && x.border.pos !== 'in') add('Stroke position', 'most', 'An email draws the stroke inside the edge.');
  if ((x.op ?? 1) < 1) add('Opacity', 'most', 'Outlook on Windows shows it at full strength.'); if (x.blend) add('Blend mode', 'most', 'Gmail and Outlook show normal colors.'); return out;
}
export const stateOf = (d: EmailDoc, b: Block, room: number) => (!needsPicture(b) ? 'plain' : personal(b) ? 'plain' : pictureOf(d.theme, b, room) ? 'made' : 'waiting');
export const freeRoom = (d: EmailDoc, si: number, ci: number, b: Block) => colWidth(d.theme, d.sections[si], ci) - padOf(b)[1] - padOf(b)[3];
/** Blocks whose picture is missing or shows an older state. */
export const waiting = (d: EmailDoc): { b: Block; room: number }[] => visible(d).sections.flatMap((s) => { const si = d.sections.findIndex((x) => x.id === s.id); return s.cols.flatMap((c, ci) => c.blocks.map((b) => ({ b, room: freeRoom(d, si, ci, b) })).filter(({ b, room }) => needsPicture(b) && stateOf(d, b, room) === 'waiting')); });
/** Web fonts, once for each font. Gmail and Outlook do not load them. */
function fontLines(d: EmailDoc, only?: string): Line[] {
  const seen = new Map<string, Line>(); for (const s of d.sections) for (const c of s.cols) for (const b of c.blocks) { if (only && b.id !== only) continue; const kind = b.type === 'heading' || (b.type === 'logo' && !b.src) ? 'heading' : ['text', 'button', 'menu', 'table'].includes(b.type) ? 'body' : null; if (!kind) continue; const f = fontOf(fontIdOf(d.theme, (b as { font?: string }).font, kind)); if (f.google && !seen.has(f.id)) seen.set(f.id, { id: b.id, name: blockName(b, c), what: `Web font ${f.name}`, fate: 'most', note: `Gmail and Outlook show ${f.stack.split(',')[1].replace(/['"]/g, '').trim()} instead.` }); }
  return [...seen.values()];
}
/** The one list of what mail apps change. The checklist, the inspector and the export all read it. */
export function report(d0: EmailDoc, only?: string): Line[] {
  const d = visible(d0); return [...fontLines(d, only), ...d.sections.flatMap((s, si) => [...(only && only !== s.id ? [] : lines(s.id, sectionName(s), s as Any, 'box', 'plain')), ...s.cols.flatMap((c, ci) => [...(only && only !== c.id ? [] : lines(c.id, columnName(s, ci), c as Any, 'box', 'plain')), ...c.blocks.filter((b) => !only || b.id === only).flatMap((b) => lines(b.id, blockName(b, c), b as Any, targetOf(b), stateOf(d, b, freeRoom(d, si, ci, b)) as 'made'))])])];
}
/** The same email with finished pictures in place of the blocks that need one, for exports that draw blocks on their own. */
export const baked = (d: EmailDoc): EmailDoc => ({ ...d, sections: d.sections.map((s, si) => ({ ...s, cols: s.cols.map((c, ci) => ({ ...c, blocks: c.blocks.map((b): Block => { const p = pictureOf(d.theme, b, freeRoom(d, si, ci, b)); return p ? { id: b.id, type: 'image', name: b.name, src: p.src, alt: b.type === 'image' ? b.alt : b.type === 'button' ? b.label : b.type === 'logo' ? b.text : 'html' in b ? words(b.html) : '', w: p.w, ratio: p.w / p.h, align: b.align, pad: padOf(b), ...('href' in b && b.href ? { href: b.href } : {}) } as Block : b; }) })) })) });
