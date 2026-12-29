/** One address: the pages of every other production host lead to the main one, and what programs and sent emails use stays where it is. Next's own matcher decides, not a copy of it. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match';
import { matchHas, prepareDestination } from 'next/dist/shared/lib/router/utils/prepare-destination';
import { MAIN, oneAddress, publicUrl } from '../lib/server/origin';
const go = (env: Record<string, string>, url: string) => {
  const u = new URL(url), query = Object.fromEntries(u.searchParams);
  for (const r of oneAddress(env)) { const params = getPathMatch(r.source, { strict: true, removeUnnamedParams: true })(u.pathname); if (!params || !matchHas({ headers: { host: u.host } } as never, query, [], r.missing)) continue; const { parsedDestination: d } = prepareDestination({ appendParamsToQuery: false, destination: r.destination, params, query }); const q = new URLSearchParams(d.query as Record<string, string>).toString(); assert.equal(r.permanent, true, 'permanent is a 308'); return `https://${d.hostname}${d.pathname}${q ? `?${q}` : ''}`; }
  return null;
};
const live = { VERCEL_ENV: 'production', VERCEL_URL: 'gr8r-email-studio-abc123-gr8r2.vercel.app' }, other = 'https://gr8r-email-studio-gr8r2.vercel.app';
test('without APP_URL, pages of the other production host lead to the main address', () => {
  assert.equal(publicUrl(live), MAIN); assert.equal(MAIN, 'https://gr8r-email-studio.vercel.app');
  for (const p of ['/', '/pricing', '/templates/flash-sale', '/signin', '/app', '/editor/123', '/contact', '/emails?show=trash', '/features', '/unknown/page', '/mail', '/v/abc']) assert.equal(go(live, other + p), MAIN + p, p);
  for (const p of ['/', '/pricing', '/app']) assert.equal(go(live, MAIN + p), null, `${p} on the main address stays`);
});
test('APP_URL wins as soon as it is set, and then both other hosts lead to it', () => {
  const own = { ...live, APP_URL: 'https://studio.example.com/' }; assert.equal(publicUrl(own), 'https://studio.example.com');
  for (const h of [other, MAIN]) assert.equal(go(own, `${h}/pricing`), 'https://studio.example.com/pricing'); assert.equal(go(own, 'https://studio.example.com/pricing'), null);
});
test('the API, webhooks, pictures, files and links in sent emails answer on every address', () => {
  for (const p of ['/api/health', '/api/billing/webhook', '/api/webhooks/send', '/api/email/assets/1.png', '/email/art/a.jpg', '/email/previews/a.webp', '/share/home.jpg', '/site/a.jpg', '/fonts/email/a.woff2', '/downloads/gr8r-email-figma.zip', '/icon.svg', '/_next/static/a.js', '/.well-known/oauth-authorization-server', '/e/token', '/u/token', '/f/token', '/c/token', '/m/token']) assert.equal(go(live, other + p), null, p);
});
test('previews, a local server and the address of one deployment are never redirected', () => {
  assert.deepEqual(oneAddress({ VERCEL_ENV: 'preview', VERCEL_URL: 'x-git-preview.vercel.app' }), []); assert.deepEqual(oneAddress({}), []); assert.equal(go(live, `https://${live.VERCEL_URL}/pricing`), null);
  assert.equal(publicUrl({ VERCEL_ENV: 'preview', VERCEL_URL: 'one.vercel.app', VERCEL_BRANCH_URL: 'branch.vercel.app' }), 'https://branch.vercel.app'); assert.equal(publicUrl({}), '');
});
