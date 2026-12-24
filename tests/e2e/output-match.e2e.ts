/** For all 50 templates: every text on the canvas has the same weight, size and color in the finished email. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
import { setup } from './browser';
import { stripeEvent } from './helpers';
type P = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const x = setup();
/** Each piece of visible text with how it is drawn. The invisible preheader and phone-only parts are left out. */
const read = (sel: string) => { const root = document.querySelector(sel)!, w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), out: string[] = []; for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.textContent!.replace(/[\s\u00a0\u200b\u200c\u034f]+/g, ' ').trim(), e = n.parentElement!; if (!t || e.closest('.em-bar,style,script,button.em-add,[aria-hidden=true]')) continue; const c = getComputedStyle(e); if (!e.getClientRects().length || c.visibility === 'hidden' || parseFloat(c.fontSize) < 2) continue; out.push(`${t} | ${c.fontWeight} | ${Math.round(parseFloat(c.fontSize) * 10) / 10}px | ${c.color}`); } return out.sort(); };
const part = (n: number, of: number) => test(`canvas and compiled email match, part ${n + 1} of ${of}`, async () => {
  const p: P = await x.page(), req = p.context().request, H = { origin: x.base, 'x-forwarded-for': `10.9.${n}.1` }, u = (await (await req.post(`${x.base}/api/auth/register`, { data: { email: `m${n}@example.com`, password: 'correct horse', name: 'M' }, headers: H })).json()).user; await stripeEvent(x.base, 'checkout.session.completed', { client_reference_id: u.id, customer: `cus_${u.id}`, payment_status: 'paid' }); const q: P = await p.context().newPage(); await q.setViewportSize({ width: 1000, height: 900 }); await q.route(/googleapis|gstatic|\/email\/|countdown/, (r: P) => r.abort());
  const bad: string[] = []; for (const t of TEMPLATE_META.filter((_, i) => i % of === n)) {
    const d = (await (await req.post(`${x.base}/api/email/designs`, { data: { template: t.id }, headers: H })).json()).design, src = (await (await req.post(`${x.base}/api/email/render`, { data: { doc: d.doc }, headers: H })).json()).html as string; await p.goto(`/editor/${d.id}`, { waitUntil: 'commit' }); await p.locator('#em-page [data-kind="section"]').first().waitFor(); await q.setContent(src, { waitUntil: 'commit' }); await q.waitForTimeout(60);
    const a: string[] = await p.evaluate(read, '#em-page'), b: string[] = await q.evaluate(read, 'body'), left = [...b]; for (const l of a) { const i = left.indexOf(l); if (i >= 0) { left.splice(i, 1); continue; } const word = l.split(' | ')[0]; if (/\{\{/.test(word)) continue; if (/^(\d\d|:|days|hours|minutes|seconds)$/.test(word) && /countdown/.test(src)) continue; /* The clock is a picture in the email. */ const near = left.find((m) => m.split(' | ')[0] === word); bad.push(`${t.name}: canvas “${l}”, email “${near ?? 'missing'}”`); } }
  await p.context().close(); assert.deepEqual(bad, [], `${bad.length} differences`);
});
for (let i = 0; i < 2; i++) part(i, 2);
