import { HttpError, ip, limit, route } from '@/lib/server/http';
import { realUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { look } from '@/lib/server/share';
import { htmlSample } from '@/lib/email/export';
import type { EmailDoc } from '@/lib/email/schema';
/** The finished email itself. The page may load images and styles and nothing else, so nothing in it can run. Its pictures come from the address the reader is on: the address of one deployment can be behind a login, and then a countdown stays empty. */
export const GET = route(async (req, c) => {
  limit(`share:${ip(req)}`, 240, 60e3); const { token } = await c.params, at = new URL(req.url), d = await look(token, at.searchParams.get('as') === 'visitor' ? null : await realUser());
  /* The page around it asks for the passcode, or says that the link has ended. */ if (d === 'pass' || d === 'ended') return new Response(null, { status: 303, headers: { Location: `/v/${token}` } }); if (typeof d === 'string') throw new HttpError(404, 'This link is off or was never valid.', 'missing');
  const [r] = await q<{ doc: EmailDoc }>('select doc from email_designs where id = $1', [d.id]);
  return new Response((await htmlSample(r.doc, at.origin, at.searchParams.has('dark'))).html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; img-src * data:; style-src 'unsafe-inline' *; font-src *; base-uri 'none'; form-action 'none'; sandbox allow-popups allow-popups-to-escape-sandbox", 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' } });
});
