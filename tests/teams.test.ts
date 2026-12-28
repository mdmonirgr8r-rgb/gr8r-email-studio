import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changedSections, merge } from '@/lib/email/merge';
import type { EmailDoc } from '@/lib/email/schema';
import { templateById } from '@/lib/email/templates';
import { mayWrite, type TeamRole } from '@/lib/teams';
const doc = templateById('minimal-welcome') as EmailDoc, c = <T,>(v: T): T => structuredClone(v), ids = (d: EmailDoc) => d.sections.map((s) => s.id), name = (d: EmailDoc, i: number, n: string) => { const x = c(d); x.sections[i].name = n; return x; };
test('work on different sections is put together, in both directions', () => { const a = name(doc, 0, 'mine'), b = name(doc, 1, 'theirs'), m = merge(doc, a, b)!; assert.equal(m.sections[0].name, 'mine'); assert.equal(m.sections[1].name, 'theirs'); assert.deepEqual(m, merge(doc, b, a)); assert.deepEqual(changedSections(doc, m), ids(doc).slice(0, 2)); });
test('the same section changed twice is left to a person, the same change is not', () => { assert.equal(merge(doc, name(doc, 0, 'a'), name(doc, 0, 'b')), null); assert.ok(merge(doc, name(doc, 0, 'a'), name(doc, 0, 'a'))); const gone = c(doc); gone.sections.splice(0, 1); assert.equal(merge(doc, gone, name(doc, 0, 'b')), null, 'deleted here, changed there'); assert.equal(merge(doc, gone, name(doc, 1, 'b'))!.sections[0].name, 'b'); });
test('added sections stand where they were put, also when the other one moved something', () => {
  const add = c(doc); add.sections.splice(1, 0, { ...c(doc.sections[0]), id: 'new1' }); const add2 = c(doc); add2.sections.push({ ...c(doc.sections[0]), id: 'new2' }); assert.deepEqual(ids(merge(doc, add, add2)!), [ids(doc)[0], 'new1', ...ids(doc).slice(1), 'new2']);
  const move = c(doc); move.sections.reverse(); const m = ids(merge(doc, add, move)!); assert.deepEqual(m.filter((i) => i !== 'new1'), ids(move)); assert.equal(m[m.indexOf(ids(doc)[0]) + 1], 'new1');
});
test('subject and preheader merge one by one', () => { const a = { ...c(doc), subject: 'A' }, b = { ...c(doc), preheader: 'B' }, m = merge(doc, a, b)!; assert.equal(m.subject, 'A'); assert.equal(m.preheader, 'B'); assert.equal(merge(doc, a, { ...c(doc), subject: 'C' }), null); });
test('what a role does not name is closed, also for addresses that do not exist yet', () => {
  const ok = (r: TeamRole, p: string, m = 'POST', f = false) => mayWrite(r, m, p, f), d = 'email/designs/1', s = 'email/campaigns/1/send';
  assert.deepEqual((['owner', 'admin', 'editor', 'approver', 'reviewer'] as const).map((r) => [ok(r, d, 'PATCH'), ok(r, d, 'DELETE', true), ok(r, s), ok(r, 'email/connections'), ok(r, 'email/comments'), ok(r, 'email/something-new'), ok(r, d, 'GET')].map(Number).join('')), ['1111111', '1111111', '1000111', '0010101', '0000101']);
});
test('the order of keys, which the database changes, is not a change', () => { const flip = (v: unknown): unknown => (Array.isArray(v) ? v.map(flip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, flip(x)])) : v), f = flip(doc) as EmailDoc; assert.deepEqual(changedSections(doc, f), []); assert.equal(merge(f, name(doc, 0, 'a'), f)!.sections[0].name, 'a'); });
