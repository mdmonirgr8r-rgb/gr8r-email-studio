/** Makes the files of the press page: the sign as SVG and PNG, and the logo with its name as PNG. Run it after the logo changed: npx tsx scripts/build-press.ts */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { LETTER, NAME, PLATE } from '../components/layout/logo';
const { chromium } = createRequire(import.meta.url)('playwright'), out = 'public/press', font = readFileSync('node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2').toString('base64'); mkdirSync(out, { recursive: true });
const svg = (inner: string, size = 32) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">${inner}</svg>`;
const sign = `<path fill="#FE370B" d="${PLATE}"/><path fill="#fff" d="${LETTER}"/>`, black = `<path fill="#0c0c0c" fill-rule="evenodd" d="${PLATE}${LETTER}"/>`;
writeFileSync(`${out}/letterplate-sign.svg`, svg(sign, 512)); writeFileSync(`${out}/letterplate-sign-black.svg`, svg(black, 512));
const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 4 }), shot = async (name: string, html: string) => { await p.setContent(`<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font});font-weight:100 900}*{margin:0}body{background:transparent}#x{display:inline-flex;align-items:center;gap:15px;font:500 41px/64px G;letter-spacing:-.045em}svg{display:block}</style><span id="x">${html}</span>`); await p.evaluate(() => document.fonts.ready); await p.locator('#x').screenshot({ path: `${out}/${name}.png`, omitBackground: true }); };
await shot('letterplate-sign', svg(sign, 256)); await shot('letterplate-sign-black', svg(black, 256));
for (const [k, c] of [['white', '#fafafa'], ['black', '#0c0c0c']] as const) await shot(`letterplate-logo-${k}`, `${svg(sign, 64)}<span style="color:${c}">${NAME}</span>`);
await b.close(); console.log(`Files in ${out}`);
