/** The links inside a text, so a panel can list and change them. The html has been through the sanitizer, which writes every link in one form. */
export interface TextLink { href: string; text: string }
const A = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, HREF = /\bhref="([^"]*)"/i;
const un = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), en = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const linksOf = (html: string): TextLink[] => [...html.matchAll(A)].map((m) => ({ href: un(HREF.exec(m[1])?.[1] ?? ''), text: un(m[2].replace(/<[^>]+>/g, '')).trim() }));
/** Gives the link at this place another address. */
export function setLink(html: string, at: number, href: string): string { let n = -1; return html.replace(A, (m, attrs: string, inner: string) => (++n !== at ? m : `<a${HREF.test(attrs) ? attrs.replace(HREF, () => `href="${en(href)}"`) : `${attrs} href="${en(href)}"`}>${inner}</a>`)); }
/** Takes the link away and leaves its words. */
export function dropLink(html: string, at: number): string { let n = -1; return html.replace(A, (m, _a: string, inner: string) => (++n !== at ? m : inner)); }
/** Makes the whole text one link. Links that were in it give way, because a link cannot lie inside a link. */
export function linkAll(html: string, href: string): string {
  const flat = html.replace(A, '$2'), wrap = (x: string) => (x.replace(/<br\s*\/?>/gi, '').trim() ? `<a href="${en(href)}">${x}</a>` : x);
  return /<(p|li)\b/i.test(flat) ? flat.replace(/<(p|li)\b([^>]*)>([\s\S]*?)<\/\1>/gi, (_m, t: string, a: string, x: string) => `<${t}${a}>${wrap(x)}</${t}>`) : wrap(flat);
}
