import assert from 'node:assert/strict';
import { templateById } from '@/lib/email/templates';
import { client, newUser, stripeEvent } from './helpers';
type P = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), KEY = Buffer.alloc(32, 9).toString('base64');
export const form = (name: string) => { const f = new FormData(); f.append('file', new Blob([png], { type: 'image/png' }), name); return f; }, ok = (r: { status: number; data: unknown }) => { assert.ok(r.status < 300, `${r.status} ${JSON.stringify(r.data)}`); return r.data as P; };
const kit = { name: 'Acme', primary: '#111111', secondary: '#555555', accent: '#1f55d6', background: '#ffffff', heading: 'syne', body: 'inter', radius: 9 };
/** One of everything a person can make. */
export async function makeAll(base: string) {
  const u = await newUser(base); await stripeEvent(base, 'checkout.session.completed', { client_reference_id: u.id, customer: `cus_${u.id}`, payment_status: 'paid' }); const c = u.c, doc = templateById('changelog'); doc.subject = 'Kept';
  const email = ok(await c('email/designs', 'POST', { name: 'Mail', doc })).design, tpl = ok(await c('email/designs', 'POST', { name: 'Mine', doc, kind: 'template' })).design, asset = ok(await c('email/assets', 'POST', form('a.png'))).asset, brand = ok(await c('email/brands', 'POST', { data: kit })).brand, block = ok(await c('email/blocks', 'POST', { name: 'Foot', sections: [doc.sections[0]] })).block, camp = ok(await c('email/campaigns', 'POST', { name: 'Go', design: email.id })).campaign;
  ok(await c(`email/designs/${email.id}`, 'PATCH', { doc: { ...email.doc, subject: 'Edited' }, rev: 1, label: 'Named' })); const note = ok(await c('email/comments', 'POST', { design: email.id, body: 'Look' })).comment, col = ok(await c('email/collections', 'POST', { name: 'Client', designs: [email.id], brandId: brand.id })).collection; ok(await c('email/library', 'PATCH', { colors: ['#123456'] }));
  return { cookie: u.cookie(), ids: { email: email.id, tpl: tpl.id, asset: asset.id, brand: brand.id, block: block.id, camp: camp.id, note: note.id, col: col.id } };
}
export async function readAll(base: string, m: Awaited<ReturnType<typeof makeAll>>) {
  const c = client(base), g = async (p: string) => ok(await c(p, 'GET', undefined, { Cookie: m.cookie })), d = (await g(`email/designs/${m.ids.email}`)).design; assert.equal(d.doc.subject, 'Edited'); assert.equal(d.rev, 2); assert.equal(d.collection, 'Client');
  const has = async (p: string, k: string, id: string) => assert.ok((await g(p))[k].some((x: { id: string }) => x.id === id), `${k} lost`); await has('email/designs', 'designs', m.ids.tpl); await has('email/assets', 'assets', m.ids.asset); await has('email/brands', 'brands', m.ids.brand); await has('email/blocks', 'blocks', m.ids.block); await has('email/campaigns', 'campaigns', m.ids.camp); await has(`email/comments?design=${m.ids.email}`, 'comments', m.ids.note); await has('email/collections', 'collections', m.ids.col);
  assert.ok((await g(`email/designs/${m.ids.email}/versions`)).versions.some((v: { label: string }) => v.label === 'Named')); assert.deepEqual((await g('email/library')).library.colors, ['#123456']); const img = await fetch(`${base}/api/email/assets/${m.ids.asset}`); assert.equal(img.status, 200); assert.deepEqual(Buffer.from(await img.arrayBuffer()), png);
}
