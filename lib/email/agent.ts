import { applyFix } from './fix';
import { claimed, type Claim } from './claims';
import { same } from './merge';
import { allBlocks, find, OpError, rebuild } from './ops';
import { applyBrand, applyBrandTo, type Brand } from './brand';
import type { Block, EmailDoc, Section } from './schema';
import { validate, type Issue } from './validate';
/** The jobs of the assistant. `big` ones say in a few lines what they will change before they change it. */
export type JobId = 'ask' | 'shorter' | 'clearer' | 'stronger' | 'headlines' | 'subjects' | 'redesign' | 'translate' | 'phones' | 'checks' | 'brand' | 'segments';
export interface JobIn { ask?: string; lang?: string; group?: string; /** Which one of several versions this is. */ version?: number; /** What the person did not take the time before. */ again?: string }
interface Kind { name: string; big?: boolean; /** Gives choices in words instead of a changed email. */ pick?: boolean; say: (o: JobIn, whole: boolean) => string }
export const LANGUAGES = ['Arabic', 'Bangla', 'Chinese', 'Dutch', 'English', 'French', 'German', 'Hindi', 'Indonesian', 'Italian', 'Japanese', 'Portuguese', 'Spanish', 'Turkish'] as const;
const WORDS = 'Change only the words. Keep the layout, the links, the merge tags, every fact and every name.';
/** Three starting points, so that three versions do not look alike. */
const TURNS = ['Lead with very large type and a lot of empty space.', 'Use two or three columns, or a card on a tinted ground.', 'Turn the colors around: a dark or strongly colored ground with light text.'];
export const JOBS: Record<JobId, Kind> = {
  ask: { name: 'Change', say: (o) => o.ask ?? '' },
  shorter: { name: 'Shorter', say: () => `Make the text shorter, to about half, without losing what the reader needs. ${WORDS}` },
  clearer: { name: 'Clearer', say: () => `Make the text clearer: plain words, short sentences, the point first. ${WORDS}` },
  stronger: { name: 'Stronger', say: () => `Make the text stronger: a specific first line, active verbs and a reason to act. Promise nothing that the email does not already promise. ${WORDS}` },
  headlines: { name: 'Five versions', pick: true, say: () => 'Write five versions of the selected line. Each takes a different angle, and all say what the email says. Close to the length of the line now. Call offer once.' },
  subjects: { name: 'Five subject lines', pick: true, say: () => 'Write five subject lines for this email. Each takes a different angle. Under 45 characters where possible. Call offer once.' },
  redesign: { name: 'Redesign', big: true, say: (o) => `Redesign the selected section with rewrite_section: a new layout, type scale and use of color. Keep all words, links and pictures. ${TURNS[(o.version ?? 0) % TURNS.length]}` },
  translate: { name: 'Translate', big: true, say: (o, whole) => `Translate ${whole ? 'the whole email, with subject, preheader, alt texts and button labels,' : 'the selected layer, with alt texts and button labels,'} into ${o.lang ?? 'English'}. Write the way a native speaker would. Keep links, merge tags, names, numbers and prices as they are.` },
  phones: { name: 'Fix for phones', big: true, say: () => 'Make this work better on a phone of 375 px: phone sizes for type (msize), stacking, side space and buttons that are easy to press. The desktop version keeps its look and all words stay.' },
  checks: { name: 'Fix all checks', big: true, say: (o) => `Fix these findings and nothing else:\n${o.ask ?? ''}\nWrite real alt texts and a real preheader from what the email says. Leave out what only the sender can know, such as their own links, address, facts and prices.` },
  brand: { name: 'Use my brand', say: () => '' },
  segments: { name: 'Three groups', big: true, say: (o) => `Write a version of this email for this group of readers: ${o.group ?? 'everyone'}. Change the subject, the preheader, the words and the order of what comes first. Keep the design, the facts, the links and the footer.` },
};
/** Every layer that somebody locked stands in the new version exactly as before. */
function lockBroken(was: EmailDoc, now: EmailDoc): string {
  for (const s of was.sections) for (const x of [s, ...s.cols, ...s.cols.flatMap((c) => c.blocks)]) if (x.lock) { const f = find(now, x.id), y = f && (f.block ?? f.col ?? f.section); if (!same(x, y)) return ('name' in x && x.name) || ('type' in x ? `this ${x.type}` : 'a layer'); }
  return '';
}
const isIn = (l: string[], id: string) => l.includes(id);
/** The email without what may change. Two of these are equal as long as nothing else was touched. */
const rest = (d: EmailDoc, sel: string[], known: Set<string>) => ({ ...d, sections: d.sections.filter((s) => !isIn(sel, s.id)).map((s) => ({ ...s, cols: s.cols.map((c) => { if (isIn(sel, c.id)) return c.id; const free = c.blocks.some((b) => isIn(sel, b.id)); return { ...c, blocks: c.blocks.filter((b) => !isIn(sel, b.id) && !(free && !known.has(b.id))) }; }) })) });
const idsOf = (d: EmailDoc) => new Set(d.sections.flatMap((s) => [s.id, ...s.cols.flatMap((c) => [c.id, ...c.blocks.map((b) => b.id)])]));
/** Stops a step that touches a locked layer, or anything outside the selection. */
export function guard(was: EmailDoc, now: EmailDoc, sel: string[] = []): void {
  const l = lockBroken(was, now); if (l) throw new OpError(`"${l}" is locked by the person. Leave it exactly as it is.`);
  if (sel.length) { const known = idsOf(was); if (!same(rest(was, sel, known), rest(now, sel, known))) throw new OpError('Only the selected layers may change. Leave the rest, the theme and the subject as they are.'); }
}
/** Gives a section a new inside. It keeps its place, its name and what the person set for it as a whole. */
export const swapSection = (d: EmailDoc, id: string, s: Section): EmailDoc => { const f = find(d, id); if (!f || f.block || f.col) throw new OpError(`No section has the id "${id}".`); const { id: _, name: __, link: ___, when: ____, ...x } = s; const d2 = { ...d, sections: d.sections.map((y) => (y.id === id ? ({ id: y.id, name: y.name, lock: y.lock, when: y.when, hide: y.hide, cols: y.cols } as Section) : y)) }; return rebuild(d2, id, x); };
/* Facts */
const BLANK: Record<Claim['kind'], string> = { price: '[price]', percent: '[percent]', date: '[date]', number: '[number]', quote: '[a quote you really have]' };
const swap = (t: string, a: string, b: string) => t.split(/(<[^>]*>)/).map((x) => (x.startsWith('<') ? x : x.split(a).join(b))).join('');
/** Takes out every price, number, date and quote that nobody gave, and leaves a blank to fill in. A model can make them up, so this does not depend on the model. */
export function blankOut(base: EmailDoc, d: EmailDoc, asked: string, digits = false): { doc: EmailDoc; blanks: string[] } {
  const l = claimed(base, d, asked, digits); let doc = d; if (l.length) { const old = new Map(allBlocks(base).map((b) => [b.id, b])), f = (t: string) => l.reduce((x, c) => swap(x, c.text, BLANK[c.kind]), t), fix = (b: Block): Block => (same(old.get(b.id), b) || b.lock ? b : 'html' in b ? { ...b, html: f(b.html) } : b.type === 'button' ? { ...b, label: f(b.label) } : b.type === 'table' ? { ...b, rows: b.rows.map((r) => r.map(f)) } : b);
    doc = { ...d, subject: d.subject === base.subject ? d.subject : f(d.subject), preheader: d.preheader === base.preheader ? d.preheader : f(d.preheader), sections: d.sections.map((s) => ({ ...s, cols: s.cols.map((c) => ({ ...c, blocks: c.blocks.map(fix) })) })) }; }
  return { doc, blanks: blanksIn(base, doc) };
}
const HOLE = /\[[A-Za-z][^\][<>{}]{1,40}\]/g, all = (d: EmailDoc) => [d.subject, d.preheader, ...allBlocks(d).map((b) => ('html' in b ? b.html : b.type === 'button' ? b.label : b.type === 'table' ? b.rows.flat().join(' ') : ''))].join('\n');
/** Blanks that are new and wait for the person. */
export const blanksIn = (a: EmailDoc, b: EmailDoc): string[] => { const had = new Set(all(a).match(HOLE)); return [...new Set(all(b).match(HOLE) ?? [])].filter((x) => !had.has(x)).slice(0, 8); };
/* Checks */
export type Topic = 'phone' | 'dark' | 'outlook' | 'links' | 'contrast';
export interface Verdict { id: Topic; name: string; ok: boolean; text: string }
const TOPICS: [Topic, string, RegExp][] = [['dark', 'Dark mode', /dark mode/i], ['contrast', 'Contrast', /contrast/i], ['outlook', 'Outlook', /outlook/i], ['phone', 'Phone', /phone|under 60 px|px is hard/i], ['links', 'Links', /link|example\.com|https|front page/i]];
const topic = (i: Issue) => TOPICS.find(([, , r]) => r.test(i.text))?.[0];
/** What the assistant looked at before it shows its work, compared with the email from before. */
export function verdicts(a: EmailDoc, b: EmailDoc): Verdict[] {
  const was = validate(a), now = validate(b); return (['phone', 'dark', 'outlook', 'links', 'contrast'] as Topic[]).map((id) => { const l = now.filter((i) => topic(i) === id && i.level !== 'tip'), n = was.filter((i) => topic(i) === id && i.level !== 'tip').length; return { id, name: TOPICS.find((t) => t[0] === id)![1], ok: !l.length, text: !l.length ? (n ? `${n} fixed` : 'Fine') : `${l[0].text}${l.length > 1 ? ` ${l.length - 1} more.` : ''}${n >= l.length ? ' It was there before.' : ''}` }; });
}
const key = (i: Issue) => `${i.id ?? ''}|${i.text.replace(/[\d.]+/g, '#')}`;
/** Findings that this version brought in. */
export const fresh = (a: EmailDoc, b: EmailDoc): Issue[] => { const had = new Set(validate(a).map(key)); return validate(b).filter((i) => i.level !== 'tip' && !had.has(key(i))); };
/** Every repair that needs no decision and no model. Locked layers stay. */
export function repair(d: EmailDoc, only?: Issue[]): EmailDoc { let doc = d; for (const i of only ?? validate(d)) if (i.auto) { const f = i.id ? find(doc, i.id) : null; if (f && (f.section.lock || f.col?.lock || f.block?.lock)) continue; try { const next = applyFix(doc, i.auto, i.id ? [i.id] : []); guard(d, next); doc = next; } catch { /* stays in the list for a person */ } } return doc; }
/** Findings that only the sender can settle, because they need their own links, facts or address. */
export const YOURS = /example\.com|has no link|not allowed|Sender name|placeholder|invented facts|front page|sample portrait|has no picture|not drawn|not made|already ended|preview address|on this computer|does not load|Custom merge|has no tag|merge tag|Place to change/i;
/** The brand kit on the whole email, or on one section. It needs no model, so it is exact and costs nothing. Locked sections stay as they are. */
export function branded(d: EmailDoc, b: Brand, section?: string): EmailDoc {
  const next = section ? applyBrandTo(d, section, b) : applyBrand(d, b), held = new Map(d.sections.filter((s) => s.lock || s.cols.some((c) => c.lock || c.blocks.some((x) => x.lock))).map((s) => [s.id, s])); return { ...next, sections: next.sections.map((s) => held.get(s.id) ?? s) };
}
/** The line that "five versions" writes about: the selected words, or the first heading of the section. */
export function lineOf(d: EmailDoc, sel: string[]): { id: string; text: string; type: 'heading' | 'text' | 'button' } | null {
  const f = sel.length === 1 ? find(d, sel[0]) : null, l = f?.block ? [f.block] : (f?.col ?? null) ? f!.col!.blocks : f ? allBlocks({ ...d, sections: [f.section] }) : allBlocks(d), b = (f?.block ? l : l.filter((x) => x.type === 'heading')).find((x) => x.type === 'heading' || x.type === 'text' || x.type === 'button'); return !b || b.lock ? null : { id: b.id, type: b.type as 'heading', text: 'html' in b ? b.html : (b as { label: string }).label };
}
