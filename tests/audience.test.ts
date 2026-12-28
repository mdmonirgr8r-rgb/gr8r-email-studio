import test from 'node:test';
import assert from 'node:assert/strict';
import { advise, fieldName, guess, hasHead, isEmail, judge, readCsv, sayRule, sortRows, tidy } from '../lib/audience';
import { fill, htmlOf, trackable, varsOf, type Mailing } from '../lib/server/sending';
import { translate } from '../lib/email/tags';
test('Addresses are checked and compared in one form', () => {
  for (const e of ['ada@example.com', 'a.b+news@sub.example.co', "o'hara@example.org"]) assert.ok(isEmail(e), e); for (const e of ['ada', 'ada@', 'ada@example', '@example.com', 'a b@example.com', 'ada@-example.com', 'ada..b@example.com', 'ada@example.com\nBcc: x@y.com']) assert.ok(!isEmail(e), e); assert.equal(tidy('  <Ada@Example.COM> '), 'ada@example.com');
});
test('A file is read with quotes, line breaks inside quotes and any separator', () => {
  assert.deepEqual(readCsv('\uFEFFEmail,Name\r\n"ada@example.com","Lovelace, Ada"\r\n\r\ngrace@example.com,"She said ""hi""\nthere"'), [['Email', 'Name'], ['ada@example.com', 'Lovelace, Ada'], ['grace@example.com', 'She said "hi"\nthere']]); assert.deepEqual(readCsv('Email;City\na@example.com;Oslo'), [['Email', 'City'], ['a@example.com', 'Oslo']]);
});
test('Import finds the columns, puts repeats together, corrects known slips and leaves out what cannot be an address', () => {
  const rows = readCsv('First name,E-mail,Tags,Opt-in date,Favourite color\nAda,ada@example.com,vip;fair,2025-03-01,Blue\nAda,ADA@example.com ,press,,\nBob,bob@gmial.com,,,\nEve,not an address,,,'), map = guess(rows); assert.ok(hasHead(rows)); assert.deepEqual(map, ['first_name', 'email', 'tags', 'consent', 'own']); const s = sortRows(rows.slice(1), map, rows[0]);
  assert.equal(s.twice, 1); assert.deepEqual(s.bad, [{ line: 5, value: 'not an address' }]); assert.deepEqual(s.typos, [{ from: 'bob@gmial.com', to: 'bob@gmail.com' }]); assert.deepEqual(s.good.map((p) => p.email), ['ada@example.com', 'bob@gmail.com']); assert.deepEqual(s.good[0].tags, ['vip', 'fair', 'press']); assert.equal(s.good[0].data?.favourite_color, 'Blue'); assert.equal(s.good[0].consent?.slice(0, 10), '2025-03-01'); assert.ok(!hasHead(readCsv('a@example.com\nb@example.com'))); assert.equal(fieldName('2nd Größe!'), 'f_2nd_gro_e');
});
test('A small list is not judged by one person, and a large one is warned and stopped in time', () => {
  assert.equal(judge(40, 0, 1).state, 'good'); assert.equal(judge(40, 1, 0).state, 'warn'); assert.equal(judge(10_000, 9, 0).state, 'good'); assert.equal(judge(10_000, 10, 0).state, 'warn'); assert.equal(judge(10_000, 25, 0).state, 'stopped'); assert.equal(judge(1000, 0, 20).state, 'warn'); assert.equal(judge(1000, 0, 50).state, 'stopped');
});
test('A letter is filled in for one person, with conditions, fallbacks and safe text', () => {
  const t = translate('Hi {{first_name|there}}, {{order_number}}', 'gr8r').text; assert.equal(fill(t, { first_name: 'Ada' }), 'Hi Ada, '); assert.equal(fill(t, {}), 'Hi there, '); assert.equal(fill('{{?plan=pro}}Pro{{?city}} in {{city}}{{/?}}{{/?}}{{?plan=free}}Free{{/?}}', { plan: 'pro', city: 'Oslo' }), 'Pro in Oslo');
  const { html, links } = trackable('<body><a class="x" href="https://a.com/?x=1&amp;y={{first_name}}">A</a><a href="{{unsubscribe_url}}">Bye</a><a href="mailto:a@b.com">M</a><a href="https://a.com/?x=1&amp;y={{first_name}}">A</a>{{first_name}}</body>'); assert.deepEqual(links, ['https://a.com/?x=1&y={{first_name}}']); const m: Mailing = { subject: '', preheader: '', html, text: '', from: '', replyTo: '', address: 'Street 1', links, base: 'https://x.io' }, out = htmlOf(m, varsOf(m, 'tok', 'a@b.com', { first_name: '<b>Ada</b>' }), 'PIXEL');
  assert.match(out, /href="https:&#47;&#47;x\.io&#47;c&#47;tok\/0"|href="https:\/\/x\.io\/c\/tok\/0"/); assert.equal(out.match(/c\/tok\/0/g)?.length, 2); assert.match(out, /href="https:\/\/x\.io\/u\/tok"/); assert.match(out, /mailto:a@b\.com/); assert.ok(!out.includes('<b>Ada')); assert.ok(out.endsWith('PIXEL</body>'));
});
test('A report says what worked only when there is enough to say', () => {
  const t = (o: object) => ({ sent: 1000, delivered: 990, opens: 300, clicks: 40, unsubscribes: 1, bounces: 10, complaints: 0, ...o }); assert.match(advise(t({ sent: 20, delivered: 20 }), null)[0].text, /too few/); assert.equal(advise(t({ opens: 500 }), t({}))[0].tone, 'good'); assert.equal(advise(t({ opens: 100 }), t({}))[0].tone, 'bad'); assert.ok(advise(t({ complaints: 2, unsubscribes: 20, bounces: 40 }), t({})).filter((a) => a.tone === 'bad').length === 3);
  assert.equal(sayRule({ field: 'clicked', op: 'not', value: '30' }), 'Clicked a link not in the last 30 days');
});
