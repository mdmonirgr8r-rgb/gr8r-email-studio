import { HttpError, ip, limit, route } from '@/lib/server/http';
import { countdownGif } from '@/lib/email/countdown';
/** Opened by mail apps, so it needs no account. One GIF covers one minute from the moment the email is opened. */
export const GET = route(async (req) => {
  limit(`countdown:${ip(req)}`, 600, 60e3); const p = new URL(req.url).searchParams, to = Date.parse(p.get('to') ?? ''), hex = (k: string, d: string) => { const v = p.get(k) ?? d; if (!/^[\da-f]{6}$/i.test(v)) throw new HttpError(400, `${k} must be a hex color.`, 'invalid'); return `#${v}`; }; if (Number.isNaN(to)) throw new HttpError(400, 'to must be a date.', 'invalid');
  return new Response(countdownGif(to, Date.now(), hex('fg', '191919'), hex('bg', 'ffffff')) as BodyInit, { headers: { 'Content-Type': 'image/gif', 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' } });
});
