import { timingSafeEqual } from 'node:crypto';
import { HttpError, json, route } from '@/lib/server/http';
import { sha } from '@/lib/server/auth';
import { daily } from '@/lib/server/jobs';
export const maxDuration = 300;
/** Vercel calls this once a day with CRON_SECRET. Without the secret the job is off, and nobody else can start it. */
export const GET = route(async (req) => { const key = process.env.CRON_SECRET; if (!key) throw new HttpError(503, 'CRON_SECRET is not set.', 'setup'); if (!timingSafeEqual(Buffer.from(sha(req.headers.get('authorization') ?? '')), Buffer.from(sha(`Bearer ${key}`)))) throw new HttpError(401, 'Not allowed.', 'unauthorized'); return json({ done: await daily() }); });
