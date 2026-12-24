import { block as blockSchema, blankDoc, column as columnSchema, emailDoc, section as sectionSchema, theme as themeSchema, uid, type Block, type Column, type EmailDoc, type Section, type Theme } from './schema';
import { sanitize } from './sanitize';
import { cleanMjml } from './custom-mjml';
/** Every change to an email goes through these functions, whether a person, a model or an MCP client asks for it. */
export class OpError extends Error {}
export type Spot = { section: Section; si: number; col?: Column; ci?: number; block?: Block; bi?: number };
export function find(d: EmailDoc, id: string): Spot | null {
  for (let si = 0; si < d.sections.length; si++) { const s = d.sections[si]; if (s.id === id) return { section: s, si }; for (let ci = 0; ci < s.cols.length; ci++) { const c = s.cols[ci]; if (c.id === id) return { section: s, si, col: c, ci }; const bi = c.blocks.findIndex((b) => b.id === id); if (bi >= 0) return { section: s, si, col: c, ci, block: c.blocks[bi], bi }; } }
  return null;
}
const need = (d: EmailDoc, id: string) => { const f = find(d, id); if (!f) throw new OpError(`Nothing in this email has the id "${id}".`); return f; };
const editCol = (d: EmailDoc, si: number, ci: number, f: (b: Block[]) => Block[]): EmailDoc => ({ ...d, sections: d.sections.map((s, i) => (i !== si ? s : { ...s, cols: s.cols.map((c, j) => (j !== ci ? c : { ...c, blocks: f(c.blocks) })) })) });
const splice = <T,>(l: T[], i: number, n: number, ...x: T[]) => { const r = [...l]; r.splice(i, n, ...x); return r; };
/** Fresh ids, so copies and templates never collide with what is already on the canvas. */
export const freshBlock = (b: Block): Block => ({ ...structuredClone(b), id: uid('b') });
export const freshSection = (s: Section): Section => ({ ...structuredClone(s), id: uid('s'), cols: s.cols.map((c) => ({ ...structuredClone(c), id: uid('c'), blocks: c.blocks.map(freshBlock) })) });
export const freshDoc = (d: EmailDoc): EmailDoc => ({ ...structuredClone(d), sections: d.sections.map(freshSection) });
export const wrap = (blocks: Block[], x: Partial<Section> = {}): Section => ({ id: uid('s'), pad: [0, 40, 0, 40], cols: [{ id: uid('c'), w: 100, blocks }], ...x });
export const cleanBlock = (b: Block): Block => (b.type === 'heading' || b.type === 'text' ? { ...b, html: sanitize(b.html) } : b.type === 'html' ? { ...b, html: sanitize(b.html, 'full') } : b.type === 'mjml' ? { ...b, code: cleanMjml(b.code) } : b.type === 'table' ? { ...b, rows: b.rows.map((r) => r.map((c) => sanitize(c))) } : b);
export const cleanDoc = (d: EmailDoc): EmailDoc => ({ ...d, sections: d.sections.map((s) => ({ ...s, cols: s.cols.map((c) => ({ ...c, blocks: c.blocks.map(cleanBlock) })) })) });
/** Checks and cleans a document from outside. Throws a readable error. */
export const parseDoc = (x: unknown): EmailDoc => { const r = emailDoc.safeParse(x); if (!r.success) throw new OpError(r.error.issues.slice(0, 4).map((i) => `${i.path.join('.') || 'document'}: ${i.message}`).join('. ')); return cleanDoc(r.data); };
const undef = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) as T;
export function patch(d: EmailDoc, id: string, p: Record<string, unknown>): EmailDoc {
  const f = need(d, id), { id: _i, type: _t, blocks: _b, cols: _c, ...rest } = p;
  if (f.block) { const b = blockSchema.safeParse(undef({ ...f.block, ...rest })); if (!b.success) throw new OpError(b.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('. ')); return editCol(d, f.si, f.ci!, (l) => splice(l, f.bi!, 1, cleanBlock(b.data))); }
  if (f.col) { const c = columnSchema.safeParse(undef({ ...f.col, ...rest })); if (!c.success) throw new OpError(c.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('. ')); return { ...d, sections: splice(d.sections, f.si, 1, { ...f.section, cols: splice(f.section.cols, f.ci!, 1, c.data) }) }; }
  const s = sectionSchema.safeParse(undef({ ...f.section, ...rest })); if (!s.success) throw new OpError(s.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('. '));
  return { ...d, sections: splice(d.sections, f.si, 1, s.data) };
}
/** Gives a section other columns, for sections that have more than one design. `patch` leaves the content alone, so a panel cannot drop it by mistake. */
export function rebuild(d: EmailDoc, id: string, p: Partial<Section>): EmailDoc { const f = need(d, id); if (f.block || f.col) throw new OpError('Only a section has designs.'); const s = sectionSchema.safeParse(undef({ ...f.section, ...p, id: f.section.id })); if (!s.success) throw new OpError(s.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('. ')); return { ...d, sections: splice(d.sections, f.si, 1, s.data) }; }
export const patchTheme = (d: EmailDoc, p: Partial<Theme>): EmailDoc => ({ ...d, theme: themeSchema.parse({ ...d.theme, ...p, colors: { ...d.theme.colors, ...p.colors } }) });
export type Place = { col: string; at: number } | { section: number };
export function insert(d: EmailDoc, items: Block[] | Section[], to: Place): EmailDoc {
  if (!items.length) return d; const sections = 'cols' in items[0];
  if ('section' in to) { const l = (sections ? items : [wrap(items as Block[], { pad: [16, 40, 16, 40] })]) as Section[]; return { ...d, sections: splice(d.sections, Math.max(0, Math.min(to.section, d.sections.length)), 0, ...l) }; }
  const f = need(d, to.col); if (sections) return insert(d, items, { section: f.si + 1 }); if (!f.col) throw new OpError('Blocks go inside a column.');
  return editCol(d, f.si, f.ci!, (l) => splice(l, Math.max(0, Math.min(to.at, l.length)), 0, ...(items as Block[])));
}
export function remove(d: EmailDoc, id: string): EmailDoc {
  const f = need(d, id); if (f.block) return editCol(d, f.si, f.ci!, (l) => splice(l, f.bi!, 1));
  if (f.col && f.section.cols.length > 1) { const rest = splice(f.section.cols, f.ci!, 1), t = rest.reduce((a, c) => a + c.w, 0); return { ...d, sections: splice(d.sections, f.si, 1, { ...f.section, cols: rest.map((c) => ({ ...c, w: Math.round((c.w / t) * 1000) / 10 })) }) }; }
  return { ...d, sections: splice(d.sections, f.si, 1) };
}
export function duplicate(d: EmailDoc, id: string): { doc: EmailDoc; id: string } {
  const f = need(d, id); if (f.block) { const b = freshBlock(f.block); return { doc: editCol(d, f.si, f.ci!, (l) => splice(l, f.bi! + 1, 0, b)), id: b.id }; }
  if (f.col && f.section.cols.length > 1) { if (f.section.cols.length > 3) throw new OpError('A section holds four columns at most.'); const c: Column = { ...structuredClone(f.col), id: uid('c'), blocks: f.col.blocks.map(freshBlock) }, l = splice(f.section.cols, f.ci! + 1, 0, c), t = l.reduce((a, x) => a + x.w, 0); return { doc: { ...d, sections: splice(d.sections, f.si, 1, { ...f.section, cols: l.map((x) => ({ ...x, w: Math.round((x.w / t) * 1000) / 10 })) }) }, id: c.id }; }
  const s = freshSection(f.section); return { doc: { ...d, sections: splice(d.sections, f.si + 1, 0, s) }, id: s.id };
}
/** Moves a block or a section. A target after the item is corrected for the gap it leaves behind. */
export function move(d: EmailDoc, id: string, to: Place): EmailDoc {
  const f = need(d, id);
  if (f.block) { if ('col' in to) { const t = need(d, to.col), same = t.col!.id === f.col!.id, at = same && to.at > f.bi! ? to.at - 1 : to.at; if (same && at === f.bi) return d; return insert(remove(d, id), [f.block], { col: to.col, at }); } return insert(remove(d, id), [f.block], to); }
  if (!('section' in to)) return d; const at = to.section > f.si ? to.section - 1 : to.section; if (at === f.si) return d; const rest = splice(d.sections, f.si, 1); return { ...d, sections: splice(rest, at, 0, f.section) };
}
/** One step up or down. This is the keyboard and single pointer alternative to dragging. */
export function nudge(d: EmailDoc, id: string, by: 1 | -1): EmailDoc {
  const f = need(d, id); if (f.col && !f.block && f.section.cols.length > 1) { const n = f.ci! + by; if (n < 0 || n >= f.section.cols.length) return d; const l = [...f.section.cols]; [l[f.ci!], l[n]] = [l[n], l[f.ci!]]; return { ...d, sections: splice(d.sections, f.si, 1, { ...f.section, cols: l }) }; }
  if (!f.block) return move(d, id, { section: by > 0 ? f.si + 2 : f.si - 1 >= 0 ? f.si - 1 : 0 });
  const n = f.bi! + by; if (n >= 0 && n < f.col!.blocks.length) return move(d, id, { col: f.col!.id, at: by > 0 ? f.bi! + 2 : f.bi! - 1 });
  const next = by > 0 ? (f.section.cols[f.ci! + 1] ?? d.sections[f.si + 1]?.cols[0]) : (f.section.cols[f.ci! - 1] ?? d.sections[f.si - 1]?.cols.at(-1)); return next ? move(d, id, { col: next.id, at: by > 0 ? 0 : next.blocks.length }) : d;
}
export function setColumns(d: EmailDoc, id: string, widths: number[]): EmailDoc {
  const f = need(d, id), old = f.section.cols, cols = widths.map((w, i): Column => (old[i] ? { ...old[i], w } : { id: uid('c'), w, blocks: [] })), extra = old.slice(widths.length).flatMap((c) => c.blocks);
  if (extra.length) cols[cols.length - 1] = { ...cols[cols.length - 1], blocks: [...cols[cols.length - 1].blocks, ...extra] };
  return { ...d, sections: splice(d.sections, f.si, 1, { ...f.section, cols }) };
}
/** Marks sections as copies of a saved block that follow its changes. */
export const linked = (l: Section[], id: string, rev: number): Section[] => l.map((s, at) => ({ ...freshSection(s), link: { id, rev, at } }));
/** Replaces every linked copy of a saved block. Ids stay where the parts still match, so comments keep their place. Without contents the copies stay and stop following. */
export function relink(d: EmailDoc, id: string, data: Section[] | null, rev: number): EmailDoc {
  if (!data) return { ...d, sections: d.sections.map((s) => { if (s.link?.id !== id) return s; const { link: _, ...rest } = s; return rest; }) };
  const out: Section[] = []; let last = -1;
  d.sections.forEach((s, i) => {
    if (s.link?.id !== id) { last = -1; out.push(s); return; } const first = last < 0 || s.link.at <= last; last = s.link.at; if (!first) return;
    const run: Section[] = []; for (let k = i, p = -1; k < d.sections.length && d.sections[k].link?.id === id && d.sections[k].link!.at > p; k++) { run.push(d.sections[k]); p = d.sections[k].link!.at; }
    out.push(...linked(data, id, rev).map((n, at) => { const o = run.find((x) => x.link!.at === at); return o ? { ...n, id: o.id, cols: n.cols.map((c, ci) => { const oc = o.cols[ci]; return oc ? { ...c, id: oc.id, blocks: c.blocks.map((b, bi) => (oc.blocks[bi]?.type === b.type ? { ...b, id: oc.blocks[bi].id } : b)) } : c; }) } : n; }));
  }); return { ...d, sections: out };
}
export const allBlocks = (d: EmailDoc) => d.sections.flatMap((s) => s.cols.flatMap((c) => c.blocks));
export const outline = (d: EmailDoc) => d.sections.map((s, i) => ({ index: i, id: s.id, name: s.name, columns: s.cols.map((c) => ({ id: c.id, width: c.w, blocks: c.blocks.map((b) => ({ id: b.id, type: b.type, text: 'html' in b ? b.html.slice(0, 200) : 'label' in b ? b.label : 'alt' in b ? b.alt : 'text' in b ? b.text : undefined })) })) }));
export { blankDoc };
