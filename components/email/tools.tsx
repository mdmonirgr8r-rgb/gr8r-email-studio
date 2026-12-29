'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, app, fail, toast } from '@/lib/client/app';
import { commit, ed, edit, endStep, rename, saveAsNew, saveNow, set, setTheme, showSide, ui, undo } from '@/lib/client/email';
import { kbd } from '@/lib/client/keys';
import { library, toggleFavorite, usedTemplate } from '@/lib/client/email-library';
import { BUTTONS } from '@/lib/email/looks';
import { allBlocks, freshDoc } from '@/lib/email/ops';
import { TOKEN_NAMES, TOKENS, type BlockOf, type EmailDoc } from '@/lib/email/schema';
import { facets, FEATURED } from '@/lib/email/templates/facets';
import { CATEGORIES, preview, TEMPLATE_META, type TemplateMeta } from '@/lib/email/templates/meta';
import { I, Modal, Segmented } from '../ui';
import { BrandApply } from './brand-apply';
import { HexRow } from './color';
import { FontRow, Group, Num } from './fields';
import { ImagePicker } from './images';
import { Looks, Weight } from './panel-parts';
import { TemplateSheet } from './pages/templates';
import { LayersPanel } from './layers';
import { AssetsPanel, BlocksPanel } from './panels';
/** The tools in the order of the work. */
export const RAIL = [['blocks', 'Add', 'plus'], ['layers', 'Layers', 'layers'], ['templates', 'Templates', 'template'], ['assets', 'Assets', 'image'], ['brand', 'Brand', 'palette']] as const;
export type ToolId = (typeof RAIL)[number][0];
export const isWide = () => matchMedia('(min-width:1024px)').matches;
/** Shows a tool in the left panel. On small screens the panel lies over the canvas. */
export function openTool(v: ToolId) { ed.set({ left: v, small: isWide() ? ed.get().small : 'left' }); if (isWide()) showSide('left'); }
export const closeLeft = () => { if (isWide()) ui.set({ leftOpen: false }); else ed.set({ small: 'canvas' }); };
const TITLES: Record<ToolId, string> = { templates: 'Templates', blocks: 'Add', layers: 'Layers', assets: 'Assets', brand: 'Brand kit' };
/** The tools of the editor, where the workspace has its rail. The name of each one is written out, so nobody has to guess. */
export function ToolRail() {
  const v = ed.use((s) => s.left), wide = ui.use((s) => s.leftOpen), small = ed.use((s) => s.small), narrow = useSmall(), open = narrow ? small === 'left' : wide, tool = (k: ToolId, l: string, ic: string) => <button key={k} aria-pressed={open && v === k} onClick={() => openTool(k)}><I n={ic} size={18} style={open && v === k ? 'duotone' : 'outline'} color={open && v === k ? '#fe370b' : undefined} />{l}</button>;
  return <div className="em-rail hidden w-[60px] shrink-0 flex-col gap-1 border-r border-line bg-canvas p-1.5 md:flex"><nav aria-label="Email tools" className="grid gap-1">{RAIL.map(([k, l, ic]) => tool(k, l, ic))}</nav></div>;
}
export function ToolPanel() {
  const v = ed.use((s) => s.left);
  return <><div className="flex h-10 shrink-0 items-center border-b border-line pr-1.5 pl-3"><h2 className="flex-1 truncate text-[13px] font-semibold">{TITLES[v]}</h2><button className="btn btn-ghost btn-icon !h-7 !w-7" aria-label="Close left panel" title={kbd('Close panel (Ctrl \\ closes both)')} onClick={closeLeft}><I n="sidebar" size={14} /></button></div><div key={v} className="em-pane min-h-0 flex-1 overflow-y-auto overscroll-contain">{v === 'templates' ? <TemplatesPanel /> : v === 'blocks' ? <BlocksPanel /> : v === 'layers' ? <LayersPanel /> : v === 'assets' ? <AssetsPanel /> : <BrandPanel />}</div></>;
}
const RECENT = 'recent';
/** The marketplace, inside the editor. A template replaces what is on the canvas in one undo step, and the email before it is kept as a version. */
function TemplatesPanel() {
  const shut = app.use((s) => s.ready && s.user?.plan !== 'pro'), favs = library.use((s) => s.favorites), used = library.use((s) => s.used), [q, setQ] = useState(''), [cat, setCat] = useState(''), [tier, setTier] = useState<'all' | 'free' | 'pro' | 'saved'>('all'), [busy, setBusy] = useState(''), [sheet, setSheet] = useState<{ t: TemplateMeta; info: boolean } | null>(null);
  const hidden = app.use((s) => s.site.hidden), list = useMemo(() => { const l = TEMPLATE_META.filter((t) => !hidden.includes(t.id) && (!cat || (cat === RECENT ? used.includes(t.id) : t.category === cat)) && (tier === 'all' || (tier === 'saved' ? favs.includes(t.id) : t.pro === (tier === 'pro'))) && (!q || q.toLowerCase().split(/\s+/).every((w) => `${t.name} ${t.category} ${t.tags.join(' ')} ${t.note} ${Object.values(facets(t)).join(' ')}`.toLowerCase().includes(w)))); return cat === RECENT ? l.sort((a, b) => used.indexOf(a.id) - used.indexOf(b.id)) : l.sort((a, b) => +FEATURED.includes(b.id) - +FEATURED.includes(a.id)); }, [q, cat, tier, favs, used, hidden]);
  const [stuck, setStuck] = useState<TemplateMeta | null>(null), [paid, setPaid] = useState<TemplateMeta | null>(null);
  const use = async (t: TemplateMeta, anyway = false) => {
    if (busy) return; setBusy(t.id); const id = ed.get().design!.id;
    try {
      const { doc } = await api<{ doc: EmailDoc }>(`email/templates/${t.id}`), d = ed.get().design!, had = ed.get().doc!.sections.length > 0; if (d.id !== id) return;
      if (had && !d.local && !anyway && !(await saveNow(`Before ${t.name}`))) { setSheet(null); setStuck(t); return; } setStuck(null); const next = freshDoc(doc); endStep(); commit(next, { sel: next.sections[0] ? [next.sections[0].id] : [] }); if (d.name === 'Untitled email' || TEMPLATE_META.some((x) => x.name === d.name)) rename(t.name); /* A name that a person typed stays. */ usedTemplate(t.id); setSheet(null);
      ed.set({ right: 'design', small: 'canvas' }); document.getElementById('em-scroll')?.scrollTo({ top: 0 }); requestAnimationFrame(() => dispatchEvent(new Event('em-fit'))); toast(`${t.name} is on the canvas`, 'plain', had ? { label: 'Undo', run: undo } : undefined);
    } catch (e) { fail(e); } finally { setBusy(''); }
  };
  const mini = 'grid h-7 flex-1 place-items-center rounded bg-white text-[#191919] hover:bg-[#ececec]';
  return <div className="p-3"><input aria-label="Search templates" className="field !h-8" placeholder="Search 50 templates" value={q} onChange={(e) => setQ(e.target.value)} /><select aria-label="Category" className="field mt-2 !h-8 !px-2 !text-xs" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option><option value={RECENT}>Recently used</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select><Segmented label="Plan" className="mt-2 [&_button]:!text-[11px]" value={tier} options={[['all', 'All'], ['free', 'Free'], ['pro', 'Pro'], ['saved', 'Saved']]} onChange={setTier} />
    <ul className="mt-3 grid grid-cols-2 gap-x-2.5 gap-y-3.5">{list.map((t) => { const locked = t.pro && shut, fav = favs.includes(t.id); return <li key={t.id} className="group relative min-w-0"><div className="relative">{/* The picture does the same as the button on it. The keyboard has the button, so it stops there once. */}<button type="button" tabIndex={-1} aria-hidden data-pick={t.id} disabled={!!busy} className="em-peek relative block aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-md ring-1 ring-black/10 ring-inset" style={{ background: t.bg }} onClick={() => (locked ? setPaid(t) : void use(t))}><img src={preview(t.id)} alt="" loading="lazy" className="block w-full" /></button>
      <div className="em-acts absolute inset-x-1.5 !bottom-1.5 grid gap-1">{locked ? <button className="flex h-7 items-center justify-center gap-1 rounded bg-accent-strong text-xs font-medium text-white hover:bg-accent-press" aria-label={`Unlock ${t.name}`} onClick={() => setPaid(t)}><I n="lock" size={11} />Unlock</button> : <button className="h-7 rounded bg-accent-strong text-xs font-medium text-white hover:bg-accent-press" disabled={!!busy} aria-label={`Use ${t.name}`} onClick={() => void use(t)}>{busy === t.id ? 'Loading' : 'Use'}</button>}<div className="flex gap-1"><button className={mini} aria-label={`Preview ${t.name}`} title="Preview" onClick={() => setSheet({ t, info: false })}><I n="eye" size={13} /></button><button className={mini} aria-pressed={fav} aria-label={`${fav ? 'Remove' : 'Save'} ${t.name}`} title={fav ? 'Saved' : 'Save'} onClick={() => toggleFavorite(t.id)}><I n="heart" size={13} style={fav ? 'fill' : 'outline'} color={fav ? '#fe370b' : undefined} /></button><button className={mini} aria-label={`Details of ${t.name}`} title="Details" onClick={() => setSheet({ t, info: true })}><I n="info" size={13} /></button></div></div></div>
      <p className="mt-1.5 line-clamp-2 text-xs leading-4 font-medium">{t.name}{t.pro && <span className="ml-1.5 font-normal text-muted">Pro</span>}</p></li>; })}</ul>{!list.length && <p className="mt-2 text-xs text-muted">{tier === 'saved' && !favs.length ? 'Nothing saved yet. Use the heart on a template.' : cat === RECENT && !used.length ? 'Templates you use show up here.' : 'No template matches.'}</p>}<TemplateSheet t={sheet?.t ?? null} info={sheet?.info} onClose={() => setSheet(null)} onUse={(t) => void use(t)} wait={!!busy} /><Modal open={!!paid} onClose={() => setPaid(null)} title={paid?.name ?? ''}>{paid && <><div className="mx-auto aspect-[4/5] max-h-[46vh] overflow-hidden rounded-md ring-1 ring-black/10 ring-inset" style={{ background: paid.bg }}><img src={preview(paid.id)} alt={`${paid.name}, first screen`} className="block w-full" /></div><p className="mt-4 text-sm leading-6 text-soft">This template is part of Pro. Your email stays open and nothing on it changes.</p><div className="mt-4 flex justify-end gap-2"><button className="btn btn-line" onClick={() => setPaid(null)}>Keep editing</button><a className="btn btn-dark" href="/pricing" target="_blank" rel="noreferrer" onClick={() => setPaid(null)}>See Pro<I n="arrow-up-right" size={13} /></a></div></>}</Modal><Modal open={!!stuck} onClose={() => setStuck(null)} title="The current email is not saved"><Stuck t={stuck} busy={!!busy} onNew={async () => { try { await saveAsNew(); toast('Saved as a new email'); await use(stuck!); } catch (e) { fail(e); } }} onGo={() => void use(stuck!, true)} onNo={() => setStuck(null)} /></Modal></div>;
}
/** Says why a template cannot simply replace the email, and leaves the choice to the person. */
function Stuck({ t, busy, onNew, onGo, onNo }: { t: TemplateMeta | null; busy: boolean; onNew: () => void; onGo: () => void; onNo: () => void }) { const e = ed.use((s) => s.error); if (!t) return null; return <><p className="text-sm leading-6">{e?.message ?? 'The last save did not go through.'}</p><p className="mt-2 text-sm leading-6 text-muted">{t.name} would replace what is on the canvas. You can undo that while this page is open.</p><div className="mt-4 grid gap-2"><button className="btn btn-dark" disabled={busy} onClick={onNew}>Save this one as a new email first</button><button className="btn btn-line" disabled={busy} onClick={onGo}>Replace anyway</button><button className="btn btn-ghost" onClick={onNo}>Cancel</button></div></>; }
/** Brand and style of the whole email, in one place. */
function BrandPanel() {
  const doc = ed.use((s) => s.doc)!, t = doc.theme, logos = allBlocks(doc).filter((b): b is BlockOf<'logo'> => b.type === 'logo'), buttons = allBlocks(doc).filter((b) => b.type === 'button' && b.kind !== 'link').length;
  const each = (type: 'logo' | 'button', p: Record<string, unknown>) => edit((d) => ({ ...d, sections: d.sections.map((s) => ({ ...s, cols: s.cols.map((c) => ({ ...c, blocks: c.blocks.map((b) => (b.type === type && !(b.type === 'button' && b.kind === 'link') ? JSON.parse(JSON.stringify({ ...b, ...p })) : b)) })) })) }));
  return <><Group title="Your kits"><BrandApply /><Link href="/brand" className="text-xs text-muted underline">Edit kits or import from a website</Link></Group><Group title="Design styles"><Looks doc={doc} /></Group>
    <Group title="Colors">{TOKENS.map((k) => <HexRow key={k} label={k === 'paper' ? 'Background' : TOKEN_NAMES[k]} value={t.colors[k]} under={k === 'paper' ? t.colors.canvas : t.colors.paper} onChange={(v) => setTheme({ colors: { ...t.colors, [k]: v } }, `c-${k}`)} />)}</Group>
    <Group title="Typography"><FontRow label="Headings" value={t.heading} onChange={(v) => v && setTheme({ heading: v })} /><FontRow label="Body" value={t.body} onChange={(v) => v && setTheme({ body: v })} /><Num label="Body size" value={t.size} min={12} max={24} onChange={(size) => setTheme({ size }, 'size')} /><Weight value={t.weight ?? 600} onChange={(weight) => setTheme({ weight })} /></Group>
    <Group title="Logo">{logos.length ? <>{logos[0].src && <img src={logos[0].src} alt="Current logo" className="checker max-h-16 max-w-full rounded-md object-contain p-2" />}<ImagePicker label={logos[0].src ? 'Replace logo everywhere' : 'Use a logo image'} onPick={(i) => (logos.length === 1 ? set(logos[0].id, { src: i.src }) : each('logo', { src: i.src }))} /></> : <p className="hint">This email has no logo block. Add one from Add.</p>}</Group>
    <Group title="Buttons"><Num label="Corners" value={t.radius} max={60} onChange={(radius) => setTheme({ radius }, 'radius')} /><div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Style for all buttons">{BUTTONS.map((x) => <button key={x.id} disabled={!buttons} className="btn btn-line !h-8 !px-1 !text-2xs" onClick={() => each('button', { ...x.set, ...('radius' in x.set ? { corners: undefined } : {}) })}>{x.name}</button>)}</div><p className="hint">{buttons ? `A style changes ${buttons === 1 ? 'the button' : `all ${buttons} buttons`}.` : 'This email has no buttons yet.'}</p></Group></>;
}
/** On phones the tools sit in a bar at the bottom and open as a drawer. */
export function useSmall() { const [s, setS] = useState(false); useEffect(() => { const m = matchMedia('(max-width:1023px)'), f = () => setS(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return s; }
