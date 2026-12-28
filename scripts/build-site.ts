/** Takes the pictures of the product for the website: public/site/*.webp. It starts the built app with an empty database of its own, so nothing private can be in them. Needs `npm run build` first. */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { templateById } from '../lib/email/templates';
import { blankBrand } from '../lib/email/brand';
import { newUser, playwright, serve } from '../tests/e2e/helpers';
const out = join(resolve(import.meta.dirname, '..'), 'public/site'), only = process.argv.slice(2); mkdirSync(out, { recursive: true });
const s = await serve(), b = await playwright().chromium.launch(), u = await newUser(s.base), [name, value] = u.cookie().split('; ').find((c) => c.startsWith('gr8r_email_session'))!.split('=');
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' }); await ctx.addCookies([{ name, value, url: s.base }]); await ctx.addInitScript(() => { localStorage.setItem('gr8r.look', JSON.stringify({ theme: 'light' })); });
const p = await ctx.newPage(), keep = async (n: string, w = 1440) => { await sharp(await p.screenshot()).resize(w).webp({ quality: 82 }).toFile(join(out, `${n}.webp`)); console.log(n); }, want = (n: string) => !only.length || only.includes(n), open = async (t: string) => (await u.c('email/designs', 'POST', { name: 'Autumn launch', template: t })).data.design.id as string;
try {
  const id = await open('product-announcement'); await u.c('email/brands', 'POST', { data: { ...blankBrand(), name: 'Sample brand', primary: '#14342b', secondary: '#5b6a64', accent: '#0f7a5a', background: '#ffffff' } });
  if (want('editor')) { await p.goto(`${s.base}/editor/${id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200); const h = p.locator('.em-page h1, .em-page h2').first(); if (await h.count()) await h.click(); await p.waitForTimeout(500); await keep('editor'); }
  if (want('brand')) { await p.goto(`${s.base}/brand`, { waitUntil: 'networkidle' }); await p.waitForTimeout(600); await keep('brand'); }
  if (want('preview')) { await p.goto(`${s.base}/editor/${id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800); await p.getByRole('button', { name: 'Preview', exact: true }).first().click(); await p.waitForTimeout(2500); await keep('preview'); await p.keyboard.press('Escape'); }
  if (want('export')) { await p.goto(`${s.base}/editor/${id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800); await p.getByRole('button', { name: 'More actions' }).click(); await p.getByRole('button', { name: 'Export', exact: true }).last().click(); await p.waitForTimeout(1200); await keep('export'); }
  if (want('campaigns')) { await p.goto(`${s.base}/campaigns`, { waitUntil: 'networkidle' }); await p.waitForTimeout(600); await keep('campaigns'); }
  /* The same email the way three mail programs show it, from the export route that people use. */
  if (want('clients')) { const q = await b.newPage({ viewport: { width: 700, height: 860 }, deviceScaleFactor: 2 }), html = await (await fetch(`${s.base}/api/email/export`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ doc: templateById('agency-newsletter'), name: 'x', format: 'html', platform: 'html' }) })).text(); for (const [n, change] of [['gmail', (h: string) => h.replace(/font-family:[^;"]+/g, 'font-family:Helvetica,Arial')], ['apple', (h: string) => h], ['outlook', (h: string) => h.replace(/border-radius:[^;"]+/g, 'border-radius:0').replace(/box-shadow:[^;"]+/g, 'box-shadow:none').replace(/font-family:[^;"]+/g, 'font-family:Arial')]] as const) { await q.setContent(change(html), { waitUntil: 'networkidle' }); await sharp(await q.screenshot()).resize(900).webp({ quality: 82 }).toFile(join(out, `client-${n}.webp`)); console.log(n); } await q.close(); }
} finally { await b.close(); await s.stop(); }
