import { appUrl, HttpError, json, route } from '@/lib/server/http';
import { needMailer } from '@/lib/server/mailer';
import { happened, poke } from '@/lib/server/sending';
/** What the mail service tells us: delivered, bounced, marked as spam. Only messages with its signature count, and each one counts once. */
export const POST = route(async (req) => { const e = needMailer().read(await req.text(), req.headers); if (!e) throw new HttpError(401, 'The signature is not valid.', 'unauthorized'); await happened(e); poke(appUrl(req)); return json({ ok: true }); }, { crossOrigin: true });
