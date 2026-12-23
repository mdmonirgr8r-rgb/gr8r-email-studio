import { HttpError, route } from '@/lib/server/http';
import { q } from '@/lib/server/db';
import { getFile, type Stored } from '@/lib/server/files';
export const GET = route(async (_r, c) => { const { id } = await c.params, gone = () => new HttpError(404, 'No such image.', 'missing'); if (!/^[\da-f-]{36}$/i.test(id)) throw gone(); const [a] = await q<Stored & { mime: string }>('select mime, bytes, store, key, url from email_assets where id = $1', [id]), data = a && (await getFile(a)); if (!data) throw gone(); return new Response(data as BodyInit, { headers: { 'Content-Type': a.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Access-Control-Allow-Origin': '*' } }); });
