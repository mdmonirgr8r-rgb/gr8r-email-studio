import { stable } from './effects';
import { patch } from './ops';
import { BLOCKS, uid, type Block, type Column, type EmailDoc, type Section, type Style, type StyleKind, type Typo } from './schema';
/**
 * Shared styles of one email: colors, text, spacing, corners and effects.
 * An item that follows a style holds the values itself and remembers the style in `use`. Every renderer, export and older version keeps reading plain values.
 * When a style changes, each follower takes over what it did not change on its own. That difference is a local override.
 */
export type Item = Block | Column | Section;
export const TEXT_KEYS = ['font', 'size', 'msize', 'weight', 'lh', 'ls', 'color', 'deco', 'caps', 'tcase', 'italic', 'para', 'tgrad', 'tstroke'] as const satisfies readonly (keyof Typo)[];
/** Properties that can follow a color style. */
export const COLOR_KEYS = ['color', 'bg', 'fill', 'rule', 'track'] as const;
export const KIND_NAMES: Record<StyleKind, [string, string]> = { color: ['Colors', 'Color'], text: ['Text', 'Text style'], space: ['Spacing', 'Spacing'], radius: ['Corners', 'Corners'], fx: ['Effects', 'Effect style'] };
const same = (a: unknown, b: unknown) => stable(a ?? null) === stable(b ?? null), rec = (x: Item) => x as unknown as Record<string, unknown>;
const isSection = (x: Item): x is Section => 'cols' in x;
/** What a style means on this kind of item, by property. */
export function valuesOf(st: Style, x: Item, prop?: string): Record<string, unknown> {
  if (st.kind === 'color') return prop ? { [prop]: st.set.hex } : {}; if (st.kind === 'space') return { pad: st.set.pad }; if (st.kind === 'fx') return { fx: st.set.fx, shadow: undefined };
  if (st.kind === 'radius') return isSection(x) ? { corners: st.set.corners, radius: st.set.corners ? undefined : [st.set.radius, st.set.radius] } : { radius: st.set.radius, corners: st.set.corners };
  return Object.fromEntries(TEXT_KEYS.filter((k) => !('type' in x) || k in BLOCKS[x.type].shape).map((k) => [k, st.set[k]]));
}
/** The slot in `use`: the property for a color, the kind for everything else. */
export const slotOf = (st: Style, prop?: string) => (st.kind === 'color' ? prop! : st.kind);
export const styleOf = (d: EmailDoc, x: Item, slot: string) => { const id = x.use?.[slot]; return id ? d.styles?.find((s) => s.id === id) : undefined; };
/** Properties that this item changed on its own since it took the style. */
export const overrides = (st: Style, x: Item, slot: string) => Object.entries(valuesOf(st, x, slot)).filter(([k, v]) => !same(rec(x)[k], v)).map(([k]) => k);
const items = (d: EmailDoc, f: (x: Item) => Item): EmailDoc => ({ ...d, sections: d.sections.map((s) => { const n = f(s) as Section; return { ...n, cols: n.cols.map((c) => { const m = f(c) as Column; return { ...m, blocks: m.blocks.map((b) => f(b) as Block) }; }) }; }) });
const drop = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
export function applyStyle(d: EmailDoc, ids: string[], st: Style, prop?: string): EmailDoc { return ids.reduce((x, id) => { const it = itemOf(x, id); return it ? patch(x, id, { ...valuesOf(st, it, prop), use: { ...it.use, [slotOf(st, prop)]: st.id } }) : x; }, d); }
export const itemOf = (d: EmailDoc, id: string): Item | null => { for (const s of d.sections) { if (s.id === id) return s; for (const c of s.cols) { if (c.id === id) return c; const b = c.blocks.find((y) => y.id === id); if (b) return b; } } return null; };
export const detach = (d: EmailDoc, id: string, slot: string): EmailDoc => { const it = itemOf(d, id); if (!it?.use?.[slot]) return d; const { [slot]: _, ...use } = it.use; return patch(d, id, { use: Object.keys(use).length ? use : undefined }); };
/** Changes a style and everything that follows it, in one step. Values that were changed by hand stay. */
export function updateStyle(d: EmailDoc, next: Style): EmailDoc {
  const old = d.styles?.find((s) => s.id === next.id); if (!old || old.kind !== next.kind) return d; const doc = { ...d, styles: d.styles!.map((s) => (s.id === next.id ? next : s)) }; if (same(old.set, next.set)) return doc;
  return items(doc, (x) => { const slots = Object.entries(x.use ?? {}).filter(([, id]) => id === next.id).map(([k]) => k); if (!slots.length) return x; let n = rec(x); for (const slot of slots) { const was = valuesOf(old, x, slot), now = valuesOf(next, x, slot); n = { ...n, ...Object.fromEntries(Object.entries(now).filter(([k]) => same(n[k], was[k]))) }; } return drop(n) as unknown as Item; });
}
export const addStyle = (d: EmailDoc, st: Style): EmailDoc => ({ ...d, styles: [...(d.styles ?? []), st].slice(-80) });
/** The followers keep how they look and stop following. */
export const removeStyle = (d: EmailDoc, id: string): EmailDoc => { const doc = items(d, (x) => { if (!x.use || !Object.values(x.use).includes(id)) return x; const use = Object.fromEntries(Object.entries(x.use).filter(([, v]) => v !== id)); return drop({ ...x, use: Object.keys(use).length ? use : undefined }); }), styles = d.styles?.filter((s) => s.id !== id); return drop({ ...doc, styles: styles?.length ? styles : undefined }); };
export const uses = (d: EmailDoc, id: string) => { let n = 0; items(d, (x) => { n += Object.values(x.use ?? {}).filter((v) => v === id).length; return x; }); return n; };
export const newId = () => uid('y');
export const freeName = (d: EmailDoc, kind: StyleKind, want: string) => { const l = new Set((d.styles ?? []).filter((s) => s.kind === kind).map((s) => s.name)); if (!l.has(want)) return want; for (let i = 2; ; i++) if (!l.has(`${want} ${i}`)) return `${want} ${i}`; };
/** Changing a color by hand means that it no longer follows its style. Text, spacing, corners and effects keep following, with an override. */
export const unlinkColors = (x: Item, p: Record<string, unknown>): Record<string, unknown> => { if (!x.use || 'use' in p) return p; const gone = COLOR_KEYS.filter((k) => k in p && x.use![k] && !same(p[k], rec(x)[k])); if (!gone.length) return p; const use = Object.fromEntries(Object.entries(x.use).filter(([k]) => !(gone as readonly string[]).includes(k))); return { ...p, use: Object.keys(use).length ? use : undefined }; };

