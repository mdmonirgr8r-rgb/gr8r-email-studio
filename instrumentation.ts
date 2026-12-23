import { log, reason } from './lib/server/log';
/** Says at startup what is missing, before the first person loses anything. */
export async function register() { if (process.env.NEXT_RUNTIME !== 'nodejs') return; const { storageMode } = await import('./lib/server/db'); if (storageMode() === 'missing') log('error', 'started_without_database', { fix: 'Set DATABASE_URL. Until then accounts are off and nothing is saved.' }); }
/** Errors while a page is drawn, which no route sees. */
export const onRequestError = (e: unknown, r: { path: string; method: string }) => { log('error', 'render_failed', { method: r.method, path: r.path.split('?')[0], ...reason(e) }); };
