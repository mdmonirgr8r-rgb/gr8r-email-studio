/** Builds what the countdown and the review block draw with: the letters for the end of a countdown, star ratings and a neutral portrait.
 *  npx tsx scripts/build-email-letters.ts */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deflateSync } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)('playwright') as { chromium: { launch(): Promise<any> } }; // eslint-disable-line @typescript-eslint/no-explicit-any
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCharCode(a + i)), CHARS = [...range(33, 126), ...range(161, 172), ...range(174, 255), '\u2018', '\u2019', '\u201c', '\u201d', '\u2026', '\u20ac'];
async function main() {
  const b = await chromium.launch(), p = await b.newPage(), font = readFileSync('node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.woff2').toString('base64');
  await p.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font})}body{font-family:G}</style><p>a</p>`); await p.evaluate(() => (document as any).fonts.load('56px G')); // eslint-disable-line @typescript-eslint/no-explicit-any
  const out: Record<string, { w: number; d: string }> = {};
  for (const c of CHARS) { const g: { w: number; a: number[] } = await p.evaluate(`(() => { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), t = ${JSON.stringify(c)}; g.font = '56px G'; const w = Math.max(1, Math.ceil(g.measureText(t).width)); c.width = w; c.height = 72; g.font = '56px G'; g.textBaseline = 'alphabetic'; g.fillText(t, 0, 54); return { w, a: [...g.getImageData(0, 0, w, 72).data].filter((_, i) => i % 4 === 3) }; })()`); out[c] = { w: g.w, d: deflateSync(Buffer.from(g.a), { level: 9 }).toString('base64') }; }
  writeFileSync('lib/email/letters.json', JSON.stringify(out));
  const shot = async (html: string, w: number, h: number, name: string) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>*{margin:0;padding:0}svg,div{display:block}</style>${html}`); await p.waitForTimeout(80); await p.screenshot({ path: `public/email/art/${name}.png`, omitBackground: true }); };
  /* The same five stars, with the ones that were not given in gray. */ const five = `data:image/png;base64,${readFileSync('public/email/art/stars.png').toString('base64')}`; for (let n = 1; n < 5; n++) await shot(`<div style="position:relative;width:336px;height:60px"><img src="${five}" style="position:absolute;clip-path:inset(0 ${336 - n * 69 + 3}px 0 0)"><div style="position:absolute;inset:0 0 0 ${n * 69 - 3}px;background:#c9cad0;-webkit-mask:url(${five}) ${-(n * 69 - 3)}px 0 no-repeat"></div></div>`, 336, 60, `stars-${n}`);
  await shot('<svg width="192" height="192" viewBox="0 0 64 64"><rect width="64" height="64" fill="#E4E5E9"/><circle cx="32" cy="25" r="10.5" fill="#A9ABB3"/><path d="M11 64c0-12 9.500-20 21-20s21 8 21 20z" fill="#A9ABB3"/></svg>', 192, 192, 'person'); await b.close();
}
void main();
