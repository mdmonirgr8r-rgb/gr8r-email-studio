import { z } from 'zod';
import { body, HttpError, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { importBrand } from '@/lib/server/brand-import';
export const maxDuration = 60;
/** Returns a draft. Nothing is saved until the person has looked at it. */
export const POST = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ url: z.string().trim().min(4, 'Enter a web address').max(300) })); limit(`brand-import:${u.id}`, 20, 3600e3); try { return json(await importBrand(b.url)); } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(422, 'That site could not be read. Check the address.', 'unreadable'); } });
