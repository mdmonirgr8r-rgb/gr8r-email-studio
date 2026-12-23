import { json, route } from '@/lib/server/http';
import { q, storageMode } from '@/lib/server/db';
import { fileStore } from '@/lib/server/files';
import { log, reason } from '@/lib/server/log';
/** For monitoring: can this server keep work? It proves it with a query and names no addresses or accounts. */
export const GET = route(async () => { const mode = storageMode(); if (mode === 'missing') return json({ ok: false, storage: 'missing' }, { status: 503 }); try { const [m] = await q<{ id: string }>('select id from schema_migrations order by id desc limit 1'); return json({ ok: true, storage: mode, files: fileStore(), migration: m?.id ?? null, release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null }, { headers: { 'Cache-Control': 'no-store' } }); } catch (e) { log('error', 'health_failed', reason(e)); return json({ ok: false, storage: 'unreachable' }, { status: 503 }); } });
