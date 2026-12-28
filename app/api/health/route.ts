import { json, route } from '@/lib/server/http';
import { q, storageMode } from '@/lib/server/db';
import { log, reason } from '@/lib/server/log';
/** For monitoring: can this server keep work? It proves it with a query and says nothing about how the server is built. The details are in the admin area. */
export const GET = route(async () => { const none = { headers: { 'Cache-Control': 'no-store' } }; if (storageMode() === 'missing') return json({ ok: false }, { status: 503, ...none }); try { await q('select 1'); return json({ ok: true }, none); } catch (e) { log('error', 'health_failed', reason(e)); return json({ ok: false }, { status: 503, ...none }); } });
