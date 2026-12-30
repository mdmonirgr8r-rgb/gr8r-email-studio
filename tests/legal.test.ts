/** The drafts of the legal texts: complete, plain, and true to what the software does. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CREATOR_SHARE, HOLD_DAYS, PER_DAY } from '@/lib/market';
import { COOKIES, LEGAL, LEGAL_IDS } from '@/lib/site/legal';
import { DRAFTS, OPEN, PROPOSED } from '@/lib/site/legal-drafts';
const heads = (t: string) => [...t.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
test('every legal page has a full text with all of its sections, in plain words', () => {
  for (const id of LEGAL_IDS) { const t = DRAFTS[id]; assert.deepEqual(heads(t), [...LEGAL[id].heads], id); assert.ok(t.split(/\s+/).length > 300, id); assert.doesNotMatch(t, /[—–“”]|lorem|TODO/i, id); for (const s of t.split(/^## .+$/m).slice(1)) assert.ok(s.trim().length > 40, `${id}: an empty section`); for (const [, to] of t.matchAll(/\]\((\/[a-z/-]*)\)/g)) assert.ok([...Object.values(LEGAL).map((l) => l.path), '/contact', '/pricing', '/status', '/sell', '/sell/rules'].includes(to), `${id}: ${to}`); }
});
test('what only the owner knows stays marked, so no unfinished text can come into force', () => { for (const id of ['terms', 'privacy', 'refunds', 'cookies', 'creators'] as const) assert.ok(DRAFTS[id].includes(OPEN), id); assert.match(DRAFTS.terms, /OWNER TO DECIDE: full legal name/); assert.ok(PROPOSED.length >= 8); });
test('the numbers in the texts are the numbers of the software', () => {
  assert.ok(DRAFTS.creators.includes(`${CREATOR_SHARE * 100} percent`)); assert.ok(DRAFTS.creators.includes(`waits ${HOLD_DAYS} days`)); assert.ok(DRAFTS.creators.includes(`send in ${PER_DAY} times in 24 hours`)); assert.ok(DRAFTS.refunds.includes(`within ${HOLD_DAYS} days after you bought it`), 'a buyer cannot ask after the money has left');
  for (const w of ['how many people work on your emails', 'where you send from', 'name of your company']) assert.ok(DRAFTS.privacy.includes(w), `the privacy policy names the answers from the start: ${w}`); assert.ok(COOKIES.length >= 7);
});
