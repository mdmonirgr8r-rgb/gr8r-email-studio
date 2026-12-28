import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gapOf, group, groupsOf, moveColumn, moveSections, ownGroup, placeOf, renameGroup, setGap, shift, ungroup } from '@/lib/email/arrange';
import { applyFix } from '@/lib/email/fix';
import { dropLink, linkAll, linksOf, setLink } from '@/lib/email/links';
import { renderEmail } from '@/lib/email/render';
import { holds, layerName } from '@/lib/email/names';
import { wrap } from '@/lib/email/ops';
import { mk } from '@/lib/email/presets';
import { blankDoc, emailDoc, type EmailDoc, type Section } from '@/lib/email/schema';
import { templateById } from '@/lib/email/templates';
import { validate } from '@/lib/email/validate';
const text = (html: string) => mk('text', { html }), sec = (name: string, ...w: string[]): Section => ({ ...wrap(w.map(text)), name });
const doc = (...s: Section[]): EmailDoc => ({ ...blankDoc(), sections: s }), names = (d: EmailDoc) => d.sections.map((s) => s.name).join(''), words = (d: EmailDoc) => d.sections.map((s) => s.cols.map((c) => c.blocks.map((b) => ('html' in b ? b.html : b.type)).join('')).join('|')).join('/');
const two = (): Section => { const s = sec('T', 'a', 'b'); return { ...s, cols: [{ ...s.cols[0], w: 50 }, { id: 'c-right', w: 50, blocks: [text('c')] }] }; };

