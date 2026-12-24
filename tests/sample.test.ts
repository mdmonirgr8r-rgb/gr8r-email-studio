import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleSet } from '@/lib/email/sample-data';
test('T12: the sample set is the same every time, adds up, and names nobody who could be reached', () => {
  const now = Date.UTC(2026, 11, 24), s = sampleSet(now), sum = (l: number[]) => l.reduce((a, b) => a + b, 0), r = s.report, e = s.earnings; assert.deepEqual(sampleSet(now), s); assert.equal(s.contacts.length, 250); assert.equal(new Set(s.contacts.map((c) => c.email)).size, 250); assert.ok(s.contacts.every((c) => /^[a-z]+\.[a-z]+@example\.com$/.test(c.email)));
  assert.equal(sum(r.hours), r.stats.opens); assert.equal(sum(r.links.map((l) => l.clicks)), r.stats.clicks); assert.equal(sum(r.apps.map((l) => l.opens)), r.stats.opens); assert.equal(r.stats.sent, r.stats.delivered + r.stats.bounces); assert.ok(r.stats.clicks < r.stats.opens && r.stats.opens < r.stats.delivered);
  assert.equal(sum(e.months.map((m) => m.sales)), sum(e.templates.map((t) => t.sales))); assert.equal(sum(e.months.map((m) => m.gross)), sum(e.templates.map((t) => t.sales * t.price))); assert.equal(e.share, .9); assert.ok(Math.abs(sum(e.payouts.map((p) => p.amount)) - sum(e.months.map((m) => m.gross)) * .9) < .05); assert.equal(e.months.at(-1)!.month, '2026-11');
});
