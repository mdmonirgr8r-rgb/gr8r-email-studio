import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passwordProblem, passwordRules } from '../lib/password';
const ok = (p: string, o = {}) => passwordRules(p, o).filter((r) => r.ok).map((r) => r.id);
test('an empty password follows no rule, so nothing is ticked before somebody types', () => assert.deepEqual(ok(''), []));
test('a password needs eight characters, and has an end', () => { assert.match(passwordProblem('a quiet'), /at least 8/); assert.equal(passwordProblem('a quiet river'), ''); assert.match(passwordProblem('a'.repeat(100) + 'b'.repeat(101)), /at most 200/); });
test('the name and the first part of the address may not stand in it, in any case', () => { for (const p of ['NoraNew2026', 'nora new 1', 'xx-nora.new-xx']) assert.match(passwordProblem(p, { name: 'Nora New', email: 'nora.new@example.com' }), /name and your address/, p); assert.equal(passwordProblem('evening light', { name: 'Eve', email: 'eve@example.com' }), '', 'a very short name is in too many words'); });
test('the ones that everybody tries first are refused', () => { for (const p of ['password', 'Password123', '12345678', 'zzzzzzzzzz']) assert.match(passwordProblem(p), /common/, p); assert.equal(passwordProblem('correct horse'), ''); });
