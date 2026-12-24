import { HttpError, ip, limit, route } from '@/lib/server/http';
import { countdownGif } from '@/lib/email/countdown';
import { goodZone, readDate } from '@/lib/email/zone';
/** Opened by mail apps, so it needs no account. One GIF covers one minute from the moment the email is opened. `to` can be the date that a mailing list has for this reader. When it cannot be read, `or` counts. Nothing about the reader is kept. */
export const GET = route(async (req) => {
  limit(`countdown:${ip(req)}`, 600, 60e3); const p = new URL(req.url).searchParams, zone = p.get('tz') ?? 'UTC', tz = goodZone(zone) ? zone : 'UTC', any = p.get('to') ?? '', to = [readDate(any, tz), Date.parse(any), Date.parse(p.get('or') ?? '')].find((n) => !Number.isNaN(n)), hex = (k: string, d?: string) => { const v = p.get(k) ?? d; if (v === undefined) return undefined; if (!/^[\da-f]{6}$/i.test(v)) throw new HttpError(400, `${k} must be a hex color.`, 'invalid'); return `#${v}`; }; if (to === undefined) throw new HttpError(400, 'to must be a date.', 'invalid');
  return new Response(countdownGif(to, Date.now(), hex('fg', '191919')!, hex('bg', 'ffffff')!, 60, { look: p.get('look') ?? undefined, box: hex('box'), end: p.get('end') ?? undefined, say: (p.get('say') ?? '').slice(0, 60) }) as BodyInit, { headers: { 'Content-Type': 'image/gif', 'Cache-Control': 'no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' } });
});
