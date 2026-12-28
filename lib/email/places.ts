import { allBlocks } from './ops';
import type { Block, EmailDoc } from './schema';
/** What a creator does to an email before others get it: mark the places to change, and take out what is personal. */
const NOTES: Partial<Record<Block['type'], string>> = { heading: 'Your headline', text: 'Your text', image: 'Your picture', logo: 'Your logo', button: 'Your button and where it leads', menu: 'Your links', social: 'Your profiles', table: 'Your details', countdown: 'Your date' };
export const noteFor = (b: Block) => NOTES[b.type] ?? 'Your own content';
/** A short print of what stands in a block now. */
function print(b: Block): string { const s = JSON.stringify('html' in b ? b.html : b.type === 'button' ? [b.label, b.href] : b.type === 'image' ? b.src : b.type === 'logo' ? [b.text, b.src] : 'items' in b ? b.items : b.type === 'table' ? b.rows : b.type === 'countdown' ? b.to : b.id); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return `${h.toString(36)}.${s.length}`; }
const map = (d: EmailDoc, f: (b: Block) => Block): EmailDoc => ({ ...d, sections: d.sections.map((s) => ({ ...s, cols: s.cols.map((c) => ({ ...c, blocks: c.blocks.map(f) })) })) });
export const marked = (d: EmailDoc) => allBlocks(d).filter((b) => b.todo).map((b) => ({ id: b.id, note: b.todo!.note }));
/** The places that nearly every buyer changes: the words, the pictures, the buttons and what says who sends it. */
export function markUsual(d: EmailDoc): { doc: EmailDoc; n: number } { let n = 0; const doc = map(d, (b) => { if (b.todo || !NOTES[b.type]) return b; if (b.type === 'image' && b.decorative) return b; if (b.type === 'text' && (b.html.replace(/<[^>]+>/g, '').trim().length < 60 || /unsubscribe_url/.test(b.html))) return b; n++; return { ...b, todo: { note: noteFor(b) } }; }); return { doc, n }; }
/** Remembers what the sample text was, so the next owner sees which places are still untouched. */
export const seal = (d: EmailDoc): EmailDoc => map(d, (b) => (b.todo ? { ...b, todo: { note: b.todo.note, was: print(b) } } : b));
/** Places that still hold the sample of the template. */
export const openPlaces = (d: EmailDoc) => allBlocks(d).filter((b) => b.todo?.was && b.todo.was === print(b)).map((b) => ({ id: b.id, note: b.todo!.note }));
const HOME = 'https://example.com/', SAFE = /^(https?:\/\/([\w-]+\.)*example\.(com|org|net)(?=[/:?#]|$)|mailto:[^@]*@example\.|tel:\+?1?555|#|\{\{|$)/i, MAIL = /[\w.+-]+@(?!example\.)[\w-]+(?:\.[\w-]+)+/g, PHONE = /\+(?!1 555 01)\d[\d\s().-]{7,}\d/g;
/** Takes out what belongs to one sender: their addresses, links, phone numbers and the sender itself. Says what it changed. */
export function forSale(doc: EmailDoc): { doc: EmailDoc; took: string[] } {
  let links = 0, mails = 0, phones = 0; const n = (k: number, one: string, many: string) => (k ? [`${k} ${k === 1 ? one : many}`] : []);
  const link = (u: string) => { if (SAFE.test(u)) return u; links++; return /^mailto:/i.test(u) ? 'mailto:hello@example.com' : /^tel:/i.test(u) ? 'tel:+15550100' : HOME; };
  const text = (t: string) => t.replace(/href="([^"]*)"/g, (_, u: string) => `href="${link(u)}"`).split(/(<[^>]*>)/).map((x) => (x.startsWith('<') ? x : x.replace(MAIL, () => { mails++; return 'hello@example.com'; }).replace(PHONE, () => { phones++; return '+1 555 0100'; }))).join('');
  const walk = (v: unknown, k = ''): unknown => (typeof v === 'string' ? (k === 'href' || k === 'link' ? link(v) : ['html', 'label', 'rows', 'text', 'alt', 'code'].includes(k) ? text(v) : v) : Array.isArray(v) ? v.map((x) => walk(x, k)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, walk(b, a)])) : v);
  const clean = { ...(walk({ ...doc, subject: '', preheader: '' }) as EmailDoc), subject: text(doc.subject), preheader: text(doc.preheader), sender: { name: '', email: '', replyTo: '' } }, who = !!(doc.sender.name || doc.sender.email || doc.sender.replyTo);
  return { doc: clean, took: [...n(links, 'link', 'links'), ...n(mails, 'email address', 'email addresses'), ...n(phones, 'phone number', 'phone numbers'), ...(who ? ['the sender'] : [])] };
}
