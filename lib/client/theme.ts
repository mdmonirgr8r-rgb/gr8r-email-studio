'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { createStore } from './store';
export type Theme = 'light' | 'dark' | 'system';
/** The look of the whole application. Light unless a person chooses otherwise. The emails themselves never change with it. */
export const look = createStore({ theme: 'light' as Theme }, { key: 'gr8r.theme', keys: ['theme'], check: (v) => (v.theme ? v : before()) });
/** The editor had a theme of its own. Someone who picked Dark there keeps it. */
const before = () => { try { return JSON.parse(localStorage.getItem('gr8r.email.workspace') ?? '{}').theme === 'dark' ? { theme: 'dark' as const } : {}; } catch { return {}; } };
const DARK = '(prefers-color-scheme: dark)';
const watch = (f: () => void) => { const m = matchMedia(DARK); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
export function useTheme(): 'light' | 'dark' {
  const t = look.use((s) => s.theme), system = useSyncExternalStore(watch, () => matchMedia(DARK).matches, () => false);
  return t === 'system' ? (system ? 'dark' : 'light') : t;
}
/** Puts the theme on the page while the workspace is open. Shared emails and sign in for apps stay light. */
export function useApplyTheme() {
  const t = useTheme();
  useEffect(() => { document.documentElement.dataset.theme = t; }, [t]);
  useEffect(() => () => { delete document.documentElement.dataset.theme; }, []);
}
