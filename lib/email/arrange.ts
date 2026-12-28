import { find, move, OpError, patch } from './ops';
import { blockName, columnName, sectionName } from './names';
import { DEFAULT_PAD, padOf } from './look';
import { uid, type Block, type EmailDoc, type Section } from './schema';
/** Moving, grouping and spacing of what is selected. Every function gives back the same document when there is nothing to do. */
export type Dir = 'up' | 'down' | 'left' | 'right';
const splice = <T,>(l: T[], i: number, n: number, ...x: T[]) => { const r = [...l]; r.splice(i, n, ...x); return r; };
/** The sections that this selection is made of, or null when it holds anything else. */
export const sectionsOf = (d: EmailDoc, ids: string[]): number[] | null => { const l = ids.map((i) => d.sections.findIndex((s) => s.id === i)); return l.length && l.every((i) => i >= 0) ? [...new Set(l)].sort((a, b) => a - b) : null; };
/** A run of things in a list goes one place on, or all the way. Things that lie apart come together first. */
function run<T extends { id: string }>(l: T[], at: number[], by: 1 | -1, end: boolean): T[] {
  const mine = at.map((i) => l[i]), rest = l.filter((_, i) => !at.includes(i)), apart = at.at(-1)! - at[0] + 1 !== at.length, first = by < 0 ? at[0] : at.at(-1)! + 1 - at.length, to = end ? (by < 0 ? 0 : rest.length) : apart ? first : Math.max(0, Math.min(rest.length, first + by));
  const out = splice(rest, to, 0, ...mine); return out.every((x, i) => x === l[i]) ? l : out;
}
/**
 * One press of an arrow key. Sections and blocks go up and down, columns go left and right, and a block can also go to the column beside it.
 * At the end of its column a block goes on into the next section. With `end` the item goes to the first or last place.
 */
export function shift(d: EmailDoc, ids: string[], dir: Dir, end = false): EmailDoc {
  const by = dir === 'down' || dir === 'right' ? 1 : -1, across = dir === 'left' || dir === 'right', secs = sectionsOf(d, ids);
  if (secs) { if (across) return d; const l = run(d.sections, secs, by, end); return l === d.sections ? d : { ...d, sections: settle(l, secs.map((i) => d.sections[i].id)) }; }
  const l = ids.map((i) => find(d, i)); if (!l.length || l.some((f) => !f)) return d; const f = l[0]!;
  if (f.col && !f.block) { if (!across || l.length > 1) return d; const cols = run(f.section.cols, [f.ci!], by, end); return cols === f.section.cols ? d : { ...d, sections: splice(d.sections, f.si, 1, { ...f.section, cols }) }; }
  if (!l.every((x) => x!.block && x!.col!.id === f.col!.id)) return d;
  if (across) { const c = f.section.cols[end ? (by > 0 ? f.section.cols.length - 1 : 0) : f.ci! + by]; if (!c || c.id === f.col!.id) return d; const at = Math.min(f.bi!, c.blocks.length); return l.reduce((x, y, i) => move(x, y!.block!.id, { col: c.id, at: at + i }), d); }
  const at = l.map((x) => x!.bi!).sort((a, b) => a - b), blocks = run(f.col!.blocks, at, by, end);
  if (blocks !== f.col!.blocks) return { ...d, sections: splice(d.sections, f.si, 1, { ...f.section, cols: splice(f.section.cols, f.ci!, 1, { ...f.col!, blocks }) }) };
  if (end) return d; const next = d.sections[f.si + by]; if (!next || next.lock) return d; const col = next.cols[Math.min(f.ci!, next.cols.length - 1)], list = at.map((i) => f.col!.blocks[i].id);
  return list.reduce((x, id, i) => move(x, id, { col: col.id, at: by > 0 ? i : find(x, col.id)!.col!.blocks.length }), d);
}
/** What a screen reader says after a move. */
export function placeOf(d: EmailDoc, ids: string[]): string {
  const f = find(d, ids[0]); if (!f) return ''; const many = ids.length > 1, n = f.block ? f.bi! : f.col ? f.ci! : f.si, of = f.block ? f.col!.blocks.length : f.col ? f.section.cols.length : d.sections.length, name = many ? `${ids.length} items` : f.block ? blockName(f.block, f.col) : f.col ? columnName(f.section, f.ci!) : sectionName(f.section);
  return `${name} moved to ${n + 1} of ${of}${f.block ? ` in ${sectionName(f.section)}` : ''}`;
}
/** A column goes into the place of another one, in its own section or in a section with room for it. */
export function moveColumn(d: EmailDoc, id: string, to: { section: string; at: number }): EmailDoc {
  const f = find(d, id), t = d.sections.findIndex((s) => s.id === to.section); if (!f?.col || f.block || t < 0) return d;
  if (t === f.si) { const at = to.at > f.ci! ? to.at - 1 : to.at, rest = splice(f.section.cols, f.ci!, 1), cols = splice(rest, at, 0, f.col); return at === f.ci ? d : { ...d, sections: splice(d.sections, t, 1, { ...f.section, cols }) }; }
  const into = d.sections[t]; if (into.cols.length > 3) throw new OpError('A section holds four columns at most.'); const even = (s: Section): Section => { const w = Math.round(10000 / s.cols.length) / 100; return { ...s, cols: s.cols.map((c) => ({ ...c, w })) }; };
  const sections = d.sections.map((s, i) => (i === t ? even({ ...s, cols: splice(s.cols, to.at, 0, f.col!) }) : i === f.si && s.cols.length > 1 ? even({ ...s, cols: s.cols.filter((c) => c.id !== id) }) : s)); return { ...d, sections: f.section.cols.length > 1 ? sections : sections.filter((_, i) => i !== f.si) };
}

