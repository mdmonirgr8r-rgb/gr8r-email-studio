import { sayTime } from './zone';
import { visible, type EmailDoc } from './schema';
import { plain } from './sanitize';
import { NET_NAMES } from './mjml';
/** The plain text part. Some people only read this one, and spam filters look for it. */
export function toText(d: EmailDoc): string { d = visible(d);
  const out: string[] = [];
  for (const s of d.sections) { const part: string[] = []; for (const c of s.cols) for (const b of c.blocks) switch (b.type) {
    case 'heading': { const t = plain(b.html).replace(/\n/g, ' '); if (t) part.push((b.level ?? 1) < 3 ? `${t}\n${'-'.repeat(Math.min(60, t.length))}` : t); break; } case 'text': part.push(plain(b.html)); break; case 'html': part.push(plain(b.html)); break; case 'button': part.push(`${b.label}: ${b.href}`); break;
    case 'image': if (b.alt && !b.decorative) part.push(`[${b.alt}]${b.href ? ` ${b.href}` : ''}`); break; case 'logo': part.push(b.text); break; case 'divider': part.push('----------------------------------------'); break; case 'menu': part.push(b.items.map((i) => `${i.label}: ${i.href}`).join('\n')); break; case 'social': part.push(b.items.map((i) => `${NET_NAMES[i.net]}: ${i.href}`).join('\n')); break;
    case 'table': part.push(b.rows.map((r) => r.map(plain).join('  ')).join('\n')); break; case 'countdown': part.push(b.tag ? `${b.alt}: {{${b.tag}|${sayTime(b.to, b.tz)}}}` : `${b.alt}: ${sayTime(b.to, b.tz)}`); break; } const t = part.filter(Boolean).join('\n\n'); if (t) out.push(t); }
  return out.join('\n\n\n').replace(/[ \t]+$/gm, '') + '\n';
}
