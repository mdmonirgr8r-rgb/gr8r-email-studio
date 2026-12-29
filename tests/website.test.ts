import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { FORMATS as MADE, htmlSample } from '../lib/email/export';
import { templateById } from '../lib/email/templates';
import { TEMPLATE_META } from '../lib/email/templates/meta';
import { CODE, FORMATS } from '../lib/site/code';
const root = resolve(import.meta.dirname, '..'), flat = (s: string) => s.replace(/\s+/g, '');
/** The website shows a part of a real export. If the export changes, the picture of it has to change too. */
test('the code on the website is what the export writes', async () => {
  const { html } = await htmlSample(templateById('product-announcement'), 'https://example.com'), real = flat(html), parts = flat(CODE).split(/(?<=>)|(?<=;)/).filter((x) => x.length > 3); assert.ok(parts.length > 20);
  for (const p of parts) assert.ok(real.includes(p.replace(/;?">$/, '')), `not in a fresh export: ${p}`);
  assert.equal(`${Math.floor(html.length / 1024)} KB`, '17 KB', 'the size in the first window');
});
test('the website offers exactly the formats that the export has', () => assert.deepEqual(FORMATS.map((f) => f[0]).sort(), [...MADE].sort()));
test('every template on the home page exists, with its picture', () => {
  const t = readFileSync(join(root, 'components/site/home.tsx'), 'utf8'), ids = [...t.slice(t.indexOf('export const SIX')).split('export const Rail')[0].matchAll(/'([a-z]+(?:-[a-z]+)+|magazine)'(?=[,\]])/g)].map((m) => m[1]).filter((x) => !/^s-/.test(x)); assert.equal(ids.length, 6, String(ids)); ids.push('new-feature', 'new-feature-m');
  for (const id of ids) { assert.ok(TEMPLATE_META.some((m) => m.id === id.replace(/-m$/, '')), id); assert.ok(existsSync(join(root, `public/email/previews/${id}.webp`)), id); } assert.equal(new Set(ids).size, ids.length, 'no design twice');
});
