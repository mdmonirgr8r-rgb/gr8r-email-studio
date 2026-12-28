import { allBlocks } from './ops';
import { words } from './sanitize';
import type { EmailDoc } from './schema';
const text = (d: EmailDoc) => [d.subject, d.preheader, ...allBlocks(d).map((x) => ('html' in x ? words(x.html) : x.type === 'button' ? x.label : x.type === 'table' ? words(x.rows.flat().join(' ')) : ''))].join(' \n ');
export interface Claim { text: string; kind: 'price' | 'percent' | 'date' | 'number' | 'quote' }
const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)', FIND: [Claim['kind'], RegExp][] = [
  ['quote', /[\u201c\u00ab"][^\u201c\u201d\u00ab\u00bb"\n]{16,}[\u201d\u00bb"]/g], ['price', /[$\u20ac\u00a3\u09f3\u20b9]\s?\d[\d.,]*|\b\d[\d.,]*\s?(?:USD|EUR|GBP|BDT|dollars|euros|pounds|taka)\b/g], ['percent', /\d[\d.,]*\s?%/g],
  ['date', new RegExp(`\\b${MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)?\\b(?:, \\d{4}\\b)?|\\b\\d{1,2}(?:st|nd|rd|th)? ${MONTH}\\b|\\b(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\\b|\\b\\d{1,2}(?::\\d{2})? ?[ap]\\.?m\\b`, 'g')], ['number', /\d[\d.,]*\s?(?:k\b|\/\s?5)|\b\d[\d.,]*\d\b/g],
];
const plain = (s: string) => s.replace(/&(?:amp|nbsp|quot|#39);/g, ' ').replace(/\s+/g, ' ').toLowerCase(), digits = (s: string) => s.replace(/\D/g, '');
/** Prices, numbers, dates and quotes that are in the new version, but neither in the email before nor in what the person gave. With `only`, for a translation, the way a number is written may change. */
export function claimed(a: EmailDoc, b: EmailDoc, asked: string, only = false): Claim[] {
  const given = `${text(a)} ${asked}`, had = plain(given), nums = new Set((given.match(/\d[\d.,]*/g) ?? []).map(digits)), out: Claim[] = []; let t = text(b);
  for (const [kind, re] of FIND) for (const m of t.match(re) ?? []) { const x = m.trim().replace(/[.,]$/, ''); t = t.replace(m, ' '); if (had.includes(plain(x)) || out.some((c) => c.text === x)) continue; if (only && (kind === 'quote' || (digits(x) ? nums.has(digits(x)) : true))) continue; out.push({ text: x, kind }); }
  return out;
}
/** The same as plain words, for a line in the chat. */
export const claims = (a: EmailDoc, b: EmailDoc, asked: string): string[] => claimed(a, b, asked).map((c) => c.text).slice(0, 6);
