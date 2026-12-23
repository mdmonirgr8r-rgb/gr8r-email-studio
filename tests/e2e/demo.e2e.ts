/** The one click demo on a test site without a database, the way a visitor sees it. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { setup } from './browser';
import { root } from './helpers';
const x = setup(async () => ({ GR8R_STAGE: 'staging', VERCEL: '1', VERCEL_ENV: 'preview', CREDENTIALS_KEY: Buffer.alloc(32, 7).toString('base64') }));
const axe = async (p: any, name: string) => { await p.addScriptTag({ path: join(root, 'node_modules/axe-core/axe.min.js') }); assert.deepEqual(await p.evaluate(() => (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'], iframes: false }).then((r: any) => r.violations.map((v: any) => `${v.id} ${v.nodes[0].target}`))), [], name); }; // eslint-disable-line @typescript-eslint/no-explicit-any
test('open demo, use a premium template, keep it when the server forgets, and sign out', async () => {
  const p = await x.page(); await p.goto('/'); await p.getByText('Demo mode.').waitFor(); await axe(p, 'home'); if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, 'demo-out.png') }); await p.goto('/signin'); assert.equal(await p.getByLabel('Password').count(), 0); await axe(p, 'sign in'); if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, 'demo-signin.png') });
  await p.goto('/templates?view=all'); await p.getByRole('banner').getByRole('button', { name: 'Open demo' }).click(); await p.getByText('Every Pro feature is on').waitFor(); assert.equal(await p.getByRole('link', { name: 'Unlock' }).count(), 0); await p.getByRole('button', { name: 'Preview Magazine Layout' }).click(); await p.getByRole('button', { name: 'Use template' }).click(); await p.waitForURL(/editor\/[\da-f-]{36}/); await p.locator('#em-page').waitFor(); const id = p.url().split('/').pop();
  /* The email is gone from the server, as after a restart. The next save makes it again. */
  await p.evaluate(async (i: string) => { await fetch(`/api/email/designs/${i}`, { method: 'DELETE' }); await fetch(`/api/email/designs/${i}?forever`, { method: 'DELETE' }); }, id); await p.locator('#em-page [data-kind="section"]').nth(1).click({ position: { x: 3, y: 3 } }); await p.keyboard.press('Control+d'); await p.waitForURL((u: URL) => /editor\/[\da-f-]{36}/.test(u.pathname) && !u.pathname.endsWith(id!)); await p.locator('[data-status="saved"]').waitFor(); assert.equal(await p.getByText('Not saved.').count(), 0); await p.reload(); await p.locator('#em-page').waitFor();
  for (const u of ['/campaigns', '/brand', '/blocks', '/assets', '/sending', '/connections', '/account', '/pro']) { await p.goto(u); assert.equal(await p.locator('main').getByRole('button', { name: 'Open demo' }).count(), 0, u); } await p.goto('/campaigns'); await p.getByRole('button', { name: 'New campaign' }).first().click(); await p.waitForURL(/campaigns\/.+/);
  await p.getByRole('button', { name: 'Your account' }).click(); await p.getByRole('button', { name: 'Sign out' }).click(); await p.getByRole('banner').getByRole('button', { name: 'Open demo' }).waitFor(); await p.context().close();
});
test('no console errors', () => assert.deepEqual(x.errors, []));
