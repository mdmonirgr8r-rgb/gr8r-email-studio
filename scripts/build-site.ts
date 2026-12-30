/** Takes the pictures of the product for the website: public/site/*.webp. It starts the built app with an empty database of its own, so nothing private can be in them. Needs `npm run build` first. */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { htmlSample } from '../lib/email/export';
import { simulate } from '../lib/email/simulate';
import { templateById } from '../lib/email/templates';
import { blankBrand } from '../lib/email/brand';
import { newUser, playwright, sendable, serve, stripeEvent } from '../tests/e2e/helpers';
import { fakes } from '../tests/fakes';
const out = join(resolve(import.meta.dirname, '..'), 'public/site'), only = process.argv.slice(2); mkdirSync(out, { recursive: true });
const f = await fakes(), s = await serve({ ...f.env, ...f.house }), b = await playwright().chromium.launch(), u = await newUser(s.base), [name, value] = u.cookie().split('; ').find((c) => c.startsWith('gr8r_email_session'))!.split('=');
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'dark' }); await ctx.addCookies([{ name, value, url: s.base }]); /* The website is dark, so the product is shown in its dark look. */ await ctx.addInitScript(() => { localStorage.setItem('gr8r.theme', JSON.stringify({ theme: 'dark' })); });
const p = await ctx.newPage(), keep = async (n: string, w = 1440) => { await sharp(await p.screenshot()).resize(w).webp({ quality: 82 }).toFile(join(out, `${n}.webp`)); console.log(n); }, want = (n: string) => !only.length || only.includes(n), open = async (t: string) => (await u.c('email/designs', 'POST', { name: 'Autumn launch', doc: JSON.parse(JSON.stringify(sendable(templateById(t))).replaceAll('Road,Harbor Road 4', 'Road, Oslo')) })).data.design.id as string;
/* The email is ready to go out, so its pictures have the address that a published one has. */ await ctx.route('https://pictures.brand.com/**', async (r: any) => { const q = await fetch(`${s.base}/email/art/${r.request().url().split('/').pop()}`); await r.fulfill({ contentType: q.headers.get('content-type') ?? '', body: Buffer.from(await q.arrayBuffer()) }); }); // eslint-disable-line @typescript-eslint/no-explicit-any
try {
  const id = await open('product-announcement'); await u.c('email/brands', 'POST', { data: { ...blankBrand(), name: 'Sample brand', primary: '#14342b', secondary: '#5b6a64', accent: '#0f7a5a', background: '#ffffff' } });
  if (want('editor')) { await p.goto(`${s.base}/editor/${id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200); await p.getByRole('button', { name: 'Layers', exact: true }).first().click(); await p.locator('#em-page [data-kind="block"]').nth(2).click(); await p.mouse.move(350, 300); await p.waitForTimeout(500); await keep('editor'); }
  if (want('brand')) { await p.goto(`${s.base}/brand`, { waitUntil: 'networkidle' }); await p.waitForTimeout(600); await keep('brand'); }
  if (want('preview')) { await p.goto(`${s.base}/editor/${id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800); await p.getByRole('button', { name: 'Preview', exact: true }).first().click(); await p.getByLabel('Mail app').selectOption('outlook'); await p.waitForTimeout(2500); await keep('preview'); await p.keyboard.press('Escape'); }
  if (want('export')) { await p.goto(`${s.base}/editor/${id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800); await p.getByRole('button', { name: 'Send or export' }).click(); await p.getByRole('button', { name: /^Export/ }).last().click(); await p.waitForTimeout(1200); await keep('export'); }
  /* A campaign of a pretend shop, one step before somebody approves it. The mail service and the DNS are pretend too. */
  if (want('campaigns')) {
    await stripeEvent(s.base, 'checkout.session.completed', { client_reference_id: u.id, customer: 'cus_site', payment_status: 'paid' }); const d = (await u.c('sending/domains', 'POST', { name: 'news.brand.com' })).data.domain; f.state['txt:_gr8r.news.brand.com'] = d.records.find((r: { what: string }) => r.what === 'Proof').value; f.state['txt:_dmarc.news.brand.com'] = 'v=DMARC1; p=none;'; f.state.dom = 'verified'; await u.c('sending/domains', 'POST', { check: d.id });
    await u.c('audience/import', 'POST', { people: Array.from({ length: 40 }, (_, i) => ({ email: `reader${i}@readers.test`, first_name: 'Reader' })), where: 'Checkout of the shop', file: 'list.csv', asked: true }); const doc = (await u.c(`email/designs/${id}`)).data.design.doc; doc.sender = { name: 'Norr Light', email: 'hello@news.brand.com', replyTo: '' }; for (const x of doc.sections.at(-1).cols[0].blocks) if (x.type === 'text') x.html += '<br>{{sender_address}}';
    const e = (await u.c('email/designs', 'POST', { name: 'Autumn launch', doc })).data.design.id, k = (await u.c('email/campaigns', 'POST', { name: 'Autumn launch', design: e })).data.campaign.id; await u.c(`email/campaigns/${k}`, 'PATCH', { connection: 'gr8r', settings: { audience: 'all', audienceName: 'Everyone', address: 'Foundry Road 17, Oslo' } });
    await p.goto(`${s.base}/campaigns/${k}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800); await keep('campaigns');
  }
  /* One email for each mail app: the way the app shows it, and what is under the glass. The simulation is the one of the editor. */
  if (want('clients')) for (const [app, id, width, height, w, h] of [['gmail', 'magazine', 700, 856, 900, 1100], ['outlook', 'saas-welcome', 700, 856, 900, 1100], ['apple', 'order-confirmation', 390, 700, 780, 1400]] as const) {
    const { html } = await htmlSample(templateById(id), s.base), night = app === 'apple';
    for (const [n, body, scheme] of [['', simulate(html, html, app, false), 'light'], ['-under', simulate(html, html, 'apple', night), night ? 'dark' : 'light']] as const) { const q = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme: scheme }); await q.route('**/site-picture', (r: any) => r.fulfill({ contentType: 'text/html; charset=utf-8', body })); await q.goto(`${s.base}/site-picture`, { waitUntil: 'networkidle' }); await sharp(await q.screenshot()).resize(w, h, { fit: 'cover', position: 'top' }).webp({ quality: 82 }).toFile(join(out, `client-${app}${n}.webp`)); console.log(app + n); await q.close(); } // eslint-disable-line @typescript-eslint/no-explicit-any
  }
} finally { await b.close(); await s.stop(); await f.stop(); }
