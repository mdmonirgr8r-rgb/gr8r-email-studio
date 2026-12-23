import { allBlocks } from './ops';
import { words } from './sanitize';
import type { EmailDoc } from './schema';
const text = (d: EmailDoc) => [d.subject, d.preheader, ...allBlocks(d).map((x) => ('html' in x ? words(x.html) : x.type === 'button' ? x.label : x.type === 'table' ? words(x.rows.flat().join(' ')) : ''))].join(' ');
const NUM = /[$\u20ac\u00a3\u09f3]\s?\d[\d.,]*|\d[\d.,]*\s?(?:%|k\b|\/\s?5)|\b\d[\d.,]*\d\b/g;
/** Numbers and prices that are in the new version, but neither in the email before nor in the request. A model can make them up. */
export function claims(a: EmailDoc, b: EmailDoc, asked: string): string[] { const had = `${text(a)} ${asked}`; return [...new Set((text(b).match(NUM) ?? []).map((x) => x.replace(/[.,]$/, '')))].filter((x) => !had.includes(x)).slice(0, 6); }
