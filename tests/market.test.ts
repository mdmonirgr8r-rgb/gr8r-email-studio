import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { nextV, shareOf, vName } from '@/lib/market';
import { alike, checkTemplate } from '@/lib/email/template-checks';
import type { EmailDoc } from '@/lib/email/schema';
import { templateById } from '@/lib/email/templates';
import { own } from './market-doc';
const at = { origin: 'https://studio.test' }, bad = async (d: EmailDoc, o = {}) => (await checkTemplate(d, { ...at, ...o })).filter((c) => !c.ok).map((c) => c.id);
test('versions count the way everyone expects, and a creator gets 80 percent', () => { const a = nextV(null, 'patch'); assert.equal(vName(a), '1.0.0'); assert.equal(vName(nextV(a, 'patch')), '1.0.1'); assert.equal(vName(nextV({ major: 1, minor: 2, patch: 3 }, 'minor')), '1.3.0'); assert.equal(vName(nextV({ major: 1, minor: 2, patch: 3 }, 'major')), '2.0.0'); assert.equal(shareOf(1900), 1520); });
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
