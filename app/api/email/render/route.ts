import { z } from 'zod';
import { appUrl, body, ip, json, limit, route } from '@/lib/server/http';
import { docSchema } from '@/lib/server/email';
import { htmlFor, htmlSample } from '@/lib/email/export';
import { GMAIL_CLIP } from '@/lib/email/render';
import { fillSamples, PLATFORMS } from '@/lib/email/tags';
import { toText } from '@/lib/email/text';
import { checkEmail } from '@/lib/email/check';
/** Compiles the real email for the preview. `html` has sample values, `size` is measured on the file that would be sent. */
export const POST = route(async (req) => {
  limit(`render:${ip(req)}`, 240, 600e3); const b = await body(req, z.object({ doc: docSchema, dark: z.boolean().default(false), as: z.enum(['full', 'empty', 'long']).default('full'), platform: z.enum(PLATFORMS).default('html') })), origin = appUrl(req), here = new URL(req.url).origin;
  const [r, f] = await Promise.all([htmlSample(b.doc, here, b.dark, b.as), htmlFor(b.doc, origin, b.platform)]);
  return json({ html: r.html, source: f.html, subject: r.subject, text: fillSamples(toText(b.doc), b.as), bytes: f.bytes, clip: GMAIL_CLIP, missing: f.missing, warnings: r.warnings, issues: (await checkEmail(b.doc, { bytes: f.bytes, platform: b.platform, origin })).issues });
});
