import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { FIRST, IDEAS, MENU, PICKER, PICKER_KINDS, REPAIRS, SIX, TOOLS } from '../components/site/home';
import { OUR_TOOLS, SENDERS } from '../lib/email/connect';
import { exportEmail, FORMATS as MADE, htmlSample } from '../lib/email/export';
import { FIXES } from '../lib/email/fix';
import { templateById } from '../lib/email/templates';
import { CATEGORIES, TEMPLATE_META } from '../lib/email/templates/meta';
import { CODE, FORMATS, SAMPLES } from '../lib/site/code';
import { MAKER, NAME } from '../components/layout/logo';
import { APPS } from '../components/site/apps';
import { simulate } from '../lib/email/simulate';
import { FEATURES, OVERVIEW } from '../lib/site/content';
const root = resolve(import.meta.dirname, '..'), flat = (s: string) => s.replace(/\s+/g, ''), read = (p: string) => readFileSync(join(root, p), 'utf8');
/** The website shows a part of a real export. If the export changes, the picture of it has to change too. */
test('the code on the website is what the export writes', async () => {
  const { html } = await htmlSample(templateById('product-announcement'), 'https://example.com'), real = flat(html), parts = flat(CODE).split(/(?<=>)|(?<=;)/).filter((x) => x.length > 3); assert.ok(parts.length > 20);
  for (const p of parts) assert.ok(real.includes(p.replace(/;?">$/, '')), `not in a fresh export: ${p}`);
  assert.equal(`${Math.floor(html.length / 1024)} KB`, '17 KB', 'the size in the first window');
});
test('the website offers exactly the formats that the export has', () => assert.deepEqual(FORMATS.map((f) => f[0]).sort(), [...MADE].sort()));
test('every line in the other formats is a line of a fresh export', async () => {
  const d = templateById('product-announcement'); assert.deepEqual(Object.keys(SAMPLES).sort(), [...MADE].sort());
  for (const format of MADE) if (format !== 'html') { const { data } = await exportEmail(d, { name: 'Autumn launch', format, origin: 'https://example.com', section: d.sections[0].id }), real = flat(typeof data === 'string' ? data : Buffer.from(data).toString('latin1')); for (const l of SAMPLES[format][1].split('\n').map(flat)) assert.ok(real.includes(l), `${format}, not in a fresh export: ${l}`); }
});
test('every template on the home page exists, with its picture, and none is shown in two lists', () => {
  for (const id of [...SIX, ...FIRST, ...PICKER, ...IDEAS.map((x) => x[2])]) { assert.ok(TEMPLATE_META.some((m) => m.id === id), id); assert.ok(existsSync(join(root, `public/email/previews/${id}.webp`)), id); } assert.equal(new Set([...SIX, ...FIRST, ...PICKER.slice(1)]).size, SIX.length + FIRST.length + PICKER.length - 1, 'no design twice'); for (const k of PICKER_KINDS) assert.ok((CATEGORIES as readonly string[]).includes(k), k);
});
test('what the home page says about the product is what the product does', () => {
  const home = read('components/site/home.tsx'), editor = read('components/email/editor.tsx'); for (const [name, keys] of MENU.flat()) assert.ok(editor.includes(`'${name}'`) && editor.includes(`'${keys}'`), name);
  for (const t of TOOLS) assert.ok(OUR_TOOLS.some((o) => o[0] === t), t); assert.deepEqual(Object.keys(REPAIRS).sort(), Object.keys(FIXES).sort()); assert.match(home, /Five kinds of mistake/); assert.equal(Object.keys(FIXES).length, 5);
  const checks = read('lib/email/validate.ts').match(/add\('(error|warn|tip)'/g)!.length; assert.ok(checks >= 50, `50 checks are promised, ${checks} are there`); assert.ok(SENDERS.every((x) => ['svg', 'png'].some((e) => existsSync(join(root, `public/email/logos/${x.id}.${e}`)))));
});
/** Every place in the code where people can read a name. */
const sources = (dir: string): string[] => readdirSync(join(root, dir), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(tsx?|css|html|js|json)$/.test(f.name)).map((f) => join(f.parentPath, f.name));
test('the product has one name everywhere, and the studio behind it is named as the maker', () => {
  assert.equal(NAME, 'Letterplate'); assert.equal(MAKER, 'Gr8r Studio'); const old = ['app', 'components', 'lib', 'plugins', 'scripts'].flatMap(sources).filter((f) => /Gr8r Email|Email Studio/.test(readFileSync(f, 'utf8'))); assert.deepEqual(old, [], 'the old name'); for (const f of ['components/site/frame.tsx', 'components/auth/page.tsx', 'components/layout/shell.tsx', 'components/email/viewer.tsx']) assert.match(read(f), /<Credit/, f);
  const path = /M7\.700[^"]+/.exec(read('components/layout/logo.tsx'))![0]; assert.ok(read('public/icon.svg').includes(path), 'the icon of the tab is the same sign'); assert.ok(read('scripts/build-share.ts').includes(path), 'and so is the one on the share pictures');
});
test('every part of the product tour has four things to say', () => { assert.equal(OVERVIEW.length, 4); for (const f of FEATURES) { assert.equal(f.points.length, 3, f.id); assert.ok(f.title && f.text && existsSync(join(root, `public/site/${f.picture}.webp`)), f.id); } });
test('what the website says about a mail app is what the simulation does to an email', () => {
  const made = '<html><head><link href="https://fonts.googleapis.com/css2?family=Lora"><style>@media (prefers-color-scheme: dark) { .a { color: #fff } }</style></head><body>x</body></html>', of = { gmail: 'gmail', apple: 'apple', outlook: 'outlook' } as const;
  for (const a of APPS) { const day = simulate(made, made, of[a.id], false), night = simulate(made, made, of[a.id], true), says = Object.fromEntries(a.facts) as Record<string, string>; assert.equal(a.facts.length, 4); assert.equal(says['Web fonts'] === 'Kept', day.includes('fonts.googleapis'), `${a.name}, fonts`); assert.equal(says['Your dark colors'] === 'Used', night.includes('prefers-color-scheme: dark'), `${a.name}, dark`); assert.equal(says['Round corners'] === 'Kept', !day.includes('border-radius:0'), `${a.name}, corners`); assert.equal(says.Gradients === 'Kept', !day.includes('background-image:none'), `${a.name}, gradients`); for (const n of ['', '-under']) assert.ok(existsSync(join(root, `public/site/client-${a.id}${n}.webp`)), a.id + n); }
});
