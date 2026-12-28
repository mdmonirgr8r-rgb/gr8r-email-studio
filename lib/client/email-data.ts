'use client';
import { api, app, fail, toast } from './app';
import { createStore } from './store';
import type { DesignMeta } from './email';
import type { Brand } from '@/lib/email/brand';
import type { Section } from '@/lib/email/schema';
export interface Asset { id: string; name: string; mime: string; w: number; h: number; size: number; src: string; url?: string | null; folder: string; alt: string; collection: string; createdAt: string }
export interface SavedBlock { id: string; name: string; data: Section[]; rev: number; createdAt: string; updatedAt: string }
export interface MailCollection { id: string; name: string; brandId: string | null; createdAt: string; updatedAt: string }
export interface BrandRow { id: string; name: string; data: Brand; active: boolean; updatedAt: string }
export interface Connection { id: string; kind: 'ai' | 'send' | 'mcp'; provider: string; name: string; config: Record<string, unknown>; status: 'new' | 'ok' | 'error'; message: string; checkedAt: string | null; hasSecret: boolean }
export interface Campaign { id: string; designId: string | null; connectionId: string | null; name: string; status: 'draft' | 'sending' | 'scheduled' | 'sent' | 'failed' | 'paused'; settings: Record<string, string>; remoteId: string | null; message: string; stats: Record<string, number> | null; updatedAt: string; provider?: string; sentAt?: string | null }
/** Lists that several screens share. Null means not loaded yet. */
export const data = createStore({ designs: null as DesignMeta[] | null, /** Emails of others that this person was invited to. */ shared: [] as DesignMeta[], blocks: null as SavedBlock[] | null, brands: null as BrandRow[] | null, assets: null as Asset[] | null, used: 0, max: 0, connections: null as Connection[] | null, /** False when this server has no encryption key, so it cannot keep provider keys. */ canSave: true, campaigns: null as Campaign[] | null, collections: null as MailCollection[] | null, /** Lists that did not load, with the reason. */ failed: {} as Partial<Record<ListKey, string>> });
export type ListKey = 'designs' | 'blocks' | 'brands' | 'assets' | 'connections' | 'campaigns' | 'collections';
const busy = new Set<string>();
/** Resolves once the account is known. Asked earlier, a list would look empty for good. */
const known = () => (app.get().ready ? Promise.resolve() : new Promise<void>((ok) => { const off = app.sub(() => { if (app.get().ready) { off(); ok(); } }); }));
/** The account that the lists belong to. */
let owner: string | null = null;
export async function load(k: ListKey, again = false) { await known(); const me = app.get().user?.id ?? null; if (me !== owner) { owner = me; data.set({ designs: null, shared: [], blocks: null, brands: null, assets: null, connections: null, campaigns: null, collections: null, failed: {} }); } if (!me) { data.set({ [k]: [] } as never); return; } if (busy.has(k) || (data.get()[k] && !again)) return; busy.add(k); try { const r = await api<object>(`email/${k}`); data.set((s) => ({ ...r, failed: { ...s.failed, [k]: undefined } }) as never); } catch (e) { data.set((s) => ({ failed: { ...s.failed, [k]: (e as Error).message } })); } finally { busy.delete(k); } }
export const activeBrand = () => data.get().brands?.find((b) => b.active) ?? null;
export async function uploadImage(f: Blob, name: string, folder = ''): Promise<Asset> {
  const b = new FormData(); b.append('file', f, name); if (folder) b.append('folder', folder); let r: Response; try { r = await fetch('/api/email/assets', { method: 'POST', body: b }); } catch { throw new Error('You appear to be offline. Nothing was uploaded.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) { const { ApiError } = await import('./app'); throw new ApiError(r.status, d.error ?? 'The upload failed.', d.code ?? 'error'); } data.set((s) => ({ assets: [d.asset, ...(s.assets ?? [])], used: s.used + d.asset.size })); return d.asset;
}
/** Photos straight from a phone are far larger than any email needs, so they are scaled to 1,600 px before upload. */
export async function prepare(f: File): Promise<{ blob: Blob; name: string }> { if (f.type === 'image/svg+xml') throw new Error('SVG does not show in email. Export it as PNG first.'); if (!/^image\/(png|jpeg|gif|webp)$/.test(f.type)) throw new Error('Use a PNG, JPG, GIF or WebP image.'); if (f.type === 'image/gif' || f.size < 700_000) return { blob: f, name: f.name }; const m = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); c.getContext('2d')!.drawImage(m, 0, 0, c.width, c.height); const type = f.type === 'image/png' ? 'image/png' : 'image/jpeg', out = await new Promise<Blob | null>((r) => c.toBlob(r, type, .86)); return out && out.size < f.size ? { blob: out, name: f.name } : { blob: f, name: f.name }; }
export async function removeItem(k: 'blocks' | 'brands' | 'assets', id: string, text: string) { try { await api(`email/${k}`, 'DELETE', { id }); data.set((s) => ({ [k]: (s[k] as { id: string }[] | null)?.filter((x) => x.id !== id) }) as never); toast(text, 'plain'); if (k === 'brands') load('brands', true); } catch (e) { fail(e); } }
export async function saveBlock(name: string, sections: Section[]) { const { block } = await api<{ block: SavedBlock }>('email/blocks', 'POST', { name, sections }); data.set((s) => ({ blocks: [block, ...(s.blocks ?? [])] })); toast('Saved to your blocks'); }
export const ago = (d: string) => { const s = (Date.now() - new Date(d).getTime()) / 1000; if (s < 60) return 'just now'; for (const [n, l] of [[3600, 60], [86400, 3600], [604800, 86400]] as const) if (s < n) { const v = Math.floor(s / l), u = l === 60 ? 'minute' : l === 3600 ? 'hour' : 'day'; return `${v} ${u}${v === 1 ? '' : 's'} ago`; } return new Date(d).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }); };
export const kb = (n: number) => (!n ? '0 KB' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);
