import { HttpError, ip, limit, route } from '@/lib/server/http';
import { q } from '@/lib/server/db';
import { pullShared } from '@/lib/server/demo-store';
import { htmlSample } from '@/lib/email/export';
import type { EmailDoc } from '@/lib/email/schema';
/** Public view of a shared email. The page may load images and styles and nothing else, so nothing in it can run. Its pictures come from the address the reader is on: the address of one deployment can be behind a login, and then a countdown stays empty. */
export const GET = route(async (req, c) => {
  limit(`share:${ip(req)}`, 120, 60e3); const { token } = await c.params; await pullShared(token); const [d] = await q<{ doc: EmailDoc }>('select doc from email_designs where share_token = $1 and deleted_at is null', [token]); if (!d) throw new HttpError(404, 'This link is off or was never valid.', 'missing');
  return new Response((await htmlSample(d.doc, new URL(req.url).origin)).html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; img-src * data:; style-src 'unsafe-inline' *; font-src *; base-uri 'none'; form-action 'none'; sandbox allow-popups allow-popups-to-escape-sandbox", 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' } });
});
