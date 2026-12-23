import { HttpError, ip, limit, route } from '@/lib/server/http';
import { fxPng } from '@/lib/email/fx-image';
/** Noise, textures and shaders in emails. Opened by mail apps, so it needs no account. The same address always gives the same picture. */
export const GET = route(async (req) => { limit(`fx:${ip(req)}`, 600, 60e3); const b = fxPng(new URL(req.url).search.slice(1)); if (!b) throw new HttpError(400, 'That effect does not exist.', 'invalid'); return new Response(b as BodyInit, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } }); });
