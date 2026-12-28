'use client';
import type { Right } from '@/lib/share';
import { createStore } from './store';
import { api, ApiError, app, fail, toast } from './app';
import { load } from './email-data';
import { usedTemplate } from './email-library';
import { dropWork, keepWork, listWork, type Work } from './recovery';
import { applyBrand } from '@/lib/email/brand';
import * as ops from '@/lib/email/ops';
import { groundOf, secBg } from '@/lib/email/look';
import { luma, type Block, type EmailDoc, type Section, type Theme } from '@/lib/email/schema';
import type { Place } from '@/lib/email/ops';
import { readable } from '@/lib/email/presets';
import { copyLook, itemOf, pasteLook, patchAll, unlinkColors, type Copied } from '@/lib/email/styles';
import { group, moveColumn, moveSections, ownGroup, placeOf, sectionsOf, settle as regrouped, shift, type Dir } from '@/lib/email/arrange';
import { held } from './hold';
import { edits } from '@/lib/teams';
import { changedSections, merge } from '@/lib/email/merge';
export interface DesignMeta { id: string; name: string; kind: 'design' | 'template'; collection: string; templateId: string | null; shareToken: string | null; subject: string; updatedAt: string; createdAt: string; local?: boolean; /** Not saved anywhere yet. */ fresh?: boolean; deletedAt?: string; archivedAt?: string | null; /** What this person may do with an email of somebody else, and whose it is. */ access?: Right; owner?: string; /** Others can change it too. */ together?: boolean; /** Shared with people by address. */ people?: boolean }
export interface Design extends DesignMeta { doc: EmailDoc; rev: number }
export type Drop = { place: Place | { in: string; at: number }; x: number; y: number; w: number; /** A line that stands upright, between two columns. */ h?: number; box?: boolean } | null;
export type Payload = { ids?: string[]; make?: () => Block[] | Section[]; label: string; sections: boolean; /** A column, which goes to the place of another one. */ column?: boolean };
/** The picker that adds things. `at` is where a small menu opens first, `tab` is the open dialog. */
export interface Picker { place: Place; at?: { x: number; y: number }; tab?: 'layouts' | 'designs' | 'blocks' | 'saved'; swap?: string }
/** How this person likes the editor. Kept in the browser. */
export const ui = createStore({ leftW: 272, rightW: 296, leftOpen: true, rightOpen: true, /** Saved blocks are added as linked copies. */ follow: true, /** Desktop and phone side by side, where there is room. */ dual: true, /** Blocks added lately, newest first. */ recent: [] as string[], /** Groups of the inspector that this person opened or closed. */ groups: {} as Record<string, boolean> }, { key: 'gr8r.email.workspace', keys: ['dual', 'recent', 'groups', 'leftW', 'rightW', 'leftOpen', 'rightOpen', 'follow'] });
export const remember = (id: string) => ui.set((s) => ({ recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 6) }));
export const setView = (view: 'd' | 't' | 'm') => ed.set({ view, mobile: view === 'm' });
/** Opens a panel. Where there is room for one only, the other one makes way. */
export const showSide = (k: 'left' | 'right') => { ui.set(k === 'left' ? { leftOpen: true } : { rightOpen: true }); if (ed.get().slim !== k) ed.set({ slim: k }); };
/** Hands a request to the assistant. It answers with a version to compare, and changes nothing by itself. */
export const askAi = (ask: string) => { ed.set({ ask, right: 'ai', small: 'right' }); showSide('right'); };
/** A locked layer, or anything inside a locked section, cannot be moved, edited or deleted on the canvas. */
export const locked = (d: EmailDoc, id: string) => { const f = ops.find(d, id); return !!f && !!(f.section.lock || f.col?.lock || f.block?.lock); };
const free = (l: string[]) => { const d = ed.get().doc, ok = d ? l.filter((i) => !locked(d, i)) : []; if (ok.length < l.length) toast(ok.length ? 'Locked layers were left alone.' : 'That layer is locked. Unlock it in Layers first.', 'plain'); return ok; };
interface Shot { doc: EmailDoc; sel: string[] }
/** Everything the editor needs. Only the panels read from it, so typing never re-renders the page around the editor. */
export const ed = createStore({
  design: null as Design | null, doc: null as EmailDoc | null, sel: [] as string[], fresh: [] as string[], past: [] as Shot[], future: [] as Shot[], status: 'saved' as 'saved' | 'dirty' | 'saving' | 'error' | 'local' | 'new', error: null as SaveError | null, found: null as Work | null,
  view: 'd' as 'd' | 't' | 'm', mobile: false, dark: false, /** Whose dark mode the canvas shows. */ darkAs: 'apple' as 'apple' | 'gmail', /** Send was pressed, so open checks are no longer a quiet note. */ asked: false, hand: false, zoom: 1, left: 'blocks' as 'templates' | 'blocks' | 'layers' | 'assets' | 'brand', right: 'design' as 'design' | 'ai' | 'comments', hover: '', picker: null as Picker | null, small: 'canvas' as 'canvas' | 'left' | 'right', drag: null as Payload | null, drop: null as Drop, menu: null as { x: number; y: number; id: string } | null, /** The layer whose name is being typed in Layers. */ naming: '', /** A request for the assistant from a button next to a field. */ ask: '', /** Between 1024 and 1200 px only one panel fits beside the canvas. This is the one that shows. */ slim: 'left' as 'left' | 'right', /** A style is waiting to be pasted. */ copied: false, /** Effects are being drawn as pictures for the email. */ drawing: false,
});
export interface Here { id: string; name: string; node: string }
/** Who else in the team has this email open, and in which section they are. */
export const live = createStore({ people: [] as Here[] });
export const readOnly = () => { const t = app.get().user?.team, a = ed.get().design?.access; return a ? a !== 'edit' : !!t && !edits(t.role); };
/** Others can change the open email at the same time: a team, or people who were invited. */
export const shared = () => !!app.get().user?.team || !!ed.get().design?.together;
/** Why this change cannot be made: the role only reads, or somebody else is in that section. */
function barred(was: EmailDoc, now: EmailDoc): string { if (!shared() || ed.get().design?.local) return ''; if (readOnly()) return 'You can read and comment here. Ask the owner if you should edit.'; const l = live.get().people.filter((p) => p.node); if (!l.length) return ''; const c = changedSections(was, now), h = l.find((p) => c.includes(p.node)); return h ? `${h.name} is working on this section.` : ''; }
let key = '', at = 0;
/** One change. Edits with the same key inside 900 ms become one undo step, so undo walks back by thought and not by letter. */
export function commit(doc: EmailDoc, o: { key?: string; sel?: string[]; fresh?: string[] } = {}) {
  const s = ed.get(); if (!s.doc || doc === s.doc) return; const no = barred(s.doc, doc); if (no) { toast(no, 'plain'); return; } const now = Date.now(), same = !!o.key && o.key === key && (now - at < 900 || held.on); key = o.key ?? ''; at = now;
  ed.set({ doc, sel: o.sel ?? s.sel, fresh: o.fresh ?? [], past: same ? s.past : [...s.past.slice(-99), { doc: s.doc, sel: s.sel }], future: [], status: 'dirty' }); later();
}
export const edit = (f: (d: EmailDoc) => EmailDoc, o?: Parameters<typeof commit>[1]) => { const d = ed.get().doc; if (!d) return; try { commit(f(d), o); } catch (e) { fail(e); } };
/** Ends the current typing step, so formatting is undone on its own. */
export const endStep = () => { key = ''; };
export function undo() { const s = ed.get(), p = s.past.at(-1); if (!p || !s.doc) return; const no = barred(s.doc, p.doc); if (no) { toast(no, 'plain'); return; } key = ''; ed.set({ doc: p.doc, sel: p.sel.filter((i) => ops.find(p.doc, i)), fresh: [], past: s.past.slice(0, -1), future: [{ doc: s.doc, sel: s.sel }, ...s.future], status: 'dirty' }); later(); }
export function redo() { const s = ed.get(), n = s.future[0]; if (!n || !s.doc) return; const no = barred(s.doc, n.doc); if (no) { toast(no, 'plain'); return; } key = ''; ed.set({ doc: n.doc, sel: n.sel, fresh: [], past: [...s.past, { doc: s.doc, sel: s.sel }], future: s.future.slice(1), status: 'dirty' }); later(); }
export const select = (id: string | null, add = false) => { if (id && ed.get().slim === 'left' && ed.get().left !== 'layers' && !ed.get().drag) ed.set({ slim: 'right' }); ed.set((s) => { if (!id) return s.sel.length ? { sel: [] } : {}; if (add) return { sel: s.sel.includes(id) ? s.sel.filter((x) => x !== id) : [...s.sel, id] }; return s.sel.length === 1 && s.sel[0] === id ? {} : { sel: [id] }; }); };
export const set = (id: string, p: Record<string, unknown>, k = Object.keys(p).join()) => edit((d) => { const it = itemOf(d, id); return ops.patch(d, id, it ? unlinkColors(it, p) : p); }, { key: `${id}:${k}` });
/** One change on every selected item that has the property. It is one undo step. */
export const setAll = (ids: string[], p: Record<string, unknown>, k = Object.keys(p).join()) => (ids.length === 1 ? set(ids[0], p, k) : edit((d) => patchAll(d, ids, p), { key: `${ids.join()}:${k}` }));
/** A change that a person did not make, such as the address of a finished picture. It is saved, and undo skips it. */
export const quiet = (f: (d: EmailDoc) => EmailDoc) => { const d = ed.get().doc; if (!d) return; const n = f(d); if (n === d) return; ed.set({ doc: n, status: ed.get().design?.local ? ed.get().status : 'dirty' }); later(); };
const STYLE = 'gr8r.style';
export const copiedStyle = (): Copied | null => { try { return JSON.parse(sessionStorage.getItem(STYLE) ?? 'null'); } catch { return null; } };
export function copyStyle() { const { sel, doc } = ed.get(), it = doc && sel.length === 1 ? itemOf(doc, sel[0]) : null; if (!it) return; try { sessionStorage.setItem(STYLE, JSON.stringify(copyLook(it))); ed.set({ copied: true }); toast('Style copied', 'plain'); } catch { toast('This browser blocks the clipboard for styles.', 'bad'); } }
export function pasteStyle() { const c = copiedStyle(), l = free(ed.get().sel); if (!c) { toast('Copy a style first.', 'plain'); return; } if (l.length) edit((d) => pasteLook(d, l, c)); }
export const setTheme = (p: Partial<Theme>, k = 'theme') => edit((d) => ops.patchTheme(d, p), { key: k });
/** Where a new item goes when it is added with a click: after the selection, or at the end. */
function here(d: EmailDoc, sections: boolean): Place { const f = ed.get().sel[0] ? ops.find(d, ed.get().sel[0]) : null; if (!f || (f.section.lock && !sections)) return { section: f ? f.si + 1 : d.sections.length }; if (sections) return { section: f.si + 1 }; return f.block ? { col: f.col!.id, at: f.bi! + 1 } : { col: (f.col ?? f.section.cols[0]).id, at: (f.col ?? f.section.cols[0]).blocks.length }; }
/** The check mark has a dark and a light file. A new one gets the file that can be seen where it lands. */
const suit = <T extends Block[] | Section[]>(l: T, d: EmailDoc, to: Place): T => { const at = 'col' in to ? ops.find(d, to.col) : null, fix = (b: Block, under: string): Block => (b.type === 'image' && /\/icon-check(-dark|-light)?\.png$/.test(b.src) ? { ...b, src: `/email/art/icon-check-${luma(groundOf(d.theme, under as never)) < .3 ? 'light' : 'dark'}.png` } : b); return (l as (Block | Section)[]).map((x) => ('cols' in x ? { ...x, cols: x.cols.map((c) => ({ ...c, blocks: c.blocks.map((b) => fix(b, c.bg || secBg(x) || 'canvas')) })) } : fix(x, at?.col?.bg || (at ? secBg(at.section) : 'paper') || 'canvas'))) as T; };
export function add(items0: Block[] | Section[], to0?: Place) { const d = ed.get().doc; if (!d || !items0.length) return; const secs = 'cols' in items0[0], to = to0 ?? here(d, secs), items1 = suit(readable(items0, d.theme), d, to), items = secs ? ownGroup(items1 as Section[]) : items1; const ids = items.map((i) => i.id); edit((x) => { const r = ops.insert(x, items, to); return secs ? { ...r, sections: regrouped(r.sections, ids) } : r; }, { sel: [ids[0]], fresh: ids }); if (ed.get().right !== 'design') ed.set({ right: 'design' }); requestAnimationFrame(() => document.querySelector(`[data-node="${ids[0]}"]`)?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); }
export const removeSel = () => { const l = free(ed.get().sel); if (l.length) edit((d) => l.reduce((x, i) => (ops.find(x, i) ? ops.remove(x, i) : x), d), { sel: [] }); };
export const duplicateSel = () => { const l = ed.get().sel, d = ed.get().doc; if (!l.length || !d) return; const at = l.length > 1 ? sectionsOf(d, l) : null; if (at) { const copies = ownGroup(at.map((i) => ops.freshSection(d.sections[i]))), ids = copies.map((x) => x.id), r = ops.insert(d, copies, { section: at.at(-1)! + 1 }); commit({ ...r, sections: regrouped(r.sections, ids) }, { sel: ids, fresh: ids }); return; } let doc = d; const out: string[] = []; for (const i of l) { const r = ops.duplicate(doc, i); doc = r.doc; out.push(r.id); } commit(doc, { sel: out, fresh: out }); };
/** What a screen reader hears after something moved. */
export const voice = createStore({ text: '' });
export const say = (text: string) => voice.set((v) => ({ text: v.text === text ? `${text}\u00a0` : text }));
/** Runs a change and lets everything of one kind glide from its old place to its new one. Places count from the top of the email, so scrolling is no move. */
function glide(kind: string, run: () => void) {
  const spots = () => { const m = new Map<string, { el: HTMLElement; x: number; y: number }>(); document.querySelectorAll<HTMLElement>('.em-page[data-live]').forEach((p, i) => { const o = p.getBoundingClientRect(); p.querySelectorAll<HTMLElement>(`[data-kind="${kind}"]`).forEach((el) => { const r = el.getBoundingClientRect(); m.set(`${i}:${el.dataset.node}`, { el, x: r.left - o.left, y: r.top - o.top }); }); }); return m; };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { run(); return; } const was = spots(); run();
  requestAnimationFrame(() => { const z = ed.get().zoom; spots().forEach((n, k) => { const o = was.get(k); if (!o) return; const dx = (o.x - n.x) / z, dy = (o.y - n.y) / z; if (Math.abs(dx) + Math.abs(dy) > 1) n.el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2, .8, .2, 1)' }); }); });
}
/** Keeps an item in view, with room for the toolbar over it. */
export const follow = (id: string) => requestAnimationFrame(() => document.querySelector(`#em-page [data-node="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
/** Moves the selection one place, or with `end` to the first or last one. One undo step, and the view follows. False when there is nothing that can move this way. */
export function moveSel(dir: Dir, end = false): boolean {
  const d = ed.get().doc, l0 = ed.get().sel; if (!d || !l0.length) return false; const f = ops.find(d, l0[0]); if (!f || (/left|right/.test(dir) ? !f.col : !!f.col && !f.block)) return false; const l = free(l0); if (!l.length) return true;
  glide(f.block ? 'block' : f.col ? 'column' : 'section', () => { endStep(); edit((x) => shift(x, l, dir, end), { sel: l }); endStep(); }); const now = ed.get().doc!; say(now === d ? `Already ${/up|left/.test(dir) ? 'first' : 'last'}` : placeOf(now, l)); if (now !== d) follow(l[/up|left/.test(dir) ? 0 : l.length - 1]); return true;
}
/** Selects the next or the previous item of the same kind. False at the end, where the Tab key goes on to the page around the email. */
export function stepSel(by: 1 | -1): boolean {
  const d = ed.get().doc, id = ed.get().sel.at(-1); if (!d || !id) return false; const f = ops.find(d, id); if (!f) return false; const l = f.block ? d.sections.flatMap((s) => s.cols.flatMap((c) => c.blocks.map((b) => b.id))) : f.col ? d.sections.flatMap((s) => (s.cols.length > 1 ? s.cols.map((c) => c.id) : [])) : d.sections.map((s) => s.id), n = l[l.indexOf(id) + by]; if (!n) return false; ed.set({ sel: [n] }); follow(n); return true;
}
/** Sections of the selection become one group in Layers. With `off` they leave their groups. */
export function groupSel(off = false) {
  const d = ed.get().doc, l = free(ed.get().sel); if (!d || !l.length) return; const secs = [...new Set(l.map((i) => ops.find(d, i)!.section.id))]; if (off) { edit((x) => ({ ...x, sections: x.sections.map((s) => { if (!secs.includes(s.id) || !s.group) return s; const { group: _, ...rest } = s; return rest; }) })); return; }
  const r = group(d, secs, `Group ${new Set(d.sections.flatMap((s) => (s.group ? [s.group.id] : []))).size + 1}`); if (r) { commit(r.doc, { sel: secs }); ed.set({ naming: r.id, left: 'layers' }); showSide('left'); }
}
const CLIP = 'gr8r-email:';
export function copySel(cut = false) { const { sel, doc } = ed.get(); if (!doc || !sel.length) return false; const f = sel.map((i) => ops.find(doc, i)!).filter(Boolean), blocks = f.filter((x) => x.block).map((x) => x.block!), secs = f.filter((x) => !x.block).map((x) => x.section), text = CLIP + JSON.stringify(blocks.length ? blocks : secs); navigator.clipboard?.writeText(text).catch(() => {}); try { sessionStorage.setItem('gr8r.clip', text); } catch { /* private mode */ } if (cut) removeSel(); else toast(sel.length > 1 ? `${sel.length} items copied` : 'Copied', 'plain'); return true; }
export function pasteText(t: string) { if (!t.startsWith(CLIP)) return false; try { const l = JSON.parse(t.slice(CLIP.length)) as (Block | Section)[], sec = 'cols' in l[0], doc = ops.parseDoc({ ...ed.get().doc!, sections: sec ? (l as Section[]).map(ops.freshSection) : [ops.wrap((l as Block[]).map(ops.freshBlock))] }); add(sec ? doc.sections : doc.sections[0].cols[0].blocks); return true; } catch (e) { fail(e); return true; } }
export const pasteStored = () => { try { const t = sessionStorage.getItem('gr8r.clip'); if (t) pasteText(t); } catch { /* private mode */ } };

/* Saving. Signed in people save to their account. Everyone else keeps drafts in this browser until they sign in. */
const LOCAL = 'gr8r.email.drafts';
export const drafts = (): Design[] => { try { return JSON.parse(localStorage.getItem(LOCAL) ?? '[]'); } catch { return []; } };
export const putDraft = (d: Design) => { const l = [{ ...d, updatedAt: new Date().toISOString(), subject: d.doc.subject, local: true }, ...drafts().filter((x) => x.id !== d.id)]; try { localStorage.setItem(LOCAL, JSON.stringify(l.slice(0, 30))); return true; } catch { return false; } };
/** Drafts of this browser that were deleted. They wait here for 30 days, like the emails of an account. */
const BIN = 'gr8r.email.trash', keepBin = (l: Design[]) => { try { localStorage.setItem(BIN, JSON.stringify(l.slice(0, 20))); } catch { /* no room */ } };
export const binned = (): Design[] => { try { const l = (JSON.parse(localStorage.getItem(BIN) ?? '[]') as Design[]).filter((d) => Date.now() - +new Date(d.deletedAt ?? 0) < 30 * 864e5); return l; } catch { return []; } };
export const binDraft = (id: string) => { const d = drafts().find((x) => x.id === id); if (d) keepBin([{ ...d, deletedAt: new Date().toISOString() }, ...binned().filter((x) => x.id !== id)]); dropDraft(id); };
export const unbinDraft = (id: string) => { const d = binned().find((x) => x.id === id); if (d && putDraft({ ...d, deletedAt: undefined })) emptyBin(id); };
export const emptyBin = (id: string) => keepBin(binned().filter((x) => x.id !== id));
export const dropDraft = (id: string) => { try { localStorage.setItem(LOCAL, JSON.stringify(drafts().filter((x) => x.id !== id))); } catch { /* nothing stored */ } };
let timer: ReturnType<typeof setTimeout> | undefined, keeping: ReturnType<typeof setTimeout> | undefined, running: Promise<boolean> | null = null, wait = 4000, again = false;
/** Why a save failed, and whether trying again can help. */
export interface SaveError { code: string; message: string; /** The email is gone, or belongs to another account, so this address can never take the changes. */ gone: boolean; /** The copy in this browser. */ kept: boolean }
const SAY: Record<string, string> = { offline: 'You are offline. The changes are kept in this browser and go out when the connection is back.', missing: 'This email no longer exists on the server. Nothing you see here is lost: save it as a new email.', conflict: 'This email was changed in another tab or by someone else. Save yours as a new email, or load the other version.', signin: 'You are signed out. Sign in again in another tab, then press Retry.', storage: 'The server cannot store emails right now.' };
/** Writes the current state into this browser. It runs shortly after every change and does not depend on the server. */
export async function keep(why?: string): Promise<boolean> { clearTimeout(keeping); keeping = undefined; const s = ed.get(), d = s.design; if (!d || !s.doc || d.local) return true; const ok = await keepWork({ id: d.id, name: d.name, doc: s.doc, rev: d.rev, at: Date.now(), user: app.get().user?.id ?? null, why }); if (ed.get().error && ed.get().error!.kept !== ok) ed.set((x) => ({ error: x.error && { ...x.error, kept: ok } })); return ok; }
/** After the server has confirmed a save. A database keeps it, so the copy here can go. A test server without one can forget, so there the copy stays. */
export async function settle(d: { id: string; name: string; rev: number }, doc: EmailDoc): Promise<boolean> { if (!app.get().temporary) { void dropWork(d.id); return true; } return keepWork({ id: d.id, name: d.name, doc, rev: d.rev, saved: d.rev, at: Date.now(), user: app.get().user?.id ?? null }); }
/** Work that is only in this browser: changes that never arrived, and emails that the server had and lost. What the person deleted is neither. */
export async function onlyHere(user: string | null): Promise<Work[]> {
  const l = (await listWork(user)).filter((w) => w.doc.sections.length), kept = l.filter((w) => w.saved !== undefined); if (!kept.length) return l; if (!user) return l.filter((w) => w.saved === undefined);
  try { const [a, b] = await Promise.all([api<{ designs: DesignMeta[] }>('email/designs'), api<{ designs: DesignMeta[] }>('email/designs?trash')]), there = new Set([...a.designs, ...b.designs].map((d) => d.id)); return l.filter((w) => w.saved === undefined || !there.has(w.id)); } catch { return l.filter((w) => w.saved === undefined); }
}
function later() { clearTimeout(timer); clearTimeout(keeping); keeping = setTimeout(() => void keep(), 250); if (ed.get().error?.gone) { ed.set({ status: 'error' }); return; } timer = setTimeout(() => void saveNow(), 1200); }
/** Saves now. "Saved" only shows after the server has answered that the database took it. */
export async function saveNow(label?: string): Promise<boolean> {
  clearTimeout(timer); while (running) await running; const s = ed.get(), d = s.design, doc = s.doc; if (!d || !doc) return true; if (s.status === 'saved' && !label) return true; if (d.fresh && s.status === 'new' && !label) return true;
  const run = (async () => {
    if (d.local) { const now = { ...d, fresh: undefined, doc }, ok = putDraft(now); if (ok && d.fresh) history.replaceState(null, '', `/editor/${d.id}`); ed.set({ status: ok ? 'local' : 'error', design: now, error: ok ? null : { code: 'full', message: 'This browser has no room left for drafts. Sign in to keep your work, or export it.', gone: false, kept: false } }); return ok; }
    ed.set({ status: 'saving' });
    try {
      const r = d.fresh ? (await api<{ design: Design }>('email/designs', 'POST', { name: d.name, doc })).design : await api<{ rev: number; updatedAt: string }>(`email/designs/${d.id}`, 'PATCH', { name: d.name, doc, rev: ed.get().design!.rev, label });
      if (!Number.isInteger(r?.rev)) throw new ApiError(502, 'The server did not confirm the save.', 'unconfirmed'); const id = d.fresh ? (r as Design).id : d.id, before = d.id; wait = 4000;
      const kept = ed.get().doc !== doc || (await settle({ id, name: d.name, rev: r.rev }, doc)); /* Without a database and without a copy here, nothing is safe, and it must not say so. */
      ed.set((x) => ({ design: x.design?.id === before ? { ...x.design, id, fresh: undefined, doc, rev: r.rev, updatedAt: r.updatedAt, ...(d.fresh ? { createdAt: (r as Design).createdAt } : {}) } : x.design, status: x.doc === doc && x.design?.name === d.name ? 'saved' : 'dirty', error: null }));
      if (d.fresh) { history.replaceState(null, '', `/editor/${id}`); if (before !== id) void dropWork(before); dispatchEvent(new CustomEvent('em-created', { detail: { from: before, to: id } })); } if (ed.get().status === 'dirty') later(); else { clearTimeout(keeping); if (!kept) { ed.set({ status: 'error', error: { code: 'full', message: 'This test site has no database, and this browser does not allow a copy.', gone: false, kept: false } }); return false; } } return true;
    } catch (e) {
      const x = e instanceof ApiError ? e : new ApiError(0, (e as Error).message, 'error'); /* In a team two people save the same email all the time. Different sections are put together, and only a real clash is shown. */ if (x.code === 'conflict' && (shared() || (await api<{ design: Design }>(`email/designs/${d.id}`).then((r) => !!r.design.together, () => false))) && (await pullTeam().catch(() => false))) { ed.set({ status: 'dirty', error: null }); timer = setTimeout(() => void saveNow(label), 60); return true; } if (x.code === 'held') { ed.set({ status: 'error', error: { code: 'held', message: x.message, gone: false, kept: true } }); await keep(); timer = setTimeout(() => void saveNow(), 5000); return false; } const gone = x.code === 'missing' || x.code === 'conflict'; /* A test server that started again has lost this email. The browser still has all of it, so it is made again. */ if (x.code === 'missing' && app.get().temporary && !again) { again = true; try { await saveAsNew(); return true; } catch { /* the banner explains it */ } finally { again = false; } } ed.set({ status: 'error', error: { code: x.code, message: SAY[x.code] ?? x.message, gone, kept: true } }); await keep(x.code);
      if (!gone && (x.status === 0 || x.status === 429 || x.status >= 500)) { timer = setTimeout(() => void saveNow(), wait); wait = Math.min(60_000, wait * 2); } return false;
    }
  })(); running = run; try { return await run; } finally { running = null; }
}
if (typeof window !== 'undefined') { addEventListener('pagehide', () => { if (keeping) void keep(); }); addEventListener('online', () => { if (ed.get().status === 'error' && !ed.get().error?.gone) void saveNow(); }); }
/** Puts what is on the canvas into a new email and carries on there. The way out when the old one cannot be saved. */
export async function saveAsNew(w?: { name: string; doc: EmailDoc; id: string }): Promise<string> { const s = ed.get(), from = w ?? { name: s.design!.name, doc: s.doc!, id: s.design!.id }; const { design } = await api<{ design: Design }>('email/designs', 'POST', { name: w ? from.name : `${from.name}${s.error?.code === 'conflict' ? ' copy' : ''}`.slice(0, 120), doc: from.doc }); if (!design?.id) throw new Error('The server did not confirm the new email.'); await dropWork(from.id); await settle(design, from.doc); if (!w) { ed.set({ design: { ...design, doc: from.doc }, status: ed.get().doc === from.doc ? 'saved' : 'dirty', error: null }); history.replaceState(null, '', `/editor/${design.id}`); if (ed.get().status === 'dirty') later(); } return design.id; }
/** Takes in what others in the team saved. Undo keeps to one's own steps: each step is put on top of the new state, and a step that no longer fits goes. False when both changed the same thing. */
export async function pullTeam(): Promise<boolean> {
  const s = ed.get(), d = s.design; if (!d || d.local || d.fresh || !s.doc) return true; const { design } = await api<{ design: Design }>(`email/designs/${d.id}`), now = ed.get(); if (now.design?.id !== d.id || !now.doc) return true; if (design.rev === now.design.rev) return true;
  const base = now.design.doc, doc = merge(base, now.doc, design.doc); if (!doc) return false; const over = (l: Shot[]) => l.flatMap((p) => { const x = merge(base, p.doc, design.doc); return x ? [{ doc: x, sel: p.sel }] : []; });
  key = ''; ed.set({ design: { ...design, name: now.status === 'saved' ? design.name : now.design.name }, doc, past: over(now.past), future: over(now.future), sel: now.sel.filter((i) => ops.find(doc, i)), status: doc === design.doc || now.status === 'saved' ? 'saved' : 'dirty' }); if (ed.get().status === 'dirty') later(); return true;
}
/** Drops the local version and shows what the server has. */
export async function loadServer() { const d = ed.get().design!; const { design } = await api<{ design: Design }>(`email/designs/${d.id}`); await dropWork(d.id); await settle(design, design.doc); openDesign(design); }
/** Sends the linked copy in this email back to its saved block, and from there into every other linked email. */
export async function updateBlock(id: string): Promise<number> {
  if (!(await saveNow())) throw new Error('Save this email first. See the message at the top.'); const s = ed.get(), all = s.doc!.sections, at = all.findIndex((x) => x.id === id), link = all[at]?.link; if (!link) return 0; let from = at; while (from > 0 && all[from - 1].link?.id === link.id && all[from - 1].link!.at < all[from].link!.at) from--; const run: Section[] = []; for (let i = from, p = -1; i < all.length && all[i].link?.id === link.id && all[i].link!.at > p; i++) { run.push(all[i]); p = all[i].link!.at; }
  const r = await api<{ changed: number }>('email/blocks', 'PATCH', { id: link.id, sections: run.map(({ link: _, ...x }) => x) }); const { design } = await api<{ design: Design }>(`email/designs/${s.design!.id}`); const sel = ed.get().sel; openDesign(design); ed.set({ sel: sel.filter((i) => ops.find(design.doc, i)), left: ed.get().left }); void load('blocks', true); return r.changed;
}
export const rename = (name: string) => { ed.set((s) => ({ design: s.design && { ...s.design, name }, status: 'dirty' })); later(); };
export function openDesign(d: Design) { key = ''; clearTimeout(timer); clearTimeout(keeping); ed.set({ design: d, doc: d.doc, sel: [], fresh: [], past: [], future: [], hover: '', hand: false, picker: null, error: null, found: null, naming: '', ask: '', ...(d.doc.sections.length ? {} : { left: 'templates' as const }), asked: false, status: d.fresh ? 'new' : d.local ? 'local' : 'saved', drag: null, drop: null, menu: null }); }
/** Brings back changes that never reached the server. The step before it stays in undo. */
export function restoreWork() { const w = ed.get().found; if (!w) return; key = ''; ed.set({ found: null }); commit(w.doc, { sel: [] }); if (w.name !== ed.get().design?.name) rename(w.name); }
export async function discardWork() { const w = ed.get().found; if (!w) return; ed.set({ found: null }); await dropWork(w.id); }
const localId = () => `local-${Math.random().toString(36).slice(2, 10)}`;
/** An empty email that exists only on this screen. The record is made with the first change, so looking around leaves nothing behind. */
export async function freshDesign(): Promise<Design> { const user = app.get().user, now = new Date().toISOString(); let doc = ops.blankDoc(); if (user) { const { brands } = await api<{ brands: { active: boolean; data: Parameters<typeof applyBrand>[1] & { apply?: boolean } }[] }>('email/brands').catch(() => ({ brands: [] })), kit = brands.find((b) => b.active)?.data; if (kit?.apply) doc = applyBrand(doc, kit); } return { id: user ? 'new' : localId(), name: 'Untitled email', kind: 'design', collection: '', templateId: null, shareToken: null, subject: '', createdAt: now, updatedAt: now, rev: 1, fresh: true, local: user ? undefined : true, doc }; }
/** Creates a design and returns its address. Signed out visitors get a local draft. */
export async function create(o: { name?: string; doc?: EmailDoc; template?: string; collection?: string }): Promise<string> {
  if (!o.doc && !o.template && !o.collection && !o.name) return 'new'; if (o.template) usedTemplate(o.template); if (app.get().user) { const { design } = await api<{ design: Design }>('email/designs', 'POST', o); return design.id; }
  let { doc, name } = o; if (o.template) { const t = await api<{ doc: EmailDoc; name: string }>(`email/templates/${o.template}`); doc = t.doc; name ??= t.name; }
  const now = new Date().toISOString(), d: Design = { id: localId(), name: name ?? 'Untitled email', kind: 'design', collection: o.collection ?? '', templateId: o.template ?? null, shareToken: null, subject: '', createdAt: now, updatedAt: now, rev: 1, local: true, doc: ops.freshDoc(doc ?? ops.blankDoc()) };
  if (!putDraft(d)) throw new Error('This browser is blocking storage. Sign in to start an email.'); return d.id;
}
/** An email that is being made while the editor already opens. The picture stands in until it is there. */
export interface Opening { made: Promise<Design>; name: string; picture?: string; bg?: string }
export const opening = { now: null as Opening | null };
export function openSoon(o: Parameters<typeof create>[0], look: { name?: string; picture?: string; bg?: string }) {
  const made = (async () => { if (o.template) usedTemplate(o.template); if (app.get().user) return (await api<{ design: Design }>('email/designs', 'POST', o)).design; const id = await create({ ...o }); const d = drafts().find((x) => x.id === id); if (!d) throw new Error('This browser is blocking storage. Sign in to start an email.'); return d; })();
  made.catch(() => { /* the editor says it */ }); opening.now = { made, name: look.name ?? o.name ?? 'Untitled email', picture: look.picture, bg: look.bg };
}
/** True for a moment after the open draft moved into the account, so the editor keeps it on the screen. */
export const carried = { now: false };
/** Signing in while an email is open: it becomes an email of the account and stays where it is. */
export async function carryOver() { const s = ed.get(); if (!s.design || !s.doc || !location.pathname.startsWith('/editor/') || (!s.design.local && !s.design.fresh)) return; const was = s.design.id; if (s.design.fresh && !s.doc.sections.length) return; await saveAsNew(); dropDraft(was); carried.now = true; }
/** One draft of this browser becomes an email of the account. */
export async function moveDraft(d: Design): Promise<Design> { const { design } = await api<{ design: Design }>('email/designs', 'POST', { name: d.name, doc: d.doc, from: d.templateId ?? undefined, collection: d.collection || undefined }); dropDraft(d.id); return { ...design, doc: design.doc ?? d.doc }; }
/** Moves browser drafts into the account after signing in. */
export async function claimDrafts() { const l = drafts(); let n = 0; for (const d of l) { try { await api('email/designs', 'POST', { name: d.name, doc: d.doc, from: d.templateId ?? undefined, collection: d.collection || undefined }); dropDraft(d.id); n++; } catch { break; } } if (n) toast(`${n === 1 ? '1 draft' : `${n} drafts`} moved to your account`); return n; }

/* Dragging. Works with mouse, pen and touch, and shows a line exactly where the item will land. */
export function startDrag(e: { clientX: number; clientY: number; pointerId: number; button: number }, p: Payload, o: { click?: () => void } = {}) {
  if (e.button) return; const d0 = ed.get().doc; if (p.ids && d0 && p.ids.some((i) => locked(d0, i))) return; const x0 = e.clientX, y0 = e.clientY; let on = false, raf = 0, ex = x0, ey = y0;
  const scroller = () => document.getElementById('em-scroll');
  const tick = () => { const s = scroller(); if (s) { const r = s.getBoundingClientRect(); if (ex > r.left && ex < r.right) { const top = ey - r.top, bot = r.bottom - ey; if (top < 70) s.scrollTop -= (70 - Math.max(0, top)) / 5; else if (bot < 70) s.scrollTop += (70 - Math.max(0, bot)) / 5; } } ed.set({ drop: locate(ex, ey, p) }); raf = requestAnimationFrame(tick); };
  const mv = (m: PointerEvent) => { if (m.pointerId !== e.pointerId) return; ex = m.clientX; ey = m.clientY; if (!on && Math.hypot(ex - x0, ey - y0) > 5) { on = true; ed.set({ drag: p, menu: null }); document.body.style.cursor = 'grabbing'; raf = requestAnimationFrame(tick); } if (on) { m.preventDefault(); const g = document.getElementById('em-ghost'); if (g) g.style.transform = `translate(${ex + 12}px,${ey + 10}px)`; } };
  const end = (ok: boolean) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', no); removeEventListener('keydown', esc, true); cancelAnimationFrame(raf); document.body.style.cursor = ''; const drop = ed.get().drop; ed.set({ drag: null, drop: null }); if (!on) { if (ok) o.click?.(); return; } addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 50); if (!ok || !drop) return; if (p.make) add(p.make(), drop.place as Place); else if (p.ids) { const to = drop.place, l = p.ids; glide(p.column ? 'column' : p.sections ? 'section' : 'block', () => edit((d) => ('in' in to ? moveColumn(d, l[0], { section: to.in, at: to.at }) : 'section' in to && p.sections ? moveSections(d, l, to.section) : l.reduce((x, i) => ops.move(x, i, to), d)), { sel: l })); say(placeOf(ed.get().doc!, l)); } };
  const stop = (c: Event) => { c.stopPropagation(); c.preventDefault(); }, up = (m: PointerEvent) => m.pointerId === e.pointerId && end(true), no = () => end(false), esc = (k: KeyboardEvent) => { if (k.key === 'Escape') { k.stopPropagation(); end(false); } };
  addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', no); addEventListener('keydown', esc, true);
}
/** The canvas under the pointer. With desktop and phone side by side there are two. */
export const pageAt = (x: number) => { const off = (e: Element) => { const r = e.getBoundingClientRect(); return Math.max(r.left - x, 0, x - r.right); }; return [...document.querySelectorAll<HTMLElement>('.em-page[data-live]')].sort((a, b) => off(a) - off(b))[0]; };
function locate(x: number, y: number, p: Payload): Drop {
  const d = ed.get().doc; if (!d) return null; const lay = document.getElementById('em-layers')?.getBoundingClientRect();
  if (lay && x >= lay.left && x <= lay.right && y >= lay.top && y <= lay.bottom) { const row = [...document.querySelectorAll<HTMLElement>('[data-layer]')].filter((r) => (p.column ? r.dataset.kind === 'c' : p.sections ? r.dataset.kind === 's' : r.dataset.kind !== 's' && r.dataset.kind !== 'g')).map((r) => ({ r, b: r.getBoundingClientRect() })).sort((a, b) => Math.abs(a.b.top + a.b.height / 2 - y) - Math.abs(b.b.top + b.b.height / 2 - y))[0]; if (!row) return null; const after = y > row.b.top + row.b.height / 2, f = ops.find(d, row.r.dataset.layer!); if (!f) return null; if (p.column) return { place: { in: f.section.id, at: f.ci! + (after ? 1 : 0) }, x: row.b.left, y: after ? row.b.bottom : row.b.top, w: row.b.width }; return { place: f.block ? { col: f.col!.id, at: f.bi! + (after ? 1 : 0) } : f.col ? { col: f.col.id, at: 0 } : { section: f.si + (after ? 1 : 0) }, x: row.b.left, y: after || f.col && !f.block ? row.b.bottom : row.b.top, w: row.b.width }; }
  const sheet = pageAt(x), page = sheet?.getBoundingClientRect(), view = document.getElementById('em-scroll')?.getBoundingClientRect(); if (!sheet || !page || !view || x < view.left || x > view.right || y < view.top || y > view.bottom) return null;
  const secs = [...sheet.querySelectorAll<HTMLElement>('[data-kind="section"]')].map((el) => ({ el, r: el.getBoundingClientRect() })); if (!secs.length) return { place: { section: 0 }, x: page.left, y: page.top, w: page.width, box: true };
  if (p.column) { const v = [...secs].sort((a, b) => far(a.r, x, y) - far(b.r, x, y))[0], c = [...v.el.querySelectorAll<HTMLElement>('[data-kind="column"]')].map((el) => ({ el, r: el.getBoundingClientRect() })), at = (el?: HTMLElement) => (el ? ops.find(d, el.dataset.node!)!.ci! : 0), down = c.length > 1 && c[1].r.top >= c[0].r.bottom - 1; let i = c.findIndex((k) => (down ? y < k.r.top + k.r.height / 2 : x < k.r.left + k.r.width / 2)); const last = i < 0; if (last) i = c.length - 1; const k = c[i]; if (!k) return null; const to = { in: v.el.dataset.node!, at: at(k.el) + (last ? 1 : 0) }; return down ? { place: to, x: k.r.left, y: last ? k.r.bottom : k.r.top, w: k.r.width } : { place: to, x: last ? k.r.right : k.r.left, y: k.r.top, w: 0, h: k.r.height }; }
  const between = () => { let i = secs.findIndex((s) => y < s.r.top + s.r.height / 2); if (i < 0) i = secs.length; return { place: { section: i }, x: page.left, y: i < secs.length ? secs[i].r.top : secs[i - 1].r.bottom, w: page.width }; };
  if (p.sections) return between(); const s = secs.find((v) => y >= v.r.top && y <= v.r.bottom); if (!s || y - s.r.top < 7 || s.r.bottom - y < 7) return between();
  const cols = [...s.el.querySelectorAll<HTMLElement>('[data-kind="column"]')].map((el) => ({ el, r: el.getBoundingClientRect() })), c = cols.sort((a, b) => far(a.r, x, y) - far(b.r, x, y))[0]; if (!c) return between();
  const bl = [...c.el.querySelectorAll<HTMLElement>('[data-kind="block"]')].map((el) => el.getBoundingClientRect()); let i = bl.findIndex((r) => y < r.top + r.height / 2); if (i < 0) i = bl.length;
  return { place: { col: c.el.dataset.node!, at: i }, x: c.r.left, y: !bl.length ? c.r.top : i < bl.length ? bl[i].top : bl[i - 1].bottom, w: c.r.width, box: !bl.length };
}
const far = (r: DOMRect, x: number, y: number) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