/* Groups. A group is a run of sections with the same id. Without groups of their own, sections fall into Header, Content and Footer. */
export interface LayerGroup { id: string; name: string; auto: boolean; ids: string[] }
const TAG = /\{\{\s*(unsubscribe_url|preferences_url|sender_address)/;
const head = (s: Section) => { const l = s.cols.flatMap((c) => c.blocks); return sectionName(s) === 'Header' || (l.length > 0 && l.length < 5 && l.some((b) => b.type === 'logo' || b.type === 'menu') && !l.some((b) => b.type === 'heading' || b.type === 'button')); };
const foot = (s: Section) => { const l = s.cols.flatMap((c) => c.blocks); return sectionName(s) === 'Footer' || l.some((b) => 'html' in b && TAG.test(b.html)) || (l.length > 0 && l.every((b) => b.type === 'social' || b.type === 'divider' || b.type === 'spacer')); };
export function groupsOf(d: EmailDoc): LayerGroup[] {
  const l = d.sections, own = l.some((s) => s.group), out: LayerGroup[] = []; if (!l.length) return out;
  let a = 0, b = l.length; while (a < Math.min(2, l.length - 1) && !l[a].group && head(l[a])) a++; while (b > a + 1 && !l[b - 1].group && foot(l[b - 1])) b--;
  l.forEach((s, i) => { const auto = i < a ? 'Header' : i >= b ? 'Footer' : own ? '' : 'Content', id = s.group?.id ?? (auto ? `auto-${auto.toLowerCase()}` : `one-${s.id}`), last = out.at(-1); if (last?.id === id) last.ids.push(s.id); else out.push({ id, name: s.group?.name ?? auto, auto: !s.group, ids: [s.id] }); });
  return out;
}
/** Sections that no longer lie next to their group leave it, so a group is always one run. */
export function regroup(l: Section[]): Section[] { const seen = new Set<string>(); let last = ''; return l.map((s) => { const g = s.group?.id ?? ''; if (g && g !== last && seen.has(g)) { const { group: _, ...rest } = s; last = ''; return rest; } if (g) seen.add(g); last = g; return s; }); }
/** Sections that were moved join the group they land in the middle of, and leave the one that they are no longer next to. */
export function settle(l: Section[], moved: string[]): Section[] {
  const mine = new Set(moved), whole = (g: string) => l.every((s) => s.group?.id !== g || mine.has(s.id));
  return regroup(l.map((s, i) => { if (!mine.has(s.id)) return s; let a = i - 1, b = i + 1; while (a >= 0 && mine.has(l[a].id)) a--; while (b < l.length && mine.has(l[b].id)) b++; const p = l[a]?.group, n = l[b]?.group; if (p && p.id === n?.id) return { ...s, group: p }; if (!s.group || whole(s.group.id) || p?.id === s.group.id || n?.id === s.group.id) return s; const { group: _, ...rest } = s; return rest; }));
}
/** Sections go to a place between the others, in the order that they have. */
export function moveSections(d: EmailDoc, ids: string[], at: number): EmailDoc {
  const mine = d.sections.filter((s) => ids.includes(s.id)), rest = d.sections.filter((s) => !ids.includes(s.id)), to = at - d.sections.slice(0, at).filter((s) => ids.includes(s.id)).length, l = splice(rest, to, 0, ...mine);
  return !mine.length || l.every((s, i) => s === d.sections[i]) ? d : { ...d, sections: settle(l, ids) };
}
/** Puts sections into one group. They come together at the place of the first one. */
export function group(d: EmailDoc, ids: string[], name: string): { doc: EmailDoc; id: string } | null {
  const at = [...new Set(ids.map((i) => find(d, i)?.si ?? -1))].filter((i) => i >= 0).sort((a, b) => a - b); if (!at.length) return null; const id = uid('g'), mine = at.map((i) => ({ ...d.sections[i], group: { id, name } })), rest = d.sections.filter((_, i) => !at.includes(i));
  return { doc: { ...d, sections: regroup(splice(rest, at[0], 0, ...mine)) }, id };
}
/** Copies of a whole group are a group of their own, and not more of the old one. */
export const ownGroup = (l: Section[]): Section[] => { const g = l[0]?.group; if (!g || l.length < 2 || !l.every((s) => s.group?.id === g.id)) return l; const id = uid('g'); return l.map((s) => ({ ...s, group: { id, name: g.name } })); };
export const ungroup = (d: EmailDoc, id: string): EmailDoc => ({ ...d, sections: d.sections.map((s) => { if (s.group?.id !== id) return s; const { group: _, ...rest } = s; return rest; }) });
export const renameGroup = (d: EmailDoc, g: LayerGroup, name: string): EmailDoc => (g.auto ? (group(d, g.ids, name)?.doc ?? d) : { ...d, sections: d.sections.map((s) => (s.group?.id === g.id ? { ...s, group: { id: g.id, name } } : s)) });

/** The space between the blocks of a column. It is kept in the padding of the blocks, which every mail app respects. Null when the spaces differ. */
export function gapOf(blocks: Block[]): number | null { const l = blocks.slice(1).map((b, i) => padOf(blocks[i])[2] + padOf(b)[0]); return l.length && l.every((x) => x === l[0]) ? l[0] : l.length ? null : 0; }
export function setGap(d: EmailDoc, col: string, gap: number): EmailDoc { const c = find(d, col)?.col; if (!c) return d; return c.blocks.reduce((x, b, i) => { const p = b.pad ?? DEFAULT_PAD[b.type]; return patch(x, b.id, { pad: [i ? 0 : p[0], p[1], i < c.blocks.length - 1 ? gap : p[2], p[3]] }); }, d); }
