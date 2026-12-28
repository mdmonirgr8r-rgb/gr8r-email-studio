import { HttpError, ip, json, limit, route } from '@/lib/server/http';
import { leave } from '@/lib/server/sending';
/** Unsubscribes with one request. Mail apps call it from their own button, and the page calls it too. A GET only shows the page, because scanners open every link. */
export const POST = route(async (req, x) => { limit(`leave:${ip(req)}`, 120, 60e3); const back = new URL(req.url).searchParams.has('back'); if (!(await leave((await x.params).token, back))) throw new HttpError(404, 'This link is no longer valid.', 'missing'); return json({ ok: true }); }, { crossOrigin: true });
export const GET = route(async (_r, x) => new Response(null, { status: 303, headers: { Location: `/u/${encodeURIComponent((await x.params).token)}` } }));
