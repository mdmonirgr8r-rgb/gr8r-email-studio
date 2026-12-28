import { timingSafeEqual } from 'node:crypto';
import { sha } from '@/lib/server/auth';
import { appUrl, HttpError, json, route } from '@/lib/server/http';
import { mailer } from '@/lib/server/mailer';
import { due, kick } from '@/lib/server/sending';
import { put } from '@/lib/server/site';
export const maxDuration = 300;
/** A scheduler calls this every few minutes with CRON_SECRET. It answers at once and works on the queue after that. */
export const GET = route(async (req) => {
  const key = process.env.CRON_SECRET; if (!key) throw new HttpError(503, 'CRON_SECRET is not set.', 'setup'); if (!timingSafeEqual(Buffer.from(sha(req.headers.get('authorization') ?? '')), Buffer.from(sha(`Bearer ${key}`)))) throw new HttpError(401, 'Not allowed.', 'unauthorized');
  /* A server that hands over to the next one is not a scheduler. */ if (!new URL(req.url).searchParams.has('more')) await put('send.tick', Date.now()); const on = !!mailer(), waiting = on && (await due()); if (waiting) kick(appUrl(req)); return json({ on, waiting });
});
