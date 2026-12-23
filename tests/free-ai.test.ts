import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AI, isFreeGemini, SENDERS } from '@/lib/email/connect';
import { blankBrand } from '@/lib/email/brand';
import { designBrief } from '@/lib/email/brief';
import { localTask, TooLong } from '@/lib/email/local-ai';
import { allBlocks, parseDoc } from '@/lib/email/ops';
import { blankDoc } from '@/lib/email/schema';
import { templateById } from '@/lib/email/templates';
import { localUrl } from '@/lib/client/ollama';
test('free models: only what Google lists, never a paid neighbour', () => {
  for (const m of ['gemini-helium', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.8-flash-001', 'gemma-4-31b-it']) assert.ok(isFreeGemini(m), m);
  for (const m of ['gemini-4-carbon', 'gemini-4-neon', 'gemini-3.1-pro-preview', 'gemini-helium-pro', 'gemini-9', 'gemma-40']) assert.ok(!isFreeGemini(m), m);
  assert.equal(AI[0].id, 'gemini'); assert.deepEqual(SENDERS.slice(0, 2).map((s) => s.id), ['brevo', 'resend']); assert.deepEqual(AI.filter((a) => a.cost === 'paid').map((a) => a.id), ['openai', 'anthropic']);
});
test('brief for Claude: the real email, the selection, the brand, and firm limits', () => {
  const doc = templateById('changelog'), b = allBlocks(doc).find((x) => x.type === 'heading')!, t = designBrief({ doc, name: 'March notes', url: 'http://localhost:3000/editor/1', brand: { ...blankBrand(), name: 'Acme', primary: '#123456' }, sel: [b.id], view: 'm', ask: 'Shorten it' });
  for (const w of ['March notes', doc.subject, `${doc.theme.width}px`, '375px', 'Acme', '#123456', 'Shorten it', 'Selected: ', 'Do not send a test', 'Do not type passwords']) assert.ok(t.includes(w), w); assert.ok(!/Selected: nothing/.test(t)); assert.match(designBrief({ doc: blankDoc(), name: 'x', url: '', brand: null, ask: '' }), /Brand kit: none[\s\S]*Selected: nothing[\s\S]*Empty\./);
});
test('local model: edits texts only, keeps links and tags, and cannot inject markup', () => {
  const doc = templateById('weekly-digest'), t = localTask(doc, [], 'shorter', null), keys = (t.schema as { properties: { texts: { items: { properties: { key: { enum: string[] } } } } } }).properties.texts.items.properties.key.enum, r = t.finish({ subject: 'New <b>one</b>', texts: [{ key: keys[0], text: 'Hi<script>alert(1)</script>' }, { key: 'nope', text: 'x' }], note: 'ok' });
  assert.equal(r.doc!.subject, 'New one'); assert.ok(!JSON.stringify(r.doc).includes('alert')); parseDoc(r.doc); assert.equal(r.doc!.sections.length, doc.sections.length); assert.deepEqual(r.doc!.theme, doc.theme);
  const foot = allBlocks(doc).find((b) => b.type === 'text' && b.html.includes('{{unsubscribe_url}}'))!, only = localTask(doc, [foot.id], 'shorter', null).finish({ texts: [{ key: 't1', text: 'No link here' }], note: '' }); assert.equal(only.doc, null); assert.match(only.text, /Kept 1/); assert.equal(t.finish({}).doc, null);
  const long = structuredClone(doc); allBlocks(long).forEach((b) => { if (b.type === 'text') b.html = 'a'.repeat(5000); }); assert.throws(() => localTask(long, [], 'x', null), TooLong);
});
test('local model: a first draft becomes a valid email with a way to unsubscribe', () => {
  const r = localTask(blankDoc(), [], 'lamp sale', { name: 'Acme' }).finish({ subject: 'Lamps', preheader: 'Now', headline: 'Light <img src=x onerror=1>', intro: 'Hello', sections: [{ title: 'One', text: 'Two' }], button: 'See lamps', note: 'Check it' }), s = JSON.stringify(r.doc); parseDoc(r.doc); assert.match(s, /unsubscribe_url/); assert.ok(!/<img/.test(s)); assert.throws(() => localTask(blankDoc(), [], 'x', null).finish({}));
});
test('Ollama address: this computer or the private network, nothing else', () => {
  assert.equal(localUrl('localhost:11434'), 'http://localhost:11434'); assert.equal(localUrl('http://192.168.1.5:11434/api'), 'http://192.168.1.5:11434'); for (const x of ['https://evil.com', 'http://localhost.evil.com', 'http://127.0.0.1.evil.com', 'http://a:b@localhost', 'http://8.8.8.8', 'javascript:1', '']) assert.equal(localUrl(x), null, x);
});