test('arrows move a section, Shift moves it to the end, and the edge changes nothing', () => {
  const d = doc(sec('A'), sec('B'), sec('C'), sec('D')), id = (i: number) => d.sections[i].id;
  assert.equal(names(shift(d, [id(1)], 'down')), 'ACBD'); assert.equal(names(shift(d, [id(1)], 'up')), 'BACD'); assert.equal(names(shift(d, [id(1)], 'down', true)), 'ACDB'); assert.equal(names(shift(d, [id(3)], 'up', true)), 'DABC');
  assert.equal(shift(d, [id(0)], 'up'), d); assert.equal(shift(d, [id(0)], 'left'), d, 'a section never goes sideways'); assert.equal(names(shift(d, [id(1), id(2)], 'down')), 'ADBC', 'two sections go together');
  assert.equal(placeOf(shift(d, [id(1)], 'up'), [id(1)]), 'B moved to 1 of 4');
});
test('arrows move a block through its column, into the next section, and into the column beside it', () => {
  const d = doc(two(), sec('N', 'x')), [a, b] = d.sections[0].cols[0].blocks; assert.equal(words(shift(d, [a.id], 'down')), 'ba|c/x'); assert.equal(words(shift(d, [b.id], 'down')), 'a|c/bx'); assert.equal(words(shift(d, [a.id], 'right')), 'b|ac/x'); assert.equal(shift(d, [a.id], 'left'), d); assert.equal(shift(d, [a.id], 'up'), d);
  const shut = doc(two(), { ...sec('N', 'x'), lock: true }); assert.equal(shift(shut, [shut.sections[0].cols[0].blocks[1].id], 'down'), shut, 'a locked section takes nothing');
});
test('arrows change the places of columns, and a dragged column can go to another section', () => {
  const d = doc(two(), sec('N', 'x')), id = d.sections[0].cols[0].id; assert.equal(words(shift(d, [id], 'right')), 'c|ab/x'); assert.equal(shift(d, [id], 'down'), d);
  const m = moveColumn(d, 'c-right', { section: d.sections[1].id, at: 0 }); assert.equal(words(m), 'ab/c|x'); assert.deepEqual(m.sections[1].cols.map((c) => c.w), [50, 50]); emailDoc.parse(m);
});
test('Header, Content and Footer are found by themselves, and own groups keep together', () => {
  const t = templateById('new-collection'), g = groupsOf(t); assert.deepEqual(g.map((x) => x.name), ['Header', 'Content', 'Footer']); assert.ok(g.every((x) => x.auto)); assert.equal(g.flatMap((x) => x.ids).length, t.sections.length);
  const d = doc(sec('A'), sec('B'), sec('C'), sec('D')), id = (i: number) => d.sections[i].id, r = group(d, [id(0), id(2)], 'Offer')!; assert.equal(names(r.doc), 'ACBD'); const own = groupsOf(r.doc).find((x) => x.name === 'Offer')!; assert.equal(own.ids.length, 2); assert.equal(own.auto, false); emailDoc.parse(r.doc);
  assert.equal(groupsOf(renameGroup(r.doc, own, 'Sale')).find((x) => x.id === own.id)?.name, 'Sale'); assert.equal(ungroup(r.doc, r.id).sections.some((s) => s.group), false);
  const into = moveSections(r.doc, [id(3)], 1); assert.equal(names(into), 'ADCB'); assert.equal(into.sections[1].group?.id, r.id, 'what lands inside a group joins it'); const out = shift(into, [id(3)], 'down', true); assert.equal(out.sections.at(-1)!.group, undefined, 'and leaves it when it goes away');
  const copy = ownGroup(r.doc.sections.slice(0, 2)); assert.notEqual(copy[0].group!.id, r.id); assert.equal(copy[0].group!.id, copy[1].group!.id);
});
test('one gap between the blocks of a column', () => { const d = doc(sec('A', 'a', 'b', 'c')), c = d.sections[0].cols[0].id, e = setGap(d, c, 18); assert.equal(gapOf(e.sections[0].cols[0].blocks), 18); assert.equal(gapOf([]), 0); });
test('a layer is called by its words, and a closed one still says what it holds', () => {
  const d = templateById('new-collection'), l = d.sections.flatMap((s) => s.cols.flatMap((c) => c.blocks.map((b) => layerName(b, c)))); assert.ok(l.includes('The slow table')); assert.ok(l.every((n) => n.trim() && !/<|&amp;|\{\{/.test(n)), l.join(', '));
  assert.equal(holds(two()), '2 columns'); assert.equal(holds(sec('A', 'x')), '1 layer'); const s = two(); assert.equal(holds(s, s.cols[1]), '50%, c');
});
test('links inside a text can be read, changed, removed and set for all of it', () => {
  const h = 'See <a href="https://a.co/?x=1&amp;y=2">one</a> and <a href="https://b.co"><strong>two</strong></a>.'; assert.deepEqual(linksOf(h), [{ href: 'https://a.co/?x=1&y=2', text: 'one' }, { href: 'https://b.co', text: 'two' }]);
  assert.equal(linksOf(setLink(h, 1, 'https://c.co/?q="a"&b'))[1].href, 'https://c.co/?q="a"&b'); assert.equal(linksOf(setLink(h, 1, 'https://c.co'))[0].href, 'https://a.co/?x=1&y=2'); assert.equal(dropLink(h, 0).startsWith('See one and'), true); assert.deepEqual(linksOf(linkAll(h, 'https://all.co')).map((x) => x.href), ['https://all.co']);
});
test('a missing unsubscribe link is one press away', () => {
  const d = doc(sec('A', 'Hello')), i = validate(d).find((x) => x.auto === 'unsub')!; assert.ok(i); const f = applyFix(d, 'unsub', []); assert.equal(validate(f).some((x) => x.auto === 'unsub'), false); emailDoc.parse(f); assert.equal(applyFix(f, 'unsub', []), f, 'never twice');
  const foot = doc(sec('A', 'Hello'), { ...wrap([mk('text', { html: '1 Example Street', size: 12 })]), name: 'Footer' }); assert.equal(applyFix(foot, 'unsub', []).sections.length, 2, 'it joins the footer that is there');
});
test('the gap between stacked columns on a phone, and a picture of its own for dark mode, reach the finished email', async () => {
  const s = { ...two(), gap: 24, mgap: 7 }, d = doc({ ...s, cols: [{ ...s.cols[0], blocks: [mk('image', { src: 'https://example.com/day.png', dsrc: 'https://example.com/night.png', alt: 'A lamp' })] }, s.cols[1]] }), { html } = await renderEmail(d, { origin: 'https://example.com' });
  assert.match(html, /7px/); assert.ok(html.includes('https://example.com/day.png') && html.includes('https://example.com/night.png')); assert.match(html, /prefers-color-scheme:\s*dark/);
});
