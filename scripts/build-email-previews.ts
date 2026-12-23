/** Compiles every template to its final HTML and photographs it at desktop and phone width.  npx tsx scripts/build-email-previews.ts [id ...] */
import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import sharp from 'sharp';
import { countdownGif } from '../lib/email/countdown';
import { htmlSample } from '../lib/email/export';
import { templateById } from '../lib/email/templates';
import { TEMPLATE_META } from '../lib/email/templates/meta';
const { chromium } = createRequire(import.meta.url)('playwright') as { chromium: { launch(): Promise<any> } } // eslint-disable-line @typescript-eslint/no-explicit-any

async function main() {
  const pages = new Map<string, string>(), srv = createServer((q, r) => { const u = new URL(q.url!, 'http://x'), p = pages.get(u.pathname); r.setHeader('Access-Control-Allow-Origin', '*'); if (p) return void r.setHeader('Content-Type', 'text/html; charset=utf-8').end(p); if (u.pathname === '/api/email/countdown') return void r.setHeader('Content-Type', 'image/gif').end(countdownGif(Date.now() + 1.6 * 864e5, Date.now(), `#${u.searchParams.get('fg')}`, `#${u.searchParams.get('bg')}`, 1)); const f = `public${decodeURIComponent(u.pathname)}`; if (!existsSync(f)) { console.log('missing', u.pathname); return void r.writeHead(404).end(); } createReadStream(f).pipe(r); });
  await new Promise<void>((k) => srv.listen(0, k)); const at = `http://localhost:${(srv.address() as AddressInfo).port}`, only = process.argv.slice(2), list = TEMPLATE_META.filter((t) => !only.length || only.includes(t.id)), b = await chromium.launch();
  const work = async () => { for (let t = list.shift(); t; t = list.shift()) { const d = templateById(t.id); pages.set(`/${t.id}`, (await htmlSample(d, at)).html); for (const [w, sfx, dpr] of [[Math.max(700, d.theme.width + 40), '', 2], [375, '-m', 2]] as const) { const c = await b.newContext({ viewport: { width: w, height: 400 }, deviceScaleFactor: dpr }), p = await c.newPage(); await p.goto(`${at}/${t.id}`, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) console.log(`${t.id}${sfx} is ${over}px too wide`); const raw = await p.screenshot({ fullPage: true }), m = await sharp(raw).metadata(); await sharp(raw).resize({ width: Math.round(m.width! * .6) }).webp({ quality: 78, effort: 5 }).toFile(`public/email/previews/${t.id}${sfx}.webp`); await c.close(); } } };
  await Promise.all([work(), work(), work(), work()]); await b.close(); srv.close();
}
void main();
