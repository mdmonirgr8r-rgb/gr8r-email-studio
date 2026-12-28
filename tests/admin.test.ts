import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { may, ROLES, type Role } from '@/lib/admin';
import { base32, check, codeAt, stepOf, unbase32 } from '@/lib/server/totp';
test('two step codes follow the open standard, work once, and forgive a clock that is a little off', () => {
  const s = base32(Buffer.from('12345678901234567890')); assert.equal(unbase32(s).toString(), '12345678901234567890');
  /* The vectors of RFC 6238, last six digits. */ for (const [t, code] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [20000000000, '353130']] as const) assert.equal(codeAt(s, stepOf(t * 1000)), code);
  const now = 1234567890e3, at = stepOf(now); assert.equal(check(s, '005924', 0, now), at); assert.equal(check(s, '005924', at, now), 0, 'not twice'); assert.equal(check(s, codeAt(s, at - 1), 0, now), at - 1); assert.equal(check(s, codeAt(s, at - 2), 0, now), 0); assert.equal(check(s, 'abcdef', 0, now), 0);
});
test('only a super admin reads the log, gives roles or changes the system', () => { for (const r of Object.keys(ROLES) as Role[]) for (const p of ['audit.view', 'admins.edit', 'system.edit'] as const) assert.equal(may(r, p), r === 'super', `${r} ${p}`); assert.equal(may('finance', 'people.edit'), false); assert.equal(may('reviewer', 'people.view'), false); });
test('the audit log takes new entries and refuses every change, even from the database itself', async () => {
  const db = await PGlite.create(); for (const f of readdirSync('db/migrations').filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(`db/migrations/${f}`, 'utf8')); await db.query(`insert into audit_log (actor_id, actor, role, action) values (gen_random_uuid(), 'a@example.com', 'super', 'admin.in')`);
  for (const q of [`update audit_log set actor = 'x'`, 'delete from audit_log', 'truncate audit_log']) await assert.rejects(db.query(q), /cannot be changed/, q); assert.equal((await db.query('select actor from audit_log')).rows.length, 1); await db.close();
});
