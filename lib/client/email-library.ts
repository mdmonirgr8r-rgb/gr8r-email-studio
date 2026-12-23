'use client';
import { createStore } from './store';
import { api, app, fail } from './app';
import type { Library } from '@/lib/email/library';
/** Saved colors, text styles and favorites. Kept in this browser, and in the account once signed in. */
export const library = createStore({ colors: [], styles: [], favorites: [], starred: [], presets: [], palettes: [], toolsOff: [], assets: [], recent: [], fonts: [], used: [], owner: '' } as Library & { recent: string[]; /** Fonts used lately. */ fonts: string[]; used: string[]; owner: string }, { key: 'gr8r.email.library', keys: ['colors', 'styles', 'favorites', 'starred', 'presets', 'palettes', 'fonts', 'toolsOff', 'assets', 'recent', 'used', 'owner'] });
let asked = '';
export async function openLibrary() { const u = app.get().user; if (!u || asked === u.id) return; asked = u.id; try { const { library: l } = await api<{ library: Library }>('email/library'), s = library.get(), mine = s.owner === '' || s.owner === u.id, join = <T,>(a: T[], b: T[], k: (x: T) => string) => [...a, ...b.filter((x) => !a.some((y) => k(y) === k(x)))]; const next = mine && !s.owner ? { colors: join(l.colors, s.colors, String).slice(0, 40), styles: join(l.styles, s.styles, (x) => x.name).slice(0, 30), favorites: join(l.favorites, s.favorites, String).slice(0, 100), starred: join(l.starred, s.starred, String).slice(0, 200), presets: join(l.presets, s.presets, (x) => x.name).slice(0, 40), palettes: join(l.palettes, s.palettes, (x) => x.name).slice(0, 20), assets: join(l.assets, s.assets, (x) => x.src).slice(0, 100) } : { colors: l.colors, styles: l.styles, favorites: l.favorites, starred: l.starred, presets: l.presets, palettes: l.palettes, assets: l.assets }; library.set({ ...next, toolsOff: l.toolsOff, owner: u.id }); if (!s.owner && (s.colors.length || s.styles.length || s.favorites.length || s.starred.length || s.presets.length || s.palettes.length || s.assets.length)) await api('email/library', 'PATCH', next); } catch { asked = ''; } }
export function keep(p: Partial<Library>) { library.set(p); if (app.get().user) api('email/library', 'PATCH', p).catch(fail); }
export const usedFont = (id: string) => library.set((s) => (s.fonts[0] === id ? {} : { fonts: [id, ...s.fonts.filter((x) => x !== id)].slice(0, 6) }));
export const recent = (c: string) => library.set((s) => (s.recent[0] === c ? {} : { recent: [c, ...s.recent.filter((x) => x !== c)].slice(0, 16) }));
export const toggleFavorite = (id: string) => { const l = library.get().favorites; keep({ favorites: l.includes(id) ? l.filter((x) => x !== id) : [id, ...l] }); };
export const toggleStar = (id: string) => { const l = library.get().starred; keep({ starred: l.includes(id) ? l.filter((x) => x !== id) : [id, ...l].slice(0, 200) }); };
/** The templates this person started from, newest first. Kept in the browser. */
export const usedTemplate = (id: string) => library.set((s) => ({ used: [id, ...s.used.filter((x) => x !== id)].slice(0, 12) }));
export const toggleAsset = (a: Library['assets'][number]) => { const l = library.get().assets; keep({ assets: l.some((x) => x.src === a.src) ? l.filter((x) => x.src !== a.src) : [a, ...l].slice(0, 100) }); };
