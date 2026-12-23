/** Every template in every export format, checked for what must never reach a reader. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import { FORMATS, exportEmail, type ExportFormat } from '@/lib/email/export';
import { allBlocks, parseDoc } from '@/lib/email/ops';
import { words } from '@/lib/email/sanitize';
import { visible, type EmailDoc } from '@/lib/email/schema';
import { templateById } from '@/lib/email/templates';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
const O = 'https://cdn.brand.test', text = (x: string | Uint8Array) => (typeof x === 'string' ? x : strFromU8(x)), mail = (d: EmailDoc) => { d.sender.email = 'hi@brand.test'; return d; };
const plain = (h: string) => h.replace(/<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#xa0;|&#160;/gi, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/\s+/g, '');
for (let part = 0; part < 5; part++) test(`50 templates in every format, part ${part + 1}`, async () => {
  for (const m of TEMPLATE_META.filter((_, i) => i % 5 === part)) {
    const d = mail(templateById(m.id)), out = {} as Record<ExportFormat, string | Uint8Array>; for (const format of FORMATS) { const f = await exportEmail(d, { name: m.name, format, origin: O }); assert.ok(f.data.length > 100, `${m.id} ${format}`); assert.ok(format === 'framer' || f.name.startsWith(m.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20)), `${m.id} ${f.name}`); out[format] = f.data; }
    const html = text(out.html), mjml = text(out.mjml), txt = text(out.text); assert.deepEqual(parseDoc(JSON.parse(text(out.json)).doc), parseDoc(d), `${m.id} json is the document`);
    for (const [k, v] of [['html', html], ['mjml', mjml], ['text', txt]] as const) { assert.ok(!/\{\{(unsubscribe_url|preferences_url|view_url)/.test(v), `${m.id} ${k} has a dead tag`); assert.ok(!/undefined|\[object|NaN\b/.test(v), `${m.id} ${k}`); if (d.kind === 'marketing') assert.match(v, /mailto:hi@brand\.test\?subject=Unsubscribe/, `${m.id} ${k}`); }
    for (const x of html.matchAll(/<img[^>]*?src="([^"]*)"/g)) assert.ok(x[1].startsWith('https://'), `${m.id} ${x[1]}`); for (const x of html.matchAll(/href="([^"]*)"/g)) assert.match(x[1], /^(https:\/\/|mailto:|tel:|#|\{\{(?!unsub|pref|view)\w+_url)/, `${m.id} ${x[1]}`);
    const flat = plain(html), low = txt.replace(/\s+/g, '').toLowerCase(); for (const b of allBlocks(visible(d))) { const t = b.type === 'heading' || b.type === 'text' ? b.html : b.type === 'button' ? b.label : ''; const w = words(t).replace(/\s+/g, ''); if (!w || t.includes('{{')) continue; assert.ok(flat.includes(w), `${m.id}: HTML lost “${w.slice(0, 50)}”`); if (b.type !== 'button') assert.ok(low.includes(w.slice(0, 9).toLowerCase()), `${m.id}: text lost “${w.slice(0, 9)}”`); }
    assert.match(html, /<meta[^>]*viewport/); assert.match(html, /<!--\[if mso/); assert.match(html, /@media[^{]*max-width/); assert.ok(!/position:\s*(absolute|fixed)|display:\s*(flex|grid)/.test(html.replace(/<style[\s\S]*?<\/style>/g, '')), `${m.id} uses layout Outlook cannot show`);
    const z = unzipSync(out.zip as Uint8Array), index = strFromU8(z['index.html']); for (const x of index.matchAll(/src="(images\/[^"]+)"/g)) assert.ok(z[x[1]]?.length > 100, `${m.id} ${x[1]} is missing in the ZIP`); assert.deepEqual(parseDoc(JSON.parse(strFromU8(z['email.json'])).doc), parseDoc(d)); assert.ok(!/\{\{unsubscribe_url/.test(index + strFromU8(z['email.mjml']) + strFromU8(z['email.txt'])), m.id);
  }
});
test('unsubscribe in plain HTML: your page, your own tags, or an email, and a warning when there is nothing', async () => {
  const d = mail(templateById('weekly-digest')), go = async (x: EmailDoc, unsub?: string) => exportEmail(x, { name: 'a', format: 'html', origin: O, unsub }); assert.match(text((await go(d, 'https://brand.test/bye?a=1&b=2')).data), /href="https:\/\/brand\.test\/bye\?a=1&amp;b=2"/); assert.match(text((await go(d, 'keep')).data), /\{\{unsubscribe_url/); d.sender.email = ''; d.sender.replyTo = ''; assert.ok(((await go(d)).missing ?? []).includes('unsubscribe_url'));
});
