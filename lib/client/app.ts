'use client';
import { createStore } from './store';
import type { Plan } from '@/lib/plans';
import type { TeamRole } from '@/lib/teams';
export interface Account { id: string; email: string; name: string; plan: Plan; createdAt: string; planUntil: string | null; billing: boolean; testing?: boolean; canTest?: boolean; /** The workspace with invented data is open. */ sample?: boolean; /** The open team. `id` is the one of the team then, and `person` the one of the person. */ team?: { id: string; name: string; role: TeamRole } | null; person?: string }
export interface Toast { id: number; text: string; tone: 'ok' | 'bad' | 'plain'; action?: { label: string; href?: string; run?: () => void } }
export const app = createStore({ ready: false, user: null as Account | null, /** False on a server without a database. */ storage: true, /** A test site where one click opens a Pro account. */ demo: false, /** Work is kept in the memory of a test server and can disappear. */ temporary: false, /** A sample workspace exists for this account. */ hasSample: false, /** Switches and notices that an admin set for everyone. */ site: { flags: { signups: true, editor: false, sample: true }, hidden: [] as string[], notices: [] as { id: string; body: string; tone: 'info' | 'warn' }[] }, toasts: [] as Toast[], drawer: false, /** The New email dialog. */ creating: false });
export const local = createStore({ emailRows: false, /** Someone who closed Getting started does not need it again. */ guideOff: false, /** What Home showed last time, so the space for it is there before the data is. */ homeCount: 0, guideDone: false, /** The hint of the editor that is on. Below 0 they have not started, and after the last one they are over. */ hint: -1, /** Notices that were closed here. */ shutNotices: [] as string[], /** When notifications were last looked at. */ seen: 0 }, { key: 'gr8r.email.local', keys: ['emailRows', 'guideOff', 'homeCount', 'guideDone', 'hint', 'shutNotices', 'seen'] });

let n = 0;
export function toast(text: string, tone: Toast['tone'] = 'ok', action?: Toast['action']) { const id = ++n; app.set((s) => ({ toasts: [...s.toasts.filter((t) => t.text !== text).slice(-2), { id, text, tone, action }] })); setTimeout(() => dismiss(id), action || tone === 'bad' ? 7000 : 2800); }
export const dismiss = (id: number) => app.set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
export class ApiError extends Error { constructor(public status: number, message: string, public code: string) { super(message); } }
export async function api<T = Record<string, unknown>>(path: string, method = 'GET', data?: unknown): Promise<T> {
  let r: Response; try { r = await fetch(`/api/${path}`, { method, headers: data ? { 'Content-Type': 'application/json' } : undefined, body: data ? JSON.stringify(data) : undefined }); } catch { throw new ApiError(0, 'You appear to be offline. Nothing was changed.', 'offline'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new ApiError(r.status, d.error ?? 'Request failed.', d.code ?? 'error'); return d;
}
/** Show the server's own message, with the step that resolves it. */
export function fail(e: unknown) { const x = e instanceof ApiError ? e : null; toast(x?.message ?? (e instanceof Error ? e.message : 'That did not work.'), 'bad', x?.code === 'upgrade' ? { label: 'See Pro', href: '/pro' } : x?.code === 'signin' ? { label: 'Sign in', href: '/signin' } : undefined); }
export async function boot() { try { const s = await api<{ user: Account | null; storage?: boolean; demo?: boolean; temporary?: boolean; hasSample?: boolean; site?: ReturnType<typeof app.get>['site'] }>('state'); app.set({ user: s.user, ...(s.site ? { site: s.site } : {}), hasSample: !!s.hasSample, storage: s.storage !== false, demo: !!s.demo, temporary: !!s.temporary, ready: true }); } catch (e) { app.set({ ready: true }); fail(e); } }
/** Opens a demo account with every Pro feature. No email and no password. */
export async function openDemo(): Promise<boolean> { try { await api('auth/demo', 'POST', {}); await boot(); toast('Demo is open. Every Pro feature is on.'); return true; } catch (e) { fail(e); return false; } }
/** Opens, leaves or removes the sample workspace. The page starts again, so nothing of the other workspace stays on the screen. */
export async function sampleWorkspace(what: 'load' | 'open' | 'leave' | 'remove', to = '/') { try { await api('email/sample', what === 'load' ? 'POST' : what === 'remove' ? 'DELETE' : 'PATCH', what === 'open' || what === 'leave' ? { on: what === 'open' } : undefined); location.assign(to); return true; } catch (e) { fail(e); return false; } }
/** Leaves out the templates an admin has hidden. */
export const useOffered = () => { const h = app.use((s) => s.site.hidden); return (t: { id: string }) => !h.includes(t.id); };
