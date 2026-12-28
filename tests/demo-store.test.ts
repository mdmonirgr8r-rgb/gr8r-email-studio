/** What a demo visitor made has to come back the same on another server. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { blankDoc } from '@/lib/email/schema';
import { getDb } from '@/lib/server/db';
import { dump, restore } from '@/lib/server/demo-store';
test('demo: everything a visitor has survives the move, and nobody else is touched', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gr8r-demo-')); process.env.GR8R_DATA = dir; delete process.env.DATABASE_URL;
  try {
    const db = await getDb(), user = async (n: string) => (await db.q<{ id: string }>('insert into users (email,name,pass) values ($1,$1,$2) returning id', [n, 'x']))[0].id, a = await user('a'), b = await user('b'), design = async (u: string) => (await db.q<{ id: string }>('insert into email_designs (user_id,name,doc,share_token) values ($1,$2,$3::jsonb,$4) returning id', [u, 'D', JSON.stringify(blankDoc()), `t-${u}`]))[0].id, d = await design(a); await design(b);
    const kit = (await db.q<{ id: string }>(`insert into email_brands (user_id,name,data) values ($1,'K','{}') returning id`, [a]))[0].id, con = (await db.q<{ id: string }>(`insert into connections (user_id,kind,provider,name,secret) values ($1,'ai','gemini','G','v1.sealed') returning id`, [a]))[0].id;
    await db.q(`insert into email_collections (user_id,name,brand_id) values ($1,'C',$2)`, [a, kit]); await db.q(`insert into email_assets (user_id,name,mime,w,h,size,bytes) values ($1,'p','image/png',1,1,3,$2)`, [a, new Uint8Array([1, 0, 255])]); await db.q(`insert into email_blocks (user_id,name,data) values ($1,'B','[]')`, [a]); await db.q(`insert into email_campaigns (user_id,design_id,connection_id,name) values ($1,$2,$3,'M')`, [a, d, con]); await db.q(`insert into email_library (user_id,data) values ($1,'{"starred":["x"]}')`, [a]); await db.q(`insert into email_chats (user_id,design_id,role,content) values ($1,$2,'user','hi')`, [a, d]); await db.q(`insert into email_versions (design_id,label,doc) values ($1,'v','{}')`, [d]); await db.q(`insert into email_comments (design_id,user_id,author,body) values ($1,$2,'a','c')`, [d, a]); await db.q(`insert into email_tests (user_id,design_id,address,subject,provider) values ($1,$2,'a@b.co','s','resend')`, [a, d]); await db.q(`insert into email_shares (design_id,mode) values ($1,'comment')`, [d]); await db.q(`insert into api_keys (user_id,name,prefix,hash) values ($1,'k','p','h')`, [a]);
    const was = await dump(db.q, a), other = await dump(db.q, b); for (const [t, l] of Object.entries(was)) assert.equal(l.length, 1, t); await db.tx((t) => restore(t, a, {})); assert.equal((await dump(db.q, a)).email_designs.length, 0);
    await db.tx((t) => restore(t, a, JSON.parse(JSON.stringify(was)))); assert.deepEqual(await dump(db.q, a), was); assert.deepEqual(await dump(db.q, b), other); await db.tx((t) => restore(t, a, was)); assert.deepEqual(await dump(db.q, a), was, 'twice is the same as once');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