/* Copy and paste of a look, and one change on several items. */
const LOOK = [...TEXT_KEYS, 'align', 'malign', 'pad', 'mpad', 'mar', 'mw', 'bg', 'bgrad', 'grad', 'border', 'radius', 'corners', 'shadow', 'fx', 'op', 'blend', 'rot', 'kind', 'fill', 'px', 'py', 'full', 'bw', 'thick', 'style', 'use'] as const;
const kindOf = (x: Item) => (isSection(x) ? 'section' : 'blocks' in x ? 'column' : x.type);
/** Whether an item has this property at all. */
export const takes = (x: Item, k: string) => { if (k === 'use') return true; const t = kindOf(x); return t === 'section' ? ['pad', 'mpad', 'bg', 'grad', 'border', 'corners', 'shadow', 'fx', 'hide', 'keep', 'lock'].includes(k) : t === 'column' ? ['pad', 'bg', 'grad', 'border', 'radius', 'corners', 'shadow', 'fx', 'lock'].includes(k) : k in BLOCKS[t as Block['type']].shape; };
export interface Copied { from: string; set: Record<string, unknown> }
export const copyLook = (x: Item): Copied => ({ from: kindOf(x), set: Object.fromEntries(LOOK.filter((k) => takes(x, k) && !(isSection(x) && k === 'radius')).map((k) => [k, rec(x)[k] ?? null])) });
/** Puts a copied look on items. Only what both kinds share moves over, and empty values clear what was there. */
export const pasteLook = (d: EmailDoc, ids: string[], c: Copied): EmailDoc => ids.reduce((x, id) => { const it = itemOf(x, id); if (!it) return x; const alike = kindOf(it) === c.from, set = Object.fromEntries(Object.entries(c.set).filter(([k, v]) => takes(it, k) && (alike || (v !== null && !['kind', 'style', 'pad', 'mpad'].includes(k))))); try { return patch(x, id, set); } catch { return x; } }, d);
/** One change on all of them. Items that do not have the property are left alone. */
export const patchAll = (d: EmailDoc, ids: string[], p: Record<string, unknown>): EmailDoc => ids.reduce((x, id) => { const it = itemOf(x, id); if (!it) return x; const own = Object.fromEntries(Object.entries(p).filter(([k]) => takes(it, k))); return Object.keys(own).length ? patch(x, id, unlinkColors(it, own)) : x; }, d);
