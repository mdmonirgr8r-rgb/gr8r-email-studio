import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
/** Simple Markdown for help, posts and legal texts: ## headings, lists, **bold** and [links](address). It makes elements and never HTML, so no text can bring a script with it. */
const ok = (h: string) => /^(\/(?!\/)|#|https:\/\/|mailto:)/.test(h);
export function inline(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\)|\[OWNER TO DECIDE[^\]]*\])/g).map((p, i) => { if (p.startsWith('[OWNER TO DECIDE')) return <mark key={i}>{p}</mark>; const b = /^\*\*([^*]+)\*\*$/.exec(p), a = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(p); if (b) return <strong key={i}>{b[1]}</strong>; if (a && ok(a[2])) return a[2].startsWith('/') ? <Link key={i} href={a[2]}>{a[1]}</Link> : <a key={i} href={a[2]} rel="noopener">{a[1]}</a>; return <Fragment key={i}>{a ? a[1] : p}</Fragment>; });
}
/** The address of a heading, so that a list of contents can lead to it. */
export const idOf = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const headsOf = (t: string) => t.replace(/\r/g, '').split('\n').filter((l) => /^## /.test(l)).map((l) => l.slice(3).trim());
export function Prose({ text, className = '' }: { text: string; className?: string }) {
  const out: ReactNode[] = [], blocks = text.replace(/\r/g, '').split(/\n{2,}/);
  blocks.forEach((b, i) => {
    const l = b.split('\n').filter(Boolean); if (!l.length) return; if (/^#{2,3} /.test(l[0])) { const T = l[0].startsWith('### ') ? 'h3' : 'h2'; const h = l[0].replace(/^#+ /, ''); out.push(<T key={i} id={T === 'h2' ? idOf(h) : undefined}>{inline(h)}</T>); if (l.length > 1) out.push(<p key={`${i}p`}>{inline(l.slice(1).join(' '))}</p>); return; }
    if (l.every((x) => /^- /.test(x))) { out.push(<ul key={i}>{l.map((x, j) => <li key={j}>{inline(x.slice(2))}</li>)}</ul>); return; } if (l.every((x) => /^\d+\. /.test(x))) { out.push(<ol key={i}>{l.map((x, j) => <li key={j}>{inline(x.replace(/^\d+\. /, ''))}</li>)}</ol>); return; }
    out.push(<p key={i}>{l.map((x, j) => <Fragment key={j}>{j > 0 && <br />}{inline(x)}</Fragment>)}</p>);
  });
  return <div className={`site-prose ${className}`}>{out}</div>;
}
/** The first words of a text, for descriptions. */
export const plain = (t: string, n = 155) => { const s = t.replace(/[#*]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^- /gm, '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1))}…`; };
