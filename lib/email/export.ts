import { readFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { q } from '@/lib/server/db';
import { getFile, type Stored } from '@/lib/server/files';
import { HttpError } from '@/lib/server/http';
import { needPro } from '@/lib/server/auth';
import { EMAIL_LIMITS, type Plan } from '@/lib/plans';
import { toFigma, toFramer, toTokens } from './handoff';
import { baked } from './compat';
import { fxPng } from './fx-image';
import { qrOf, qrPng } from './qr';
import { allBlocks } from './ops';
import { PRO_BLOCKS } from './presets';
import { renderEmail } from './render';
import { visible, type Block, type EmailDoc } from './schema';
import { type ContactId, DIALECTS, fillSamples, SAMPLE_PHOTO, translate, type Platform } from './tags';
import { toText } from './text';
export const FORMATS = ['html', 'text', 'json', 'mjml', 'zip', 'figma', 'tokens', 'framer'] as const;
export type ExportFormat = (typeof FORMATS)[number];
export interface OutFile { name: string; type: string; data: string | Uint8Array; missing?: string[]; bytes: number }
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'email';
/** Plan checks for a document that is about to leave the app. */
export function allow(d: EmailDoc, plan: Plan, format?: ExportFormat) { d = visible(d);
  const l = EMAIL_LIMITS[plan]; if (format && !(l.formats as readonly string[]).includes(format)) throw needPro(`${format === 'zip' ? 'ZIP' : format === 'mjml' ? 'MJML' : format[0].toUpperCase() + format.slice(1)} export`);
  if (!l.advanced && allBlocks(d).some((b) => PRO_BLOCKS.includes(b.type))) throw needPro('An email with a Countdown or Custom HTML block');
}
/** Uploaded images leave with their address on the file storage, when it has one. Everything else uses the public address of this site. */
async function cdn(d: EmailDoc): Promise<EmailDoc> { const t = JSON.stringify(d), ids = [...new Set([...t.matchAll(/\/api\/email\/assets\/([\da-f-]{36})/gi)].map((m) => m[1]))]; if (!ids.length) return d; const l = await q<{ id: string; url: string }>('select id, url from email_assets where id = any($1::uuid[]) and url is not null', [ids]); return l.length ? JSON.parse(l.reduce((s, a) => s.replaceAll(`"/api/email/assets/${a.id}"`, JSON.stringify(a.url)), t)) : d; }
export const imageOrigin = (origin: string) => (origin && process.env.ASSET_BASE_URL ? process.env.ASSET_BASE_URL.replace(/\/$/, '') : origin);
/** Nobody outside can open a preview deployment or this computer, so images there would stay empty for readers. */
export const imageHost = (origin: string): 'ok' | 'local' | 'preview' => { const o = imageOrigin(origin); return /^https?:\/\/(localhost|127\.|\[::1\])/.test(o) ? 'local' : process.env.VERCEL_ENV === 'preview' && !process.env.ASSET_BASE_URL ? 'preview' : 'ok'; };
export const compile = async (d0: EmailDoc, origin0: string, platform: Platform = 'html') => { const d = origin0 ? await cdn(d0) : d0, origin = imageOrigin(origin0); const w = DIALECTS[platform].when; return renderEmail(d, { origin, when: w ? (s, x) => w(s.when!.tag, s.when!.is, x) : undefined }); };
/** A button to a page that this platform does not have would stay behind as an empty colored shape. It goes before anything is drawn. */
const linked = (d: EmailDoc, platform: Platform, unsub?: string): EmailDoc => { const has: Record<string, string | undefined> = DIALECTS[platform].links ?? {}, dead = (b: Block) => b.type === 'button' && /^\{\{(preferences_url|view_url)(\|[^{}]*)?\}\}$/.test(b.href) && (platform === 'html' ? unsub !== 'keep' : !has[/\w+/.exec(b.href)![0]]); return allBlocks(d).some(dead) ? { ...d, sections: d.sections.map((s) => ({ ...s, cols: s.cols.map((c) => ({ ...c, blocks: c.blocks.filter((b) => !dead(b)) })) })) } : d; };
/** HTML for a platform: compiled, with merge tags and conditions in its own syntax. */
export async function htmlFor(d0: EmailDoc, origin: string, platform: Platform, unsub?: string) {
  const d = linked(d0, platform, unsub);
  const t = translate((await compile(d, origin, platform)).html, platform), body = settle(t.text, d, platform, t.missing, unsub), text = translate(toText(d), platform);
  return { html: body.text, missing: body.missing, bytes: Buffer.byteLength(body.text), subject: translate(d.subject, platform).text, preheader: translate(d.preheader, platform).text, text: settle(text.text, d, platform, text.missing, unsub).text };
}
/**
 * A link that nobody fills would reach readers as a dead tag. Unsubscribing uses the address the person gave, or else an email to the sender. The other links are left out.
 * Plain HTML has no platform behind it, so there the tags count as unfilled too, unless the person says that their own system fills them (`keep`).
 */
function settle(s: string, d: EmailDoc, platform: Platform, missing: string[], unsub?: string): { text: string; missing: string[] } {
  const gone = new Set(missing); if (platform === 'html') { if (unsub === 'keep') return { text: s, missing }; if (s.includes('{{unsubscribe_url')) gone.add('unsubscribe_url'); } const mail = d.sender.replyTo || d.sender.email, bye = gone.has('unsubscribe_url') ? (platform === 'html' && unsub ? unsub : mail ? `mailto:${mail}?subject=Unsubscribe` : '') : '';
  const out = (bye ? s.replace(/\{\{unsubscribe_url(\|[^{}]*)?\}\}/g, bye.replace(/&/g, '&amp;').replace(/"/g, '&quot;')) : s).replace(/<a\b[^>]*href="\{\{(?:preferences_url|view_url)(?:\|[^{}]*)?\}\}"[^>]*>[\s\S]*?<\/a>/g, '')
    /* The same in plain text, where a link reads as its label and the address in brackets. */
    .replace(/(^|[ \t\u00a0]{2,})(?:(?![ \t\u00a0]{2})[^\n({])*\(\{\{(?:preferences_url|view_url)(?:\|[^{}]*)?\}\}\)/gm, '').replace(/^[^\n:<]*: \{\{(?:preferences_url|view_url)(?:\|[^{}]*)?\}\}$/gm, ''); if (bye) gone.delete('unsubscribe_url'); return { text: out, missing: [...gone] };
}
/** HTML with sample values, for previews and single test sends. */
export async function htmlSample(d: EmailDoc, origin: string, dark = false, who: ContactId = 'full') { const r = await renderEmail(d, { origin, dark }); return { ...r, html: fillSamples(r.html.replace(/(<img\b[^>]*\ssrc=")\{\{[\w.]+\}\}"/g, `$1${origin}${SAMPLE_PHOTO}"`), who), subject: fillSamples(d.subject, who) }; }
const PUB = join(process.cwd(), 'public');
export async function imageBytes(src: string): Promise<{ data: Uint8Array; ext: string } | null> {
  const a = /^\/api\/email\/assets\/([\w-]{36})/.exec(src); if (a) { const [r] = await q<Stored & { mime: string }>('select bytes, mime, store, key, url from email_assets where id = $1', [a[1]]), data = r && (await getFile(r)); return data ? { data, ext: r.mime.split('/')[1].replace('jpeg', 'jpg') } : null; }
  const code = qrOf(src); if (code !== null) try { return { data: qrPng(code), ext: 'png' }; } catch { return null; }
  if (src.startsWith('/api/email/fx?')) { const b = fxPng(src.slice(14)); return b ? { data: b, ext: 'png' } : null; }
  if (!src.startsWith('/email/')) return null; const f = normalize(join(PUB, src.split('?')[0])); if (!f.startsWith(join(PUB, 'email'))) return null; try { return { data: new Uint8Array(await readFile(f)), ext: f.split('.').pop()! }; } catch { return null; }
}
export async function exportEmail(d: EmailDoc, o: { name: string; format: ExportFormat; platform?: Platform; origin: string; section?: string; /** Address of the unsubscribe page for plain HTML, or `keep`. */ unsub?: string }): Promise<OutFile> { if (o.format !== 'json') d = visible(d);
  const n = slug(o.name), p = o.platform ?? 'html', file = (name: string, type: string, data: string | Uint8Array, missing?: string[]): OutFile => ({ name, type, data, missing, bytes: typeof data === 'string' ? Buffer.byteLength(data) : data.length });
  switch (o.format) {
    case 'html': { const r = await htmlFor(d, o.origin, p, o.unsub); return file(`${n}${p === 'html' ? '' : `-${p}`}.html`, 'text/html', r.html, r.missing); }
    case 'mjml': { d = linked(d, p, o.unsub); const r = await compile(d, o.origin, p), t = translate(r.mjml, p), x = settle(t.text, d, p, t.missing, o.unsub); return file(`${n}.mjml`, 'text/plain', x.text, x.missing); }
    case 'text': { const y = translate(toText(d), p), t = settle(y.text, d, p, y.missing, o.unsub); return file(`${n}.txt`, 'text/plain', t.text, t.missing); }
    case 'json': return file(`${n}.email.json`, 'application/json', JSON.stringify({ format: 'gr8r-email/1', name: o.name, doc: d }, null, 1));
    case 'tokens': return file(`${n}.tokens.json`, 'application/json', JSON.stringify(toTokens(d), null, 2));
    case 'framer': { d = baked(d); const s = d.sections.find((x) => x.id === o.section) ?? d.sections.find((x) => x.cols.some((c) => c.blocks.some((b) => b.type === 'heading'))) ?? d.sections[0]; if (!s) throw new HttpError(400, 'The email is empty.', 'invalid'); const r = toFramer(d, s, o.origin); return file(`${r.name}.tsx`, 'text/plain', r.code); }
    case 'figma': { d = baked(d); const f = toFigma(d, o.name, ''), pics: Record<string, string> = {}; for (const b of allBlocks(d)) { const src = b.type === 'image' || b.type === 'logo' ? b.src : undefined; if (src && !pics[src]) { const i = await imageBytes(src); if (i) pics[src] = Buffer.from(i.data).toString('base64'); } } return file(`${n}.figma.json`, 'application/json', JSON.stringify({ ...f, images: pics })); }
    case 'zip': { d = linked(d, p, o.unsub);
      const files: Record<string, Uint8Array> = {}, r = await htmlFor(d, '', p, o.unsub); let html = r.html, k = 0; const seen = new Set<string>();
      for (const m of html.matchAll(/(?:src|background|url\(['"]?)=?"?(\/(?:email|api\/email\/assets)\/[\w./-]+)/g)) { const src = m[1]; if (seen.has(src)) continue; seen.add(src); const i = await imageBytes(src); if (!i) continue; const f = `images/${src.startsWith('/email') ? src.split('/').pop() : `image-${++k}.${i.ext}`}`; files[f] = i.data; html = html.split(src).join(f); }
      for (const raw of new Set([...html.matchAll(/\/api\/email\/(?:fx|qr)\?[^"')\s]+/g)].map((m) => m[0]))) { const i = await imageBytes(raw.replace(/&amp;/g, '&')); if (!i) continue; const f = `images/image-${++k}.png`; files[f] = i.data; html = html.split(raw).join(f); }
      html = html.replace(/(src=")\/api\//g, `$1${o.origin}/api/`); files['index.html'] = strToU8(html); files['email.txt'] = strToU8(r.text); files['email.mjml'] = strToU8(settle(translate((await compile(d, o.origin, p)).mjml, p).text, d, p, [], o.unsub).text); files['email.json'] = strToU8(JSON.stringify({ format: 'gr8r-email/1', name: o.name, doc: d }, null, 1));
      files['README.txt'] = strToU8(`${o.name}\n\nSubject: ${d.subject}\nPreheader: ${d.preheader}\n\nindex.html   The email. Images point to the images folder.\nemail.txt    Plain text part.\nemail.mjml   MJML source.\nemail.json   Opens again in Gr8r Email Studio.\n\nMost platforms accept this ZIP as an upload. If yours does not, upload the images first and replace their addresses.\n`); return file(`${n}.zip`, 'application/zip', zipSync(files, { level: 6 }), r.missing);
    }
  }
}
