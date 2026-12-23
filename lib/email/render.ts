/** Server only: MJML is large and never ships to the browser. */
import mjml2html from 'mjml';
import { absolute, esc, toMjml, type MjmlOptions } from './mjml';
import { allBlocks } from './ops';
import { visible, type EmailDoc } from './schema';
export const GMAIL_CLIP = 102 * 1024;
export interface Rendered { html: string; mjml: string; bytes: number; warnings: string[] }
/** Compiles through MJML, which writes the nested tables, ghost tables and VML that Outlook on Windows needs. */
export async function renderEmail(doc: EmailDoc, o: MjmlOptions): Promise<Rendered> { doc = visible(doc);
  const mjml = toMjml(doc, o), r = await mjml2html(mjml, { validationLevel: 'soft', keepComments: true, minify: false } as never) as { html: string; errors: { formattedMessage?: string; message: string }[] };
  let html = r.html; // Outlook on Windows shows only the first frame of a GIF, so it gets the still image instead.
  for (const b of allBlocks(doc)) if (b.type === 'image' && b.still) { const gif = esc(absolute(b.src, o.origin)), still = esc(absolute(b.still, o.origin)); html = html.replace(new RegExp(`<img[^>]*src="${gif.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`), (m) => `<!--[if mso]>${m.replace(gif, still)}<![endif]--><!--[if !mso]><!-->${m}<!--<![endif]-->`); }
  html = html.replace('aria-roledescription="email"', 'class="g-page" aria-roledescription="email"'); // MJML gives the page color to this element too, and dark mode has to reach it.
  html = html.replace(/>\s*\n\s*</g, '>\n<').replace(/^\s+/gm, '');
  return { html, mjml, bytes: Buffer.byteLength(html), warnings: r.errors.map((e) => e.formattedMessage ?? e.message) };
}
