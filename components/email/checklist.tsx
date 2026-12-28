'use client';
import { useEffect, useMemo, useState } from 'react';
import { api, app, toast } from '@/lib/client/app';
import { ed, edit, select, undo } from '@/lib/client/email';
import { applyFix, FIXES } from '@/lib/email/fix';
import { createStore } from '@/lib/client/store';
import { nodeName } from './canvas';
import { FATES, report, type Fate } from '@/lib/email/compat';
import { allBlocks, find } from '@/lib/email/ops';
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
/** The open checks, for the list of layers. */
export const checks = createStore({ list: [] as Issue[] });
export const toFix = (l: Issue[]) => l.filter((i) => i.level !== 'tip').length;
const GROUPS = [['error', 'Fix before sending', 'text-bad'], ['warn', 'Check', 'text-warn'], ['tip', 'Tips', 'text-muted']] as const;
/** Checks that say the same thing differ only in names and numbers. */
const kindOf = (i: Issue) => `${i.level}:${i.auto ?? ''}:${i.text.replace(/“[^”]*”|"[^"]*"/g, '#').replace(/\d[\d.]*/g, '#')}`;
export const grouped = (l: Issue[]) => { const m = new Map<string, Issue[]>(); for (const i of l) m.set(kindOf(i), [...(m.get(kindOf(i)) ?? []), i]); return [...m.values()]; };
const goTo = (id: string, done: () => void) => { select(id); done(); requestAnimationFrame(() => document.querySelector(`#em-page [data-node="${id}"]`)?.scrollIntoView({ block: 'center' })); };
/** One row for each kind of problem. Pressing it leads to the first place, and again to the next. */
function Row({ l, tone, icon, onPick, onFix }: { l: Issue[]; tone: string; icon: string; onPick?: () => void; onFix?: () => void }) {
  const [open, setOpen] = useState(false), i = l[0], places = [...new Set(l.map((x) => x.id).filter((x): x is string => !!x))], many = l.length > 1, doc = ed.use((s) => s.doc), name = (id: string) => { const f = doc && find(doc, id); return f ? nodeName(f) : 'Layer'; };
  const words = <><span className={`mt-0.5 shrink-0 ${tone}`}><I n={icon} size={14} /></span><span className="min-w-0 flex-1 break-words"><span className="font-medium">{i.text}</span>{many && <span className="ml-1.5 inline-block rounded bg-subtle px-1.5 text-2xs font-semibold tabular-nums">{l.length}<span className="sr-only"> places</span></span>}{i.fix && <span className="block text-muted">{i.fix}</span>}</span></>;
  return <li><div className="flex items-start gap-1">{places.length && onPick ? <button className="flex min-w-0 flex-1 gap-2 rounded-md p-2 text-left text-xs hover:bg-subtle" aria-expanded={many ? open : undefined} onClick={() => (many ? setOpen(!open) : goTo(places[0], onPick))}>{words}</button> : <div className="flex min-w-0 flex-1 gap-2 p-2 text-xs">{words}</div>}{onFix && <button className="btn btn-line btn-sm mt-1 !h-7 !px-2 !text-xs" title={FIXES[i.auto!]} onClick={onFix}>{many ? 'Fix all' : 'Fix'}</button>}</div>
    {open && many && onPick && <ul className="mb-1 ml-8 grid">{places.map((id) => <li key={id}><button className="w-full truncate rounded px-2 py-1 text-left text-xs text-soft hover:bg-subtle" onClick={() => goTo(id, onPick)}>{name(id)}</button></li>)}</ul>}</li>;
}
/** One list for the editor, the preview and the campaign. Every line that has a place in the email leads to it. */
export function Issues({ list, onPick }: { list: Issue[]; onPick?: () => void }) {
  if (!list.length) return <p className="flex items-center gap-2 text-sm"><span className="text-ok-deep"><I n="circle-check" size={16} /></span>No problems found.</p>;
  const repair = (l: Issue[]) => { edit((d) => applyFix(d, l[0].auto!, l.map((x) => x.id!))); toast(l.length === 1 ? 'Fixed' : `${l.length} places fixed`, 'plain', { label: 'Undo', run: undo }); };
  return <div className="grid gap-3">{GROUPS.map(([level, title, tone]) => { const l = list.filter((i) => i.level === level); return l.length > 0 && <section key={level} aria-label={title}><h3 className="px-2 text-2xs font-semibold text-muted">{title} ({l.length})</h3><ul className="mt-1 grid gap-0.5">{grouped(l).map((g) => <Row key={kindOf(g[0])} l={g} tone={tone} icon={level === 'tip' ? 'info' : 'alert-triangle'} onPick={onPick} onFix={onPick && g[0].auto ? () => repair(g) : undefined} />)}</ul></section>; })}</div>;
}
interface Link { url: string; id: string }
const linksOf = (d: EmailDoc): Link[] => { const out: Link[] = [], put = (url: string | undefined, id: string) => { if (url && /^https?:\/\//i.test(url) && !/\{\{/.test(url) && !out.some((x) => x.url === url)) out.push({ url, id }); }; for (const b of allBlocks(visible(d))) { if ('href' in b) put(b.href, b.id); if ('items' in b) b.items.forEach((i) => put(i.href, b.id)); if ('html' in b) for (const m of b.html.matchAll(/href="([^"]+)"/g)) put(m[1].replace(/&amp;/g, '&'), b.id); } return out.slice(0, 40); };
/** Opens every link once from the server, when asked. */
export function CheckLinks({ doc, onPick }: { doc: EmailDoc; onPick?: () => void }) {
  const user = app.use((s) => s.user), l = useMemo(() => linksOf(doc), [doc]), [r, setR] = useState<{ url: string; ok: boolean; note: string }[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''); if (!user || !l.length) return null; const bad = r?.filter((x) => !x.ok) ?? [], odd = r?.filter((x) => x.ok && x.note) ?? [];
  const go = async () => { setBusy(true); setErr(''); try { setR((await api<{ links: NonNullable<typeof r> }>('email/links', 'POST', { urls: l.map((x) => x.url) })).links); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };
  return <section aria-label="Links" className="mt-3 border-t border-line pt-3"><button type="button" className="btn btn-line btn-sm w-full" disabled={busy} onClick={go}><I n="link" size={13} />{busy ? 'Opening the links' : `Check ${l.length === 1 ? '1 link' : `${l.length} links`}`}</button><div role="status" className="text-xs">{err && <p className="mt-2 text-bad">{err}</p>}{r && !bad.length && <p className="mt-2 px-2">{r.length === 1 ? 'The link opens.' : `All ${r.length} links open.`}</p>}{[...bad, ...odd].map((x) => <button key={x.url} type="button" className="mt-1 flex w-full gap-2 rounded-md p-2 text-left hover:bg-subtle" onClick={() => { const id = l.find((y) => y.url === x.url)?.id; if (id && ed.get().doc) { select(id); onPick?.(); } }}><span className={x.ok ? 'text-warn' : 'text-bad'}><I n="alert-triangle" size={14} /></span><span className="min-w-0"><span className="block font-medium break-all">{x.url}</span><span className="block text-muted">{x.note}</span></span></button>)}</div></section>;
}
const picturesOf = (d: EmailDoc): Link[] => { const v = visible(d), out: Link[] = [], put = (url: string | undefined, id: string) => { if (url && !/\{\{/.test(url) && !out.some((x) => x.url === url)) out.push({ url, id }); }; for (const s of v.sections) put(s.img, s.id); for (const b of allBlocks(v)) if (b.type === 'image' || b.type === 'logo') put(b.src, b.id); return out; };
/** What mail apps make of this email, and pictures that do not load. Shown before anything is exported. */
export function Compat({ doc, onPick }: { doc: EmailDoc; onPick: () => void }) {
  const l = useMemo(() => report(doc), [doc]), pics = useMemo(() => picturesOf(doc), [doc]), [gone, setGone] = useState<Link[]>([]), count = (f: Fate) => l.filter((x) => x.fate === f).length, go = (id: string) => () => { select(id); onPick(); };
  useEffect(() => { let on = true; void Promise.all(pics.map((p) => new Promise<Link | null>((ok) => { const i = new Image(); i.onload = () => ok(null); i.onerror = () => ok(p); i.src = p.url; }))).then((r) => { if (on) setGone(r.filter((x): x is Link => !!x)); }); return () => { on = false; }; }, [pics]);
  const parts = (['waiting', 'plain', 'picture', 'most'] as const).filter(count).map((f) => `${count(f)} ${FATES[f][0].toLowerCase()}`), bad = gone.length || count('waiting') || count('plain');
  return <details className="group mb-3 rounded-lg border border-line text-xs"><summary className="flex min-h-10 list-none items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden"><span className={bad ? 'text-bad' : 'text-ok-deep'}><I n={bad ? 'alert-triangle' : 'circle-check'} size={15} /></span><span className="flex-1"><span className="font-medium">Compatibility.</span> {gone.length > 0 && `${gone.length} ${gone.length === 1 ? 'picture does' : 'pictures do'} not load. `}{parts.length ? `${parts.join(', ')}.` : 'Everything works in every mail app.'}</span><span className="text-muted transition-transform group-open:rotate-90"><I n="chevron-right" size={12} /></span></summary>
    <div className="max-h-52 overflow-y-auto border-t border-line p-1.5"><ul aria-label="Compatibility report">{gone.map((p) => <li key={p.url}><button type="button" className="w-full rounded-md p-1.5 text-left hover:bg-subtle" onClick={go(p.id)}><span className="font-medium text-bad">Picture does not load.</span> <span className="break-all">{p.url}</span></button></li>)}{l.map((x, i) => <li key={i}><button type="button" className="w-full rounded-md p-1.5 text-left hover:bg-subtle" onClick={go(x.id)}><span className="font-medium">{x.name}, {x.what.toLowerCase()}.</span> <span className={FATES[x.fate][1]}>{FATES[x.fate][0]}.</span> <span className="text-muted">{x.note}</span></button></li>)}</ul><div className="px-1.5 pb-1.5"><CheckLinks doc={doc} onPick={onPick} /></div></div></details>;
}
