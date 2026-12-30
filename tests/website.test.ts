import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { FIRST, IDEAS, MENU, REPAIRS, SIX, TOOLS } from '../components/site/home';
import { OUR_TOOLS, SENDERS } from '../lib/email/connect';
import { exportEmail, FORMATS as MADE, htmlSample } from '../lib/email/export';
import { FIXES } from '../lib/email/fix';
import { templateById } from '../lib/email/templates';
import { TEMPLATE_META } from '../lib/email/templates/meta';
import { CODE, FORMATS, SAMPLES } from '../lib/site/code';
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
  for (const id of [...SIX, ...FIRST, ...IDEAS.map((x) => x[2])]) { assert.ok(TEMPLATE_META.some((m) => m.id === id), id); assert.ok(existsSync(join(root, `public/email/previews/${id}.webp`)), id); } assert.equal(new Set([...SIX, ...FIRST]).size, SIX.length + FIRST.length, 'no design twice');
});
test('what the home page says about the product is what the product does', () => {
  const home = read('components/site/home.tsx'), editor = read('components/email/editor.tsx'); for (const [name, keys] of MENU.flat()) assert.ok(editor.includes(`'${name}'`) && editor.includes(`'${keys}'`), name);
  for (const t of TOOLS) assert.ok(OUR_TOOLS.some((o) => o[0] === t), t); assert.deepEqual(Object.keys(REPAIRS).sort(), Object.keys(FIXES).sort()); assert.match(home, /Five kinds of mistake/); assert.equal(Object.keys(FIXES).length, 5);
  const checks = read('lib/email/validate.ts').match(/add\('(error|warn|tip)'/g)!.length; assert.ok(checks >= 50, `50 checks are promised, ${checks} are there`); assert.ok(SENDERS.every((x) => ['svg', 'png'].some((e) => existsSync(join(root, `public/email/logos/${x.id}.${e}`)))));
});
