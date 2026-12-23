'use client';
import { useSyncExternalStore } from 'react';
export interface Store<T> { get(): T; set(p: Partial<T> | ((s: T) => Partial<T>)): void; use<R>(sel: (s: T) => R): R; sub(fn: () => void): () => void }
/** Tiny external store. Selectors must return stable references. `persist` keeps the listed keys in localStorage. */
export function createStore<T extends object>(initial: T, persist?: { key: string; keys: (keyof T)[]; check?: (v: Partial<T>) => Partial<T> }): Store<T> {
  let s = initial; const subs = new Set<() => void>();
  let loaded = false;
  const load = () => { if (loaded || !persist || typeof window === 'undefined') return; loaded = true; try { const v = JSON.parse(localStorage.getItem(persist.key) ?? '{}'); s = { ...s, ...(persist.check ? persist.check(v) : v) }; subs.forEach((f) => f()); } catch { /* corrupt or blocked storage falls back to defaults */ } };
  return {
    get: () => s,
    set(p) { load(); s = { ...s, ...(typeof p === 'function' ? p(s) : p) }; if (persist) try { localStorage.setItem(persist.key, JSON.stringify(Object.fromEntries(persist.keys.map((k) => [k, s[k]])))); } catch { /* private mode */ } subs.forEach((f) => f()); },
    sub(fn) { subs.add(fn); if (!loaded && persist) queueMicrotask(load); return () => subs.delete(fn); },
    use(sel) { return useSyncExternalStore(this.sub, () => sel(s), () => sel(initial)); },
  };
}
