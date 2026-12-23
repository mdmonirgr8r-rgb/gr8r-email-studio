import { safeUrl } from './schema';
/**
 * Rebuilds HTML from an allow list instead of trying to spot bad parts. Anything not listed is dropped, and every
 * attribute value is escaped again, so pasted, imported and AI written markup cannot carry script.
 */
const INLINE = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'a', 'br', 'span', 'sup', 'sub', 'ul', 'ol', 'li', 'p', 'code']);
const FULL = new Set([...INLINE, 'div', 'table', 'tbody', 'thead', 'tr', 'td', 'th', 'img', 'h1', 'h2', 'h3', 'h4', 'hr', 'center', 'small', 'blockquote', 'pre', 'font']);
const VOID = new Set(['br', 'img', 'hr']), DROP = /<(script|style|iframe|object|embed|noscript|template|svg|math|title|head|textarea|select|form)\b[\s\S]*?(<\/\1\s*>|$)/gi;
const ATTR: Record<string, string[]> = { a: ['href', 'title', 'target'], img: ['src', 'alt', 'width', 'height', 'border'], table: ['width', 'cellpadding', 'cellspacing', 'border', 'align', 'bgcolor', 'role'], td: ['width', 'height', 'align', 'valign', 'bgcolor', 'colspan', 'rowspan'], th: ['width', 'align', 'valign', 'bgcolor', 'colspan'], tr: ['align', 'valign', 'bgcolor'], font: ['color', 'face', 'size'], div: ['align'], p: ['align'] };
const CSS_OK = /^(color|background|background-color|font|font-family|font-size|font-weight|font-style|line-height|letter-spacing|text-align|text-decoration|text-transform|padding(-\w+)?|margin(-\w+)?|border(-\w+)*|width|max-width|min-width|height|display|vertical-align|white-space|word-break)$/;
const esc = (s: string) => s.replace(/&(?!(#\d+|#x[\da-f]+|\w+);)/gi, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const decode = (s: string) => s.replace(/&#x([\da-f]+);?/gi, (_, h) => cp(parseInt(h, 16))).replace(/&#(\d+);?/g, (_, n) => cp(+n)).replace(/&(amp|lt|gt|quot|apos|nbsp|colon|tab|newline);/gi, (_, n: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', colon: ':', tab: '\t', newline: '\n' })[n.toLowerCase()]!);
const cp = (n: number) => (n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '');
/** Control characters inside a scheme are a classic way to hide one, so they go before the check. */
const cleanUrl = (v: string) => { const u = decode(v).replace(/[\u0000-\u0020\u007f-\u009f]+/g, (m) => (/ /.test(m) && m.length === 1 ? ' ' : '')).trim(); return u; };
function style(v: string, inline: boolean) {
  return decode(v).split(';').map((d) => { const i = d.indexOf(':'); return [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()]; }).filter(([k, x]) => k && x && CSS_OK.test(k) && !/url\s*\(|expression|javascript|@import|[\\<>{}]|\/\*/i.test(x) && x.length < 200 && (!inline || /^(color|background-color|font-weight|font-style|text-decoration|font-size|letter-spacing)$/.test(k))).map(([k, x]) => `${k}:${x}`).join(';');
}
export function sanitize(html: string, mode: 'inline' | 'full' = 'inline'): string {
  const allow = mode === 'inline' ? INLINE : FULL, src = html.replace(/<!--[\s\S]*?(-->|$)/g, '').replace(DROP, ''), open: string[] = []; let out = '', last = 0;
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g; let m: RegExpExecArray | null;
  const txt = (s: string) => esc(s);
  while ((m = re.exec(src))) {
    out += txt(src.slice(last, m.index)); last = re.lastIndex; const t = m[2].toLowerCase(); if (!allow.has(t)) { if (mode === 'inline' && /^(div|h[1-6]|tr)$/.test(t) && m[1]) out += '<br>'; continue; }
    if (m[1]) { const i = open.lastIndexOf(t); if (i >= 0) while (open.length > i) out += `</${open.pop()}>`; continue; }
    let at = ''; const seen = new Set<string>();
    for (const [, k0, d, s, n] of m[3].matchAll(/([a-zA-Z-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
      const k = k0.toLowerCase(), v = d ?? s ?? n ?? ''; if (seen.has(k)) continue; seen.add(k);
      if (k === 'style') { const c = style(v, mode === 'inline'); if (c) at += ` style="${esc(c)}"`; continue; }
      if (!ATTR[t]?.includes(k) || (mode === 'inline' && t !== 'a')) continue;
      if (k === 'href') { const u = cleanUrl(v); if (!safeUrl(u)) continue; at += ` href="${esc(u)}"`; continue; }
      if (k === 'src') { const u = cleanUrl(v); if (!/^https?:\/\//i.test(u) && !/^\/(email|api\/email)\//.test(u)) continue; at += ` src="${esc(u)}"`; continue; }
      if (k === 'target') { if (v === '_blank') at += ' target="_blank"'; continue; }
      at += ` ${k}="${esc(decode(v))}"`;
    }
    out += `<${t}${at}>`; if (!VOID.has(t)) open.push(t);
  }
  out += txt(src.slice(last)); while (open.length) out += `</${open.pop()}>`;
  return out;
}
export const plain = (html: string) => decode(html.replace(/<li[^>]*>/gi, '\n- ').replace(/<\/(p|ul|ol|div|h\d|tr)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, h, t) => { const x = t.replace(/<[^>]+>/g, ''); return h && h !== '#' && x !== h ? `${x} (${h})` : x; }).replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
export const words = (html: string) => decode(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).trim();
