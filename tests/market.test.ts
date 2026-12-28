import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { describe, outline } from '@/lib/email/describe';
import { exportEmail } from '@/lib/email/export';
import { findTemplates } from '@/lib/email/find';
import { forSale, marked, markUsual, openPlaces, seal } from '@/lib/email/places';
import { CATEGORIES, TEMPLATE_META } from '@/lib/email/templates/meta';
import { nextV, shareOf, slugify, vName } from '@/lib/market';
import { alike, checkTemplate, riskOf } from '@/lib/email/template-checks';
import type { EmailDoc } from '@/lib/email/schema';
import { templateById } from '@/lib/email/templates';
import { own } from './market-doc';
const at = { origin: 'https://studio.test' }, bad = async (d: EmailDoc, o = {}) => (await checkTemplate(d, { ...at, ...o })).filter((c) => !c.ok).map((c) => c.id);
test('versions count the way everyone expects, and a creator gets 80 percent', () => { const a = nextV(null, 'patch'); assert.equal(vName(a), '1.0.0'); assert.equal(vName(nextV(a, 'patch')), '1.0.1'); assert.equal(vName(nextV({ major: 1, minor: 2, patch: 3 }, 'minor')), '1.3.0'); assert.equal(vName(nextV({ major: 1, minor: 2, patch: 3 }, 'major')), '2.0.0'); assert.equal(shareOf(1900), 1520); });
test('a share never loses a cent to rounding, and the queue sorts by how much is alike', () => { assert.equal(shareOf(1900, .9), 1710); assert.equal(shareOf(100, .57), 57); assert.equal(shareOf(999), 799); assert.equal(riskOf([{ id: 'same', name: '', ok: true, text: '62 percent like “Quiet door”' }, { id: 'contrast', name: '', ok: true, text: '90 percent is easy to read' }]), 62); assert.equal(riskOf([]), 0); });
test('a clean email passes, and each check finds its own problem', async () => {
  assert.deepEqual(await bad(own()), []); const edit = (f: (d: EmailDoc) => void) => { const d = own(); f(d); return d; }, blocks = (d: EmailDoc) => d.sections[1].cols[0].blocks as unknown as Record<string, unknown>[];
  assert.deepEqual(await bad(edit((d) => { blocks(d)[1].color = '#aaaaaa'; })), ['contrast']); assert.deepEqual(await bad(edit((d) => { blocks(d)[1].size = 10; blocks(d)[1].msize = 10; })), ['phone']); assert.deepEqual(await bad(edit((d) => { d.sections[2].cols[0].blocks = [{ id: 'im1', type: 'image', src: '/email/art/person.png', alt: '' } as never]; })), ['alt']); assert.deepEqual(await bad(edit((d) => { d.sections.pop(); })), ['unsub']);
  for (const t of ['Lorem ipsum about this', 'Loved by 12,000 customers in Europe', '“This changed how our whole team works.” Maria Keller', 'Rated 4.9 out of 5']) assert.deepEqual(await bad(edit((d) => { blocks(d)[1].html = t; })), ['fake'], t);
  assert.deepEqual(await bad(edit((d) => { blocks(d)[2].href = 'https://gone.test/page'; }), { open: async (u: string[]) => u.map((url) => ({ url, ok: false, note: 'This page does not exist.' })) }), ['links']);
});
test('a copy is recognised, also with a new name and other colors', async () => { const d = templateById('minimal-welcome'); d.theme.colors.accent = '#123456'; d.sections.reverse(); assert.ok((await bad(d)).includes('same')); assert.ok(alike(own(), templateById('minimal-welcome')) < .3); assert.ok((await bad(own(), { others: [{ name: 'Mine', doc: own() }] })).includes('same')); });
test('the database keeps one license per person and refuses impossible stars', async () => {
  const db = await PGlite.create(); for (const f of readdirSync('db/migrations').filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(`db/migrations/${f}`, 'utf8')); const one = async (s: string, v: unknown[] = []) => (await db.query<{ id: string }>(s, v)).rows[0].id;
  const u = await one(`insert into users (email, name, pass) values ('a@example.com','A','x') returning id`); await db.query(`insert into creators (user_id, name) values ($1,'A')`, [u]); const t = await one(`insert into templates (creator_id, name, category) values ($1,'T','Newsletter') returning id`, [u]), v = await one(`insert into template_versions (template_id, major, minor, patch, note, doc) values ($1,1,0,0,'n','{}') returning id`, [t]); await db.query(`insert into licenses (user_id, template_id, version_id, kind) values ($1,$2,$3,'standard')`, [u, t, v]);
  await assert.rejects(db.query(`insert into licenses (user_id, template_id, version_id, kind) values ($1,$2,$3,'standard')`, [u, t, v])); await assert.rejects(db.query(`insert into reviews (user_id, template_id, author, stars) values ($1,$2,'A',6)`, [u, t])); await assert.rejects(db.query(`update templates set state = 'sold' where id = $1`, [t])); await db.query('delete from users where id = $1', [u]);
});
test('the copy that goes to others has no addresses, numbers or sender of the creator, and the original keeps them', () => {
  const d = own(); d.sender = { name: 'Mona', email: 'mona@realshop.test', replyTo: '' }; const b = d.sections[1].cols[0].blocks as unknown as Record<string, unknown>[]; b[1].html = 'Write to mona@realshop.test or call +880 1712 345678. <a href="https://realshop.test/eid">Our shop</a> and <a href="{{unsubscribe_url}}">leave</a>'; b[2].href = 'mailto:mona@realshop.test'; const before = JSON.stringify(d), r = forSale(d), out = JSON.stringify(r.doc);
  assert.doesNotMatch(out, /realshop|1712|Mona/); assert.match(out, /\{\{unsubscribe_url\}\}/); assert.match(out, /mailto:hello@example\.com/); assert.deepEqual(r.took, ['2 links', '1 email address', '1 phone number', 'the sender']); assert.equal(JSON.stringify(d), before); assert.deepEqual(forSale(r.doc).took, [], 'the second time there is nothing left');
});
test('places to change are found, and a place counts as open until its words are other words', () => {
  const m = markUsual(own()), n = marked(m.doc); assert.ok(m.n >= 3 && n.length === m.n); assert.ok(!allText(m.doc).some((b) => b.todo && /unsubscribe_url/.test(b.html ?? '')), 'the unsubscribe line is nobody\u2019s to change'); assert.equal(markUsual(m.doc).n, 0, 'a mark that is there stays as it is');
  assert.equal(openPlaces(m.doc).length, 0, 'the creator is not asked to replace their own words'); const sold = seal(m.doc); assert.equal(openPlaces(sold).length, m.n); (sold.sections[0].cols[0].blocks[0] as { html: string }).html = 'Our own headline'; assert.equal(openPlaces(sold).length, m.n - 1);
});
const allText = (d: EmailDoc) => d.sections.flatMap((s) => s.cols.flatMap((c) => c.blocks)) as unknown as { html?: string; todo?: object }[];
test('without a model the form is filled from the email itself, for all fifty templates', () => {
  for (const t of TEMPLATE_META) { const d = templateById(t.id), x = describe(d, `${t.name} (copy)`); assert.equal(x.name, t.name.slice(0, 60)); assert.ok(x.note.length >= 10 && x.note.length <= 160, `${t.id}: ${x.note}`); assert.ok(CATEGORIES.includes(x.category)); assert.ok(x.tags.length >= 2 && x.tags.every((y) => /^[\p{L}\p{N} -]{2,24}$/u.test(y)), `${t.id}: ${x.tags}`); assert.ok(outline(d).length <= 5000); }
  const right = TEMPLATE_META.filter((t) => describe(templateById(t.id), t.name).category === t.category).length; assert.ok(right >= 25, `the kind is right for ${right} of 50`);
});
test('a sentence finds templates, and small words do not count', () => {
  const cards = TEMPLATE_META.map((t) => ({ id: t.id, name: t.name, text: `${t.category} ${t.tags.join(' ')} ${t.note}` })), of = (s: string) => findTemplates(s, cards).map((f) => TEMPLATE_META.find((t) => t.id === f.id)!.category); assert.equal(of('bakery Eid offer').length, 3); assert.ok(of('bakery Eid offer').includes('Promotions & Sales')); assert.ok(of('an invoice for a customer').includes('Transactional')); assert.ok(of('webinar invitation').includes('Events & Community')); assert.deepEqual(findTemplates('please send an email to my', cards), []); assert.deepEqual(findTemplates('', cards), []);
});
test('addresses of pages stay readable in every language, and never empty the wrong way', () => { assert.equal(slugify('Crème Brûlée & Co.'), 'creme-brulee-co'); assert.equal(slugify('  Eid  Offer! '), 'eid-offer'); assert.equal(slugify('\u0988\u09a6'), ''); assert.ok(slugify('x'.repeat(200)).length <= 60); });
test('a button to a page that a platform does not have leaves with its shape, and stays where the platform has it', async () => {
  const d = own(), b = d.sections[1].cols[0].blocks as unknown as Record<string, unknown>[]; b[2].href = '{{view_url}}'; b[2].label = 'Read it online'; const out = async (format: 'html' | 'mjml', platform: 'html' | 'mailchimp') => String((await exportEmail(d, { name: 'x', format, platform, origin: 'https://x.test' })).data);
  for (const f of ['html', 'mjml'] as const) { assert.doesNotMatch(await out(f, 'html'), /Read it online|view_url/, f); assert.match(await out(f, 'mailchimp'), /Read it online/, f); }
});
