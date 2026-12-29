/** The public website: every page has its own address, title and share picture, and nothing on it is invented. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { CATEGORIES, TEMPLATE_META } from '@/lib/email/templates/meta';
import { slugOf } from '@/lib/site/content';
import { fakes } from '../fakes';
import { setup } from './browser';
import { client, newUser, root } from './helpers';
type P = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let f: Awaited<ReturnType<typeof fakes>>; const x = setup(async () => (f = await fakes()).env); after(async () => f?.stop());
const MAIN = ['/', '/features', '/templates', '/pricing', '/contact', '/terms', '/privacy', '/refunds', '/cookies', '/template-license', '/help', '/about', '/changelog', '/status', '/blog', '/sell'], head = async (path: string) => { const r = await fetch(x.base + path, { redirect: 'manual' }), h = await r.text(), one = (re: RegExp) => re.exec(h)?.[1] ?? ''; return { status: r.status, h, title: one(/<title>([^<]*)/), about: one(/<meta name="description" content="([^"]*)/), canon: one(/<link rel="canonical" href="([^"]*)/), image: one(/<meta property="og:image" content="([^"]*)/), robots: one(/<meta name="robots" content="([^"]*)/) }; };
test('every page has a title, a description, a canonical address and a share picture of its own', async () => {
  const paths = [...MAIN, ...CATEGORIES.map((c) => `/templates/${slugOf(c)}`), ...TEMPLATE_META.map((t) => `/templates/${t.id}`)], titles = new Set<string>(); for (const p of paths) { const d = await head(p); assert.equal(d.status, 200, p); assert.ok(d.title && d.about, p); assert.equal(d.canon, `${x.base}${p === '/' ? '' : p}`, p); assert.match(d.image, /\/share\/[\w-]+\.jpg$/, p); assert.ok(existsSync(join(root, 'public', new URL(d.image).pathname)), d.image); assert.ok(!titles.has(d.title), `twice: ${d.title}`); titles.add(d.title); assert.ok(!/—/.test(d.h.replace(/<script[\s\S]*?<\/script>/g, '')), `long dash on ${p}`); }
  assert.match((await head('/templates/product-announcement')).image, /product-announcement\.jpg$/);
});
test('the sitemap lists the public pages under the address of the site, and robots keeps the app out', async () => {
  const s = await (await fetch(`${x.base}/sitemap.xml`)).text(), l = [...s.matchAll(/<loc>([^<]+)/g)].map((m) => m[1]); assert.ok(l.every((u) => u.startsWith(x.base))); for (const p of ['/', '/pricing', '/templates/newsletter', ...TEMPLATE_META.map((t) => `/templates/${t.id}`)]) assert.ok(l.includes(x.base + p), p); assert.ok(!l.some((u) => /^\/(app|terms|signin|editor|blog)(\/|$)/.test(u.slice(x.base.length))), 'no app pages, no placeholders and no empty pages'); for (const u of l) assert.equal((await fetch(u, { redirect: 'manual' })).status, 200, u);
  const r = await (await fetch(`${x.base}/robots.txt`)).text(); for (const p of ['/app', '/editor', '/api/', '/signin']) assert.ok(r.includes(`Disallow: ${p}`), p);
});
test('legal pages are drafts or placeholders and say so, search engines stay out, and Pro cannot be bought', async () => {
  for (const p of ['/terms', '/privacy', '/refunds', '/cookies']) { const d = await head(p); assert.match(d.h, /Draft, not in force yet/, p); assert.match(d.h, /<mark>\[OWNER TO DECIDE/, p); assert.doesNotMatch(d.h, /In force since/, p); assert.match(d.robots, /noindex/, p); } { const d = await head('/template-license'); assert.match(d.h, /Placeholder\. This text is not final\./); assert.match(d.robots, /noindex/); } assert.match((await head('/pricing')).h, /Not on sale yet/); const u = await newUser(x.base), r = await u.c('billing/checkout', 'POST', {}); assert.equal(r.status, 503); assert.match(r.data.error, /No charge was made/);
});
test('old addresses still lead somewhere, and a signed in person goes straight to the app', async () => {
  const to = async (p: string, cookie = '') => { const r = await fetch(x.base + p, { redirect: 'manual', headers: { cookie } }); return [r.status, (r.headers.get('location') ?? '').replace(x.base, '')]; };
  assert.deepEqual(await to('/pro'), [308, '/pricing']); assert.deepEqual(await to('/signup'), [308, '/signin']); assert.deepEqual(await to('/templates?tab=mine'), [307, '/app/templates?tab=mine']); assert.deepEqual(await to('/marketing/templates'), [307, '/app/templates']); assert.deepEqual(await to('/', 'gr8r_in=1'), [307, '/app']); assert.equal((await to('/?site=1', 'gr8r_in=1'))[0], 200); assert.equal((await fetch(`${x.base}/templates/nothing-here`)).status, 404);
  const p: P = await x.page(); await p.goto('/no-such-page'); await p.getByRole('heading', { name: 'This page does not exist' }).waitFor(); await p.getByRole('navigation', { name: 'Main' }).waitFor(); await p.context().close();
});
test('the contact form becomes a ticket, and the answer waits in the app', async () => {
  const p: P = await x.page(); await p.goto('/contact'); await p.getByLabel('Your name').fill('Cora'); await p.getByLabel('Email address').fill('cora@example.com'); await p.getByLabel('Your message').fill('The export button does nothing for me.'); await p.getByRole('button', { name: 'Send message' }).click(); await p.getByText('We have your message').waitFor(); await p.getByText(/Its number is 1\d{3}/).waitFor(); await p.context().close();
  const bot = client(x.base), r = await bot('support/new', 'POST', { name: 'B', email: 'b@example.com', topic: 'help', body: 'Buy cheap things here now', website: 'http://spam.example' }); assert.equal(r.status, 201); assert.equal(r.data.number, 0, 'a program gets nothing');
  const u = await newUser(x.base), other = await newUser(x.base), t = (await u.c('support/new', 'POST', { name: 'Ada', email: u.email, topic: 'bug', body: 'My brand kit does not load.' })).data; assert.ok(t.id); assert.equal((await other.c(`support/one?id=${t.id}`)).status, 404, 'nobody reads the messages of somebody else'); await u.c('support/close', 'POST', { id: t.id }); await u.c('support/reply', 'POST', { id: t.id, body: 'It still happens.' }); const l = (await u.c('support/list')).data.tickets; assert.equal(l.length, 1); assert.equal(l[0].state, 'open', 'writing again opens it');
});
test('the website works on a phone: a menu, no sideways scrolling, and a template opens in the editor', async () => {
  const p: P = await x.page({ viewport: { width: 390, height: 844 } }); for (const path of [...MAIN, '/templates/newsletter', '/templates/magazine', '/signin']) { await p.goto(path); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, path); }
  await p.goto('/'); await p.getByRole('button', { name: /menu/i }).click(); await p.getByRole('link', { name: 'Pricing' }).first().click(); await p.waitForURL(/\/pricing$/); await p.goto('/templates/minimal-welcome'); await p.getByRole('link', { name: 'Use this template' }).click(); await p.waitForURL(/\/editor\/local-/, { timeout: 15000 }); await p.context().close();
});
test('the film on the home page plays when it is seen, stops with a button, and waits for people who asked for less motion', async () => {
  const p = await x.page(), film = p.locator('video'), going = () => film.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0); await p.goto('/'); assert.equal(await going(), false, 'nobody sees it yet'); await film.scrollIntoViewIfNeeded(); await p.waitForFunction(() => { const v = document.querySelector('video')!; return !v.paused && v.currentTime > 0; }); await p.getByRole('button', { name: 'Stop the film' }).click(); assert.equal(await going(), false); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await film.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); assert.equal(await going(), false, 'it stays stopped'); await p.context().close();
  const q = await x.page({ reducedMotion: 'reduce' }); await q.goto('/'); await q.locator('video').scrollIntoViewIfNeeded(); await q.waitForTimeout(600); assert.equal(await q.locator('video').evaluate((v: HTMLVideoElement) => v.paused), true); await q.getByRole('button', { name: 'Play the film' }).click(); await q.getByRole('button', { name: 'Stop the film' }).waitFor(); await q.context().close();
});
test('the pages can be used by everyone', async () => {
  const p: P = await x.page(); for (const path of ['/', '/templates', '/templates/magazine', '/pricing', '/contact', '/terms', '/sell', '/help', '/signin']) { await p.goto(path); await p.addScriptTag({ path: join(root, 'node_modules/axe-core/axe.min.js') }); const v = await p.evaluate(() => (window as P).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }).then((r: P) => r.violations.map((q: P) => `${q.id}: ${q.nodes.slice(0, 3).map((n: P) => n.target.join(' ')).join(', ')}`))); assert.deepEqual(v, [], path); } await p.context().close(); assert.deepEqual(x.errors, []);
});
