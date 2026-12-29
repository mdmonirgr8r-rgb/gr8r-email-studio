/** Takes one email apart for the website: public/site/layers/*.webp. The same export is photographed five times, and each time only one part of it is visible, so the layers fit on each other to the pixel. Needs `npm run build` first. */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { htmlSample } from '../lib/email/export';
import { templateById } from '../lib/email/templates';
import { playwright, serve } from '../tests/e2e/helpers';
const out = join(resolve(import.meta.dirname, '..'), 'public/site/layers'); mkdirSync(out, { recursive: true });
const HIDE = '*{color:transparent!important;background:none!important;background-color:transparent!important;border-color:transparent!important;text-decoration-color:transparent!important}img{visibility:hidden!important}', BUTTON = 'a[style*="inline-block"]';
/** What stays visible in each picture. */
const LAYERS: Record<string, string> = {
  table: `${HIDE}table{outline:1.5px solid #fff!important;outline-offset:-1px}td{outline:1px solid rgb(255 255 255/.55)!important;outline-offset:-1px}`,
  picture: `${HIDE}img{visibility:visible!important}`,
  words: `${HIDE.replace('color:transparent!important;', '')}td:has(> ${BUTTON}) *{color:transparent!important}`,
  button: `${HIDE}td:has(> ${BUTTON}){background:#2b1400!important}td:has(> ${BUTTON}) *{color:#fff!important}`,
  whole: '',
};
const s = await serve({}), b = await playwright().chromium.launch();
try {
  const { html } = await htmlSample(templateById('product-announcement'), s.base), p = await b.newPage({ viewport: { width: 620, height: 1200 }, deviceScaleFactor: 2 }); await p.route('**/layer', (r: any) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })); // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const [name, css] of Object.entries(LAYERS)) { await p.goto(`${s.base}/layer`, { waitUntil: 'networkidle' }); if (css) await p.addStyleTag({ content: css }); await p.evaluate(() => document.fonts.ready); const png = await p.screenshot({ omitBackground: true, fullPage: true }), m = await sharp(png).metadata(); await sharp(png).resize(820).webp({ quality: 84, alphaQuality: 90 }).toFile(join(out, `${name}.webp`)); console.log(name, m.width, m.height); }
} finally { await b.close(); await s.stop(); }
