import { HttpError, ip, limit, route } from '@/lib/server/http';
import { QR_MAX, qrPng } from '@/lib/email/qr';
/** A QR code for an email. Opened by mail apps, so it needs no account. The same address always gives the same picture. */
export const GET = route(async (req) => { limit(`qr:${ip(req)}`, 300, 60e3); const d = new URL(req.url).searchParams.get('d') ?? ''; if (!/^(https?:\/\/|mailto:|tel:)/i.test(d) || new TextEncoder().encode(d).length > QR_MAX) throw new HttpError(400, `A code holds a link of up to ${QR_MAX} characters.`, 'invalid'); return new Response(qrPng(d) as BodyInit, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } }); });
