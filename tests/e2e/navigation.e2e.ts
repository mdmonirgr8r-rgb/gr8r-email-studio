/** One menu on the left, on every page and every width: same places, one marked, closes to icons, and the pages stand on one line. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup } from './browser';
type P = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const x = setup(), api = (p: P) => async (path: string, method = 'GET', data?: unknown) => { const r = await p.context().request.fetch(`${x.base}/api/${path}`, { method, data, headers: { origin: x.base } }); return { status: r.status(), data: await r.json().catch(() => null) }; };
const signed = async () => { const p = await x.page(), a = api(p); assert.equal((await a('auth/register', 'POST', { email: `n${Math.random().toString(36).slice(2)}@example.com`, password: 'correct horse', name: 'Nav' })).status, 201); return { p, a }; };
const PLACES: [string, string][] = [['/app', 'Home'], ['/emails', 'Emails'], ['/app/templates', 'Templates'], ['/campaigns', 'Campaigns'], ['/brand', 'Brand kit'], ['/blocks', 'Saved blocks'], ['/assets', 'Assets'], ['/audience', 'Audience'], ['/reports', 'Reports'], ['/connections', 'Integrations'], ['/account', 'Settings']];
for (const w of [390, 768, 1024, 1440, 1920]) test(`at ${w} px: the same places on every page, one marked, one line for the content`, async () => {
  const { p } = await signed(); await p.setViewportSize({ width: w, height: 900 }); const lefts = new Set<number>(), names = PLACES.map((q) => q[1]);
  for (const [u, name] of PLACES) {
    await p.goto(u); await p.locator('main h1').first().waitFor(); const h = Math.round((await p.locator('main h1').first().boundingBox()).x); lefts.add(h);
    const phone = w < 768, side = p.locator(phone ? 'dialog[aria-label="Navigation"]' : 'aside[aria-label="Sidebar"]'); if (phone) { assert.equal(await p.locator('aside[aria-label="Sidebar"]').isVisible(), false); await p.getByRole('button', { name: 'Open navigation' }).click(); } await side.getByRole('link', { name, exact: true }).waitFor();
    for (const n of names) assert.equal(await side.getByRole('link', { name: n, exact: true }).count(), 1, `${u}: ${n} is there once`); assert.deepEqual(await side.locator('[aria-current="page"]').allInnerTexts().then((l: string[]) => l.map((t) => t.trim())), [name], `${u} marks one place`); if (phone) await p.keyboard.press('Escape');
  }
  assert.equal(lefts.size, 1, `every title starts at the same line, not ${[...lefts]}`); await p.context().close();
});
test('the menu closes to icons, names them in a tooltip, and stays closed after a reload', async () => {
  const { p } = await signed(); await p.goto('/app'); const s = p.getByRole('complementary', { name: 'Sidebar' }), wide = async () => Math.round((await s.boundingBox()).width); assert.equal(await wide(), 240); await s.getByRole('button', { name: 'Close the sidebar' }).click(); await p.waitForFunction(() => document.querySelector('aside[aria-label="Sidebar"]')!.getBoundingClientRect().width < 80); const small = await wide();
  await s.getByRole('link', { name: 'Campaigns' }).hover(); await p.getByRole('tooltip').filter({ hasText: 'Campaigns' }).waitFor(); await p.reload(); await s.waitFor(); assert.equal(await wide(), small, 'closed also after a reload'); await p.goto('/emails'); assert.equal(await wide(), small); await s.getByRole('button', { name: 'Open the sidebar' }).click(); await p.waitForFunction(() => document.querySelector('aside[aria-label="Sidebar"]')!.getBoundingClientRect().width === 240); await p.context().close();
});
test('without an account: a deleted draft waits in the trash, comes back with Undo and with Restore', async () => {
  const p = await x.page(); await p.goto('/app/templates?view=all'); await p.getByRole('button', { name: 'Preview Password Reset' }).click(); await p.getByRole('button', { name: 'Use template' }).click(); await p.waitForURL(/editor\/local-/); await p.locator('#em-page').waitFor(); await p.waitForTimeout(900); await p.goto('/emails');
  const open = p.getByRole('link', { name: 'Open Password Reset' }), del = async () => { await p.getByRole('button', { name: 'Actions for Password Reset' }).first().click(); await p.getByRole('dialog', { name: 'Actions for Password Reset' }).getByRole('button', { name: 'Delete', exact: true }).click(); await open.first().waitFor({ state: 'detached' }); };
  await open.first().waitFor(); await del(); await p.getByRole('button', { name: 'Undo' }).click(); await open.first().waitFor(); await del(); await p.goto('/emails?show=trash'); await p.getByRole('button', { name: 'Restore Password Reset' }).click(); await p.getByText('The trash is empty').waitFor(); await p.goto('/emails'); await open.first().waitFor(); await del();
  await p.goto('/emails?show=trash'); await p.getByRole('button', { name: 'Delete Password Reset for good' }).click(); const d = p.getByRole('dialog', { name: /for good/ }); await d.getByRole('button', { name: 'Cancel' }).click(); await p.getByRole('button', { name: 'Restore Password Reset' }).waitFor(); await p.getByRole('button', { name: 'Delete Password Reset for good' }).click(); await d.getByRole('button', { name: 'Delete for good' }).click(); await p.getByText('The trash is empty').waitFor(); await p.context().close();
});
test('no console errors', () => assert.deepEqual(x.errors, []));
