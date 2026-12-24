'use client';
import { useMemo } from 'react';
import { ed, edit, locked, setAll, set, setTheme, setView } from '@/lib/client/email';
import { createStore } from '@/lib/client/store';
import { buttonOf, keepsDark, secBg, secPad, typeOf } from '@/lib/email/look';
import { find, patch } from '@/lib/email/ops';
import { qrOf } from '@/lib/email/qr';
import { offerOf } from '@/lib/email/offer';
import { isStars, reviewsOf } from '@/lib/email/review';
import { itemOf } from '@/lib/email/styles';
import { worksIn } from '@/lib/email/works';
import type { Block, EmailDoc, Section, Typo } from '@/lib/email/schema';
import { I, Switch } from '../ui';
import { HexRow } from './color';
import { FontRow, Num, Paint, Pick, TextRow } from './fields';
import { ImagePicker, swapImage } from './images';
import { Align, Crumbs, LinkRow, Several, Shut, Splits, under, Weight } from './inspector';
import { DesignRow } from './parts';
import { Content, ImageContent, Properties } from './properties';
/* The panel of the new frame: the few settings that people change all the time, then what mail apps do with it, then everything there is. */
const Few = ({ children }: { children: React.ReactNode }) => <section aria-label="Main settings" className="em-main grid gap-2.5 border-b border-line px-4 py-4">{children}</section>;
type Up = (p: Record<string, unknown>) => void;
function BlockMain({ b, doc, ids, phone }: { b: Block; doc: EmailDoc; ids: string[]; phone: boolean }) {
  const t = doc.theme, f = find(doc, b.id)!, on = under(f), up: Up = (p) => setAll(ids, p), y = typeOf(t, b), x = b as Typo, align = <Align value={(phone && b.malign) || b.align || (b.type === 'image' ? 'center' : 'left')} onChange={(v) => up(phone ? { malign: v } : { align: v })} />;
  if (b.type === 'heading' || b.type === 'text') return <Few><FontRow value={x.font ?? ''} inherit={b.type === 'heading' ? 'Same as headings' : 'Same as body'} onChange={(font) => up({ font })} /><Num label={phone ? 'Size, phone' : 'Size'} value={phone ? (y.msize ?? y.size) : y.size} min={8} max={phone ? 200 : 320} onChange={(v) => up(phone ? { msize: v } : { size: v })} /><Weight value={y.weight} onChange={(weight) => up({ weight })} /><Paint label="Color" value={y.color} theme={t} under={on} slot="color" onChange={(color) => up({ color: color || 'ink' })} />{align}</Few>;
  if (b.type === 'button') { const u = buttonOf(t, b), solid = u.kind === 'solid'; return <Few><TextRow label="Label" value={b.label} max={200} onChange={(label) => up({ label })} /><LinkRow value={b.href} onChange={(href) => up({ href })} />{solid ? <Paint label="Fill" value={u.fill} theme={t} under={on} slot="fill" onChange={(fill) => up({ fill: fill || 'accent', grad: undefined })} /> : <Paint label="Color" value={u.color} theme={t} under={on} slot="color" onChange={(color) => up({ color })} />}<Num label="Corners" value={u.radius} max={60} onChange={(radius) => up({ radius, corners: undefined })} />{align}</Few>; }
  if (b.type === 'image') { if (qrOf(b.src) !== null || b.motion || isStars(b)) return <ImageContent b={b} />; return <Few><div data-row>{b.src && <img src={b.src} alt="" className="mb-2 max-h-28 w-full rounded-md border border-line object-contain" />}<ImagePicker label={b.src ? 'Replace image' : 'Choose an image'} current={b} onPick={(i) => up(swapImage(b, i))} /></div><TextRow label="Alt text" area={2} max={400} value={b.alt} onChange={(alt) => up({ alt, altFor: alt ? b.src : undefined })} /><LinkRow value={b.href ?? ''} onChange={(href) => up({ href: href || undefined })} /><Num label="Corners" value={b.radius ?? 0} max={300} onChange={(radius) => up({ radius: radius || undefined, corners: undefined })} />{align}</Few>; }
  if (b.type === 'logo') return <Few><TextRow label="Name" value={b.text} max={80} onChange={(text) => up({ text })} /><div data-row><ImagePicker label={b.src ? 'Change logo image' : 'Use a logo image'} onPick={(i) => up({ src: i.src })} /></div><LinkRow value={b.href ?? ''} onChange={(href) => up({ href: href || undefined })} />{b.src ? <Num label="Width" value={b.w ?? 120} min={20} max={400} onChange={(w) => up({ w })} /> : <Num label="Size" value={y.size} min={8} max={120} onChange={(size) => up({ size })} />}{align}</Few>;
  if (b.type === 'divider') return <Few><Paint label="Color" value={b.color ?? 'line'} theme={t} under={on} slot="color" onChange={(color) => up({ color })} /><Num label="Thickness" value={b.thick ?? 1} min={1} max={24} onChange={(thick) => up({ thick })} /><Pick label="Style" value={b.style ?? 'solid'} options={[['solid', 'Solid'], ['dashed', 'Dash'], ['dotted', 'Dots']]} onChange={(style) => up({ style })} /><Num label="Width" value={b.w ?? 100} min={1} max={100} unit="%" onChange={(w) => up({ w })} /></Few>;
  if (b.type === 'spacer') return <Few><Num label="Height" value={b.h} min={1} max={240} onChange={(h) => up({ h })} /></Few>;
  /* Lists of links, tables, bars, clocks and code are one thing to edit, with an editor of their own. */
  return <Content b={b} doc={doc} under={on} />;
}
function SectionMain({ s, doc, phone }: { s: Section; doc: EmailDoc; phone: boolean }) {
  const up: Up = (p) => set(s.id, p), pad = (phone && s.mpad) || secPad(s);
  const design = !!offerOf(s) || reviewsOf(s) > 0; return <Few>{design && <DesignRow s={s} />}<Paint label="Background" value={secBg(s)} theme={doc.theme} none under="canvas" slot="bg" onChange={(bg) => up({ bg, grad: undefined })} /><Num label="Space above" value={pad[0]} max={200} onChange={(v) => up({ [phone ? 'mpad' : 'pad']: [v, pad[1], pad[2], pad[3]] })} /><Num label="Space below" value={pad[2]} max={200} onChange={(v) => up({ [phone ? 'mpad' : 'pad']: [pad[0], pad[1], v, pad[3]] })} />{!design && <div data-row><Splits s={s} /></div>}{s.cols.length > 1 ? <Pick label="On phones" value={s.stack ?? 'stack'} options={[['stack', 'Stack'], ['reverse', 'Flip'], ['keep', 'Keep']]} onChange={(stack) => up({ stack })} /> : <div data-row><Switch label="Keep my colors in dark mode" checked={keepsDark(doc.theme, s)} onChange={(keep) => up({ keep })} /></div>}</Few>;
}
function ColumnMain({ id, doc }: { id: string; doc: EmailDoc }) {
  const f = find(doc, id)!, c = f.col!, up: Up = (p) => set(id, p), pad = c.pad ?? [0, 0, 0, 0], r = c.radius ?? 0;
  return <Few><Paint label="Background" value={c.bg ?? ''} theme={doc.theme} none under={secBg(f.section)} slot="bg" onChange={(bg) => up({ bg: bg || undefined, grad: undefined })} /><Num label="Padding" value={Math.max(...pad)} max={120} onChange={(v) => up({ pad: [v, v, v, v] })} /><Num label="Corners" value={r} max={80} onChange={(radius) => up({ radius: radius || undefined, corners: undefined })} /><Pick label="Vertical" value={c.valign ?? 'top'} options={[['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']]} onChange={(valign) => edit((d) => patch(d, id, { valign }))} /></Few>;
}
function EmailMain({ doc }: { doc: EmailDoc }) {
  const top = (p: Partial<EmailDoc>, k: string) => edit((d) => ({ ...d, ...p }), { key: k }), who = (p: Partial<EmailDoc['sender']>) => top({ sender: { ...doc.sender, ...p } }, `sender${Object.keys(p)}`), mail = (v: string) => (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'That is not an email address');
  return <Few><TextRow label="Subject" area={2} max={300} value={doc.subject} placeholder="What the reader sees first" onChange={(v) => top({ subject: v.replace(/\n/g, ' ') }, 'subject')} /><TextRow label="Preheader" area={2} max={300} value={doc.preheader} placeholder="The line after the subject" onChange={(v) => top({ preheader: v.replace(/\n/g, ' ') }, 'preheader')} /><TextRow label="From name" value={doc.sender.name} max={80} onChange={(name) => who({ name })} /><TextRow label="From address" value={doc.sender.email} max={200} check={mail} placeholder="you@yourdomain.com" onChange={(email) => who({ email })} /><HexRow label="Background" value={doc.theme.colors.paper} under={doc.theme.colors.canvas} onChange={(paper) => setTheme({ colors: { ...doc.theme.colors, paper } }, 'c-paper')} /></Few>;
}
/** One line for each app. A line that differs opens and says how. */
function WorksIn({ doc, id }: { doc: EmailDoc; id?: string }) {
  const l = useMemo(() => worksIn(doc, id), [doc, id]);
  return <section aria-label="Works in" className="border-b border-line px-4 py-3"><h3 className="mb-1 text-xs font-semibold">Works in</h3><ul>{l.map((a) => <li key={a.id}>{a.ok ? <p className="flex min-h-8 items-center gap-2 text-xs"><span className="text-ok-deep"><I n="circle-check" size={14} /></span><span className="flex-1">{a.name}</span><span className="text-muted">Looks the same</span></p> : <details className="group"><summary className="flex min-h-8 list-none items-center gap-2 rounded-md text-xs [&::-webkit-details-marker]:hidden"><span className="text-warn"><I n="alert-triangle" size={14} /></span><span className="flex-1">{a.name}</span><span className="text-muted">{a.lines.length === 1 ? '1 difference' : `${a.lines.length} differences`}</span><span className="text-muted transition-transform duration-150 group-open:rotate-180"><I n="chevron-down" size={12} /></span></summary><ul className="mb-2 ml-[22px] grid gap-1.5">{a.lines.map((x) => <li key={x.what + x.note} className="text-xs"><span className="font-medium">{x.what}</span>{x.note && <span className="block text-2xs text-muted">{x.note}</span>}</li>)}</ul></details>}</li>)}</ul></section>;
}
/** Stays open while a person goes from layer to layer, and starts closed. */
const more = createStore({ open: false });
export function MainPanel() {
  const doc = ed.use((s) => s.doc)!, sel0 = ed.use((s) => s.sel), phone = ed.use((s) => s.view === 'm'), open = more.use((s) => s.open), sel = useMemo(() => sel0.filter((i) => itemOf(doc, i)), [sel0, doc]), f = sel.length ? find(doc, sel[0]) : null, many = sel.length > 1, shut = !!f && !many && locked(doc, sel[0]), same = many && !!f?.block && sel.every((i) => find(doc, i)?.block?.type === f.block!.type);
  return <><div className="sticky top-0 z-10 border-b border-line bg-canvas">{f && !many ? <Crumbs f={f} /> : !f && <div className="flex h-9 items-center px-4 text-xs font-semibold">Email</div>}{phone && <p className="flex items-center gap-2 bg-accent-soft px-4 py-1.5 text-2xs"><I n="smartphone" size={12} /><span className="flex-1">Size, alignment and padding change phones only.</span><button className="rounded underline" onClick={() => setView('d')}>Desktop</button></p>}</div>
    {many && <Several n={sel.length} />}{f && !many && <Shut f={f} />}
    <div key={sel.join() || 'email'} inert={shut || undefined} className={shut ? 'opacity-50' : ''}>{!f ? <EmailMain doc={doc} /> : f.block && (!many || same) ? <BlockMain b={f.block} doc={doc} ids={sel} phone={phone} /> : many ? null : f.block ? null : f.col ? <ColumnMain id={f.col.id} doc={doc} /> : <SectionMain s={f.section} doc={doc} phone={phone} />}</div>
    {!many && <WorksIn doc={doc} id={sel[0]} />}
    <details open={open || many} className="group/adv" onToggle={(e) => { const o = e.currentTarget.open; if (!many && o !== more.get().open) more.set({ open: o }); }}><summary className="flex h-11 list-none items-center gap-2 border-b border-line px-4 text-xs font-semibold hover:bg-subtle [&::-webkit-details-marker]:hidden"><span className="flex-1">Advanced</span><span className="font-normal text-muted">Every setting</span><span className="text-muted transition-transform duration-150 group-open/adv:rotate-180"><I n="chevron-down" size={13} /></span></summary>{(open || many) && <Properties doc={doc} bare />}</details></>;
}
