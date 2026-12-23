import { z } from 'zod';
import { appUrl, body, ip, json, limit, route } from '@/lib/server/http';
import { docSchema } from '@/lib/server/email';
import { checkEmail } from '@/lib/email/check';
import { PLATFORMS } from '@/lib/email/tags';
/** The checklist of the editor. The same one decides whether a campaign may go out. */
export const POST = route(async (req) => { limit(`check:${ip(req)}`, 600, 600e3); const b = await body(req, z.object({ doc: docSchema, platform: z.enum(PLATFORMS).optional() })); return json(await checkEmail(b.doc, { platform: b.platform, origin: appUrl(req) })); });
