/** Server only: the complete check before an email leaves. It measures the real file and knows the sample texts of our own templates. */
import { imageHost, htmlFor } from './export';
import { allBlocks } from './ops';
import { PRESETS } from './presets';
import { words } from './sanitize';
import type { Block, EmailDoc, Section } from './schema';
import type { Platform } from './tags';
import { TEMPLATE_META } from './templates/meta';
import { validate, type Issue, type Sample } from './validate';
const RETIRED = ['48%', '12k', '4.8', '\u201cIt replaced three tools and a weekly meeting.\u201d', 'Jonas Weber, operations at Fieldwork'];
/** A claim that a reader takes as fact: a share, a price, a rating, a large count, or a quoted opinion. */
const CLAIM = /\d[\d.,]*\s?(%|k\b|m\b|x\b|\/\s?5)|[$\u20ac\u00a3\u09f3]\s?\d|\b\d\.\d\b|\b\d{2,}\b|\b(?:customers?|teams?|readers?|users?)\b.*\d|[\u201c"].{12,}[\u201d"]/i;
const flat = (s: string) => words(s).replace(/\s+/g, ' ').trim().toLowerCase(), textsOf = (b: Block): string[] => ('html' in b ? [b.html] : b.type === 'table' ? b.rows.map((r) => r.join(' ')) : b.type === 'button' ? [b.label] : []);
let known: Promise<Set<string>> | null = null;
const samples = () => (known ??= (async () => { const { templateById } = await import('./templates'), s = new Set<string>(), put = (b: Block) => textsOf(b).forEach((t) => { const f = flat(t); if (f && CLAIM.test(words(t))) s.add(f); }); for (const t of TEMPLATE_META) allBlocks(templateById(t.id)).forEach(put); /* Samples that blocks had before December 2026. They can still stand in saved emails. */ for (const x of RETIRED) s.add(flat(x)); for (const p of PRESETS) { const m = p.make(); (m[0] && 'cols' in m[0] ? (m as Section[]).flatMap((x) => x.cols.flatMap((c) => c.blocks)) : (m as Block[])).forEach(put); } return s; })());
/** Texts that still stand exactly as we delivered them and claim something about the sender. */
export async function findSamples(d: EmailDoc): Promise<Sample[]> { const s = await samples(); return allBlocks(d).filter((b) => b.hide !== 'all').flatMap((b) => { const t = textsOf(b).find((x) => s.has(flat(x))); return t ? [{ id: b.id, text: words(t).trim().slice(0, 48) }] : []; }); }
export async function checkEmail(d: EmailDoc, o: { platform?: Platform; origin: string; bytes?: number }): Promise<{ issues: Issue[]; bytes: number }> { const bytes = o.bytes ?? (await htmlFor(d, o.origin, o.platform ?? 'html')).bytes; return { bytes, issues: validate(d, { bytes, platform: o.platform, host: imageHost(o.origin), samples: await findSamples(d) }) }; }
