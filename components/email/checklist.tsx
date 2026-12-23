'use client';
import { useEffect, useMemo, useState } from 'react';
import { api, app } from '@/lib/client/app';
import { ed, select } from '@/lib/client/email';
import { allBlocks } from '@/lib/email/ops';
import { visible, type EmailDoc } from '@/lib/email/schema';
import { validate, type Issue } from '@/lib/email/validate';
import { I } from '../ui';
/** The checklist of the open email. Quick checks run at once. Size and sample texts come from the server a moment after the last change. */
export function useIssues(doc: EmailDoc): Issue[] {
  const quick = useMemo(() => validate(doc), [doc]), [full, setFull] = useState<{ doc: EmailDoc; issues: Issue[] } | null>(null);
  useEffect(() => { if (!doc.sections.length) return; let on = true; const t = setTimeout(() => { api<{ issues: Issue[] }>('email/check', 'POST', { doc }).then((r) => on && setFull({ doc, issues: r.issues }), () => { /* the quick checks still stand */ }); }, 1500); return () => { on = false; clearTimeout(t); }; }, [doc]);
  /* Between two answers, what only the server knows stays in the list, so the count does not jump while typing. */
  return useMemo(() => (!full || !doc.sections.length ? quick : full.doc === doc ? full.issues : [...quick, ...full.issues.filter((i) => /invented facts|The HTML is|preview address|on this computer/.test(i.text))]), [quick, full, doc]);
}
export const toFix = (l: Issue[]) => l.filter((i) => i.level !== 'tip').length;
const GROUPS = [['error', 'Fix before sending', 'text-bad'], ['warn', 'Check', 'text-warn'], ['tip', 'Tips', 'text-muted']] as const;
/** One list for the editor, the preview and the campaign. Every line that has a place in the email leads to it. */
export function Issues({ list, onPick }: { list: Issue[]; onPick?: () => void }) {
  if (!list.length) return <p className="flex items-center gap-2 text-sm"><span className="text-ok-deep"><I n="circle-check" size={16} /></span>No problems found.</p>;
  return <div className="grid gap-3">{GROUPS.map(([level, title, tone]) => { const l = list.filter((i) => i.level === level); return l.length > 0 && <section key={level} aria-label={title}><h3 className="px-2 text-2xs font-semibold text-muted">{title} ({l.length})</h3><ul className="mt-1 grid gap-0.5">{l.map((i, n) => { const inner = <><span className={`mt-0.5 shrink-0 ${tone}`}><I n={level === 'tip' ? 'info' : 'alert-triangle'} size={14} /></span><span className="min-w-0 break-words"><span className="font-medium">{i.text}</span>{i.fix && <span className="block text-muted">{i.fix}</span>}</span></>; return <li key={n}>{i.id && onPick ? <button className="flex w-full gap-2 rounded-md p-2 text-left text-xs hover:bg-subtle" onClick={() => { select(i.id!); onPick(); requestAnimationFrame(() => document.querySelector(`#em-page [data-node="${i.id}"]`)?.scrollIntoView({ block: 'center' })); }}>{inner}</button> : <div className="flex gap-2 p-2 text-xs">{inner}</div>}</li>; })}</ul></section>; })}</div>;
}
interface Link { url: string; id: string }
const linksOf = (d: EmailDoc): Link[] => { const out: Link[] = [], put = (url: string | undefined, id: string) => { if (url && /^https?:\/\//i.test(url) && !/\{\{/.test(url) && !out.some((x) => x.url === url)) out.push({ url, id }); }; for (const b of allBlocks(visible(d))) { if ('href' in b) put(b.href, b.id); if ('items' in b) b.items.forEach((i) => put(i.href, b.id)); if ('html' in b) for (const m of b.html.matchAll(/href="([^"]+)"/g)) put(m[1].replace(/&amp;/g, '&'), b.id); } return out.slice(0, 40); };
/** Opens every link once from the server, when asked. */
export function CheckLinks({ doc, onPick }: { doc: EmailDoc; onPick?: () => void }) {
  const user = app.use((s) => s.user), l = useMemo(() => linksOf(doc), [doc]), [r, setR] = useState<{ url: string; ok: boolean; note: string }[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''); if (!user || !l.length) return null; const bad = r?.filter((x) => !x.ok) ?? [], odd = r?.filter((x) => x.ok && x.note) ?? [];
  const go = async () => { setBusy(true); setErr(''); try { setR((await api<{ links: NonNullable<typeof r> }>('email/links', 'POST', { urls: l.map((x) => x.url) })).links); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };
  return <section aria-label="Links" className="mt-3 border-t border-line pt-3"><button type="button" className="btn btn-line btn-sm w-full" disabled={busy} onClick={go}><I n="link" size={13} />{busy ? 'Opening the links' : `Check ${l.length === 1 ? '1 link' : `${l.length} links`}`}</button><div role="status" className="text-xs">{err && <p className="mt-2 text-bad">{err}</p>}{r && !bad.length && <p className="mt-2 px-2">{r.length === 1 ? 'The link opens.' : `All ${r.length} links open.`}</p>}{[...bad, ...odd].map((x) => <button key={x.url} type="button" className="mt-1 flex w-full gap-2 rounded-md p-2 text-left hover:bg-subtle" onClick={() => { const id = l.find((y) => y.url === x.url)?.id; if (id && ed.get().doc) { select(id); onPick?.(); } }}><span className={x.ok ? 'text-warn' : 'text-bad'}><I n="alert-triangle" size={14} /></span><span className="min-w-0"><span className="block font-medium break-all">{x.url}</span><span className="block text-muted">{x.note}</span></span></button>)}</div></section>;
}
