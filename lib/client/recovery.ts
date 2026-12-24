'use client';
import type { EmailDoc } from '@/lib/email/schema';
/**
 * Unsaved work, kept in this browser (IndexedDB) from the first change until the server confirms it. One record per email.
 * A record without `saved` means that the server never had these changes. On a test site without a database the copy stays after a save, with
 * the revision that the server confirmed, because such a server can forget. It is offered again when the server does not have it any more.
 */
export interface Work { id: string; name: string; doc: EmailDoc; rev: number; at: number; user: string | null; /** Why the last save failed, when it did. */ why?: string; /** The revision that the server confirmed for exactly this content. */ saved?: number }
let db: Promise<IDBDatabase> | null = null;
const open = () => (db ??= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('gr8r-email', 1); r.onupgradeneeded = () => { r.result.createObjectStore('work', { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); }).catch((e) => { db = null; throw e; }));
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await open(); return new Promise<T>((ok, no) => { const t = d.transaction('work', mode), r = f(t.objectStore('work')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); }
/** False when the browser has no room or blocks storage. The banner says so. */
export const keepWork = (w: Work) => run('readwrite', (s) => s.put(w)).then(() => true, () => false);
export const readWork = (id: string) => run<Work | undefined>('readonly', (s) => s.get(id)).then((w) => w ?? null, () => null);
export const dropWork = (id: string) => run('readwrite', (s) => s.delete(id)).then(() => true, () => false);
/** Only work of this account, or work made without one. */
export const listWork = (user: string | null) => run<Work[]>('readonly', (s) => s.getAll()).then((l) => l.filter((w) => w.user === null || w.user === user).sort((a, b) => b.at - a.at), () => [] as Work[]);
/** The database sorts the keys of a document, so two equal documents can look different as text. */
export const sameDoc = (a: unknown, b: unknown): boolean => { const flat = (v: unknown): string => (Array.isArray(v) ? `[${v.map(flat).join()}]` : v && typeof v === 'object' ? `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, x]) => `${k}:${flat(x)}`).join()}}` : JSON.stringify(v)); return flat(a) === flat(b); };
