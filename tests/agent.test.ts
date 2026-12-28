import test from 'node:test';
import assert from 'node:assert/strict';
import { blankOut, branded, guard, lineOf, repair, swapSection, verdicts } from '../lib/email/agent';
import { claimed } from '../lib/email/claims';
import { blankBrand } from '../lib/email/brand';
import { allBlocks, patch, remove } from '../lib/email/ops';
import { templateById } from '../lib/email/templates';
import { validate } from '../lib/email/validate';
import type { EmailDoc } from '../lib/email/schema';
const base = () => structuredClone(templateById('changelog')), heads = (d: EmailDoc) => allBlocks(d).filter((b) => b.type === 'heading' || b.type === 'text');
test('agent: a locked layer cannot be changed, moved into nothing or deleted', () => {
  const d = base(), h = heads(d)[0], held = patch(d, h.id, { lock: true }); assert.throws(() => guard(held, patch(held, h.id, { html: 'New' })), /locked/); assert.throws(() => guard(held, remove(held, h.id)), /locked/); const other = heads(held)[1]; guard(held, patch(held, other.id, { html: 'Fine' }));
  const s = d.sections[1], shut = patch(d, s.id, { lock: true }); assert.throws(() => guard(shut, patch(shut, s.cols[0].blocks[0].id, { op: .5 })), /locked/);
});
test('agent: with a selection, nothing outside it may change', () => {
  const d = base(), [a, b] = heads(d); guard(d, patch(d, a.id, { html: 'Yes' }), [a.id]); assert.throws(() => guard(d, patch(d, b.id, { html: 'No' }), [a.id]), /Only the selected/); assert.throws(() => guard(d, { ...d, subject: 'No' }, [a.id]), /Only the selected/); assert.throws(() => guard(d, { ...d, theme: { ...d.theme, size: 20 } }, [a.id]), /Only the selected/);
  const s = d.sections[1], n = swapSection(d, s.id, { id: 'x', cols: [{ id: 'c', w: 100, blocks: [{ id: 'b', type: 'text', html: 'Inside' }] }] }); guard(d, n, [s.id]); assert.equal(n.sections[1].name, s.name); assert.equal(n.sections[1].id, s.id); assert.throws(() => guard(d, n, [d.sections[0].id]), /Only the selected/);
});
test('agent: prices, shares, dates and quotes that nobody gave become blanks', () => {
  const d = { ...base(), subject: 'News' }, [a] = heads(d), n = patch(d, a.id, { html: 'Now <b>$49</b>, down 40%, until March 3. \u201cIt changed how our whole team works.\u201d Doors open at 7 pm on Friday for 1,200 people' }), r = blankOut(d, n, ''), html = (allBlocks(r.doc).find((b) => b.id === a.id) as { html: string }).html;
  for (const x of ['$49', '40%', 'March 3', 'changed how', '7 pm', 'Friday', '1,200']) assert.ok(!html.includes(x), `${x} is gone from ${html}`); assert.match(html, /<b>\[price\]<\/b>/); assert.ok(r.blanks.includes('[price]') && r.blanks.includes('[date]'));
  assert.ok(validate(r.doc).some((i) => i.level === 'error' && /placeholder/.test(i.text)), 'an open blank stops a campaign'); const given = blankOut(d, patch(d, a.id, { html: 'Now $49 until March 3' }), 'the price is $49 until March 3'); assert.deepEqual(given.blanks, []);
  /* A translation writes the same number in another way. */ const t = patch(d, a.id, { html: 'For 1,200 people' }); assert.deepEqual(claimed(t, patch(t, a.id, { html: 'Para 1.200 personas el 3 de marzo' }), '', true), []);
});
test('agent: repairs without a model fix what they can and leave locked layers alone', () => {
  let d = base(); const [a, b] = heads(d); d = patch(patch(d, a.id, { color: '#dddddd', bg: '#ffffff' }), b.id, { color: '#dddddd', bg: '#ffffff', lock: true }); const r = repair(d), low = (x: EmailDoc) => validate(x).filter((i) => i.auto === 'contrast').map((i) => i.id); assert.ok(low(d).includes(a.id) && low(d).includes(b.id)); assert.ok(!low(r).includes(a.id)); assert.ok(low(r).includes(b.id)); const v = verdicts(d, r).find((x) => x.id === 'contrast')!; assert.equal(v.ok, false);
});
test('agent: the brand kit goes on everything but locked sections', () => {
  const d = base(), kit = { ...blankBrand(), name: 'Fjord', accent: '#0a7d5c', address: 'Pier 4, Bergen', senderName: 'Fjord' }, shut = patch(d, d.sections[0].id, { lock: true }), n = branded(shut, kit); assert.equal(n.theme.colors.accent, '#0a7d5c'); assert.deepEqual(n.sections[0], shut.sections[0]); assert.match(JSON.stringify(n.sections.at(-1)), /Pier 4, Bergen/);
  const line = lineOf(d, [d.sections[1].id]); assert.ok(!line || line.type === 'heading'); assert.equal(lineOf(patch(d, heads(d)[0].id, { lock: true }), [heads(d)[0].id]), null);
});
