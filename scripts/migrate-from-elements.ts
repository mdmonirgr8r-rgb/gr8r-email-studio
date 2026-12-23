/**
 * Copies the people of Email Studio and their work from the database of Gr8r Elements into the database of this product.
 *   SOURCE_DATABASE_URL=... DATABASE_URL=... npm run migrate:users                 looks and reports, changes nothing
 *   SOURCE_DATABASE_URL=... DATABASE_URL=... npm run migrate:users -- --apply      copies and compares every row
 * The source is opened in a read only transaction, so it cannot be changed from here. The target is written in one transaction: everything or nothing.
 * Rows that are already there are never overwritten, so a second run only adds what is missing.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import pg from 'pg';
import { getDb } from '../lib/server/db';
import { fileStore, putFile, sign } from '../lib/server/files';
type Row = Record<string, unknown>; type Client = InstanceType<typeof pg.Client>;
/** Parents before children. `key` finds a row again. Sessions, codes, OAuth logins and payment events stay behind on purpose. */
const TABLES: { name: string; key: string; own: string; batch?: number }[] = [
  { name: 'users', key: 'id', own: 't.id' }, { name: 'api_keys', key: 'id', own: 't.user_id' }, { name: 'email_library', key: 'user_id', own: 't.user_id' }, { name: 'email_brands', key: 'id', own: 't.user_id' }, { name: 'email_collections', key: 'id', own: 't.user_id' }, { name: 'email_blocks', key: 'id', own: 't.user_id' }, { name: 'email_assets', key: 'id', own: 't.user_id', batch: 10 },
  { name: 'email_designs', key: 'id', own: 't.user_id' }, { name: 'email_versions', key: 'id', own: '(select user_id from email_designs d where d.id = t.design_id)' }, { name: 'connections', key: 'id', own: 't.user_id' }, { name: 'connection_log', key: 'id', own: 't.user_id' }, { name: 'email_campaigns', key: 'id', own: 't.user_id' }, { name: 'email_chats', key: 'id', own: 't.user_id' }, { name: 'email_comments', key: 'id', own: '(select user_id from email_designs d where d.id = t.design_id)' }, { name: 'email_tests', key: 'id', own: 't.user_id' },
];
const WORK = ['email_designs', 'email_blocks', 'email_brands', 'email_assets', 'email_collections', 'connections', 'email_campaigns', 'email_library'];
const sha = (v: Uint8Array | string) => createHash('sha256').update(v).digest('hex');
/** The same value reads the same from both servers, whatever the order of keys in JSON. */
const plain = (v: unknown): unknown => (v instanceof Date ? v.toISOString() : v instanceof Uint8Array ? sha(v) : Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, plain(x)])) : v);
const keyOf = (name: string) => { const v = process.env[name]; if (!v) return null; const b = Buffer.from(v, 'base64'); if (b.length !== 32) throw new Error(`${name} must be 32 bytes in base64.`); return b; };
const unseal = (k: Buffer, s: string, owner: string) => { const [, iv, tag, b] = s.split('.').map((x) => Buffer.from(x, 'base64url')), d = createDecipheriv('aes-256-gcm', k, iv); d.setAAD(Buffer.from(owner)); d.setAuthTag(tag); return Buffer.concat([d.update(b), d.final()]); };
const reseal = (k: Buffer, data: Buffer, owner: string) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', k, iv); c.setAAD(Buffer.from(owner)); const b = Buffer.concat([c.update(data), c.final()]); return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), b.toString('base64url')].join('.'); };
/** An image from wherever Elements kept it. */
async function bytesOf(r: Row): Promise<Uint8Array> {
  if (!r.store || r.store === 'db') { if (!r.bytes) throw new Error(`Image ${r.id} has no content.`); return new Uint8Array(r.bytes as Buffer); } const e = process.env; let res: Response;
  if (r.store === 's3' && e.SOURCE_S3_BUCKET) { const path = String(r.key).split('/').map(encodeURIComponent).join('/'), region = e.SOURCE_S3_REGION || 'us-east-1', url = new URL(e.SOURCE_S3_ENDPOINT ? `${e.SOURCE_S3_ENDPOINT.replace(/\/$/, '')}/${e.SOURCE_S3_BUCKET}/${path}` : `https://${e.SOURCE_S3_BUCKET}.s3.${region}.amazonaws.com/${path}`); res = await fetch(url, { headers: sign({ method: 'GET', url, headers: {}, body: '', region, key: e.SOURCE_S3_ACCESS_KEY_ID ?? '', secret: e.SOURCE_S3_SECRET_ACCESS_KEY ?? '' }) }); }
  else if (r.url) res = await fetch(String(r.url)); else throw new Error(`Image ${r.id} is in S3. Set SOURCE_S3_BUCKET and its keys.`); if (!res.ok) throw new Error(`Image ${r.id} could not be read: ${res.status}.`); return new Uint8Array(await res.arrayBuffer());
}
export interface Report { applied: boolean; people: number; skipped: { id: string; why: string }[]; tables: Record<string, { found: number; copied: number; there: number; checked: number }>; reconnect: number; files: string }
export async function migrate(o: { apply: boolean; all?: boolean; log?: (s: string) => void }): Promise<Report> {
  const from = process.env.SOURCE_DATABASE_URL, to = process.env.DATABASE_URL, say = o.log ?? (() => { /* quiet */ }); if (!from || !to) throw new Error('Set SOURCE_DATABASE_URL (Gr8r Elements) and DATABASE_URL (this product).');
  const same = (u: string) => { const x = new URL(u); return `${x.hostname}:${x.port || 5432}${x.pathname}`; }; if (same(from) === same(to)) throw new Error('Source and target are the same database.');
  const oldKey = keyOf('SOURCE_CREDENTIALS_KEY'), newKey = keyOf('CREDENTIALS_KEY'), src = new pg.Client({ connectionString: from }), dst = new pg.Client({ connectionString: to }); await getDb(); await src.connect(); await dst.connect();
  const rows = async (c: Client, sql: string, p: unknown[] = []) => (await c.query(sql, p)).rows as Row[], cols = async (c: Client, t: string) => (await rows(c, 'select column_name as n from information_schema.columns where table_schema = current_schema() and table_name = $1 and is_generated = $2', [t, 'NEVER'])).map((r) => String(r.n));
  const report: Report = { applied: o.apply, people: 0, skipped: [], tables: {}, reconnect: 0, files: fileStore() };
  try {
    await src.query('begin transaction isolation level repeatable read read only'); await dst.query('begin'); await dst.query('select pg_advisory_xact_lock(716253843)');
    if (!(await cols(src, 'icons')).length || !(await cols(src, 'email_designs')).length) throw new Error('SOURCE_DATABASE_URL is not a database of Gr8r Elements.');
    const has = new Set<string>(); for (const t of TABLES) if ((await cols(src, t.name)).length) has.add(t.name);
    const people = await rows(src, `select id, email, temp_pass from users u where ${o.all ? 'true' : WORK.filter((t) => has.has(t)).map((t) => `exists (select 1 from ${t} x where x.user_id = u.id)`).join(' or ')} order by created_at`), ids: string[] = [];
    for (const p of people) { if (p.temp_pass) { report.skipped.push({ id: String(p.id), why: 'demo account for testing' }); continue; } const [other] = await rows(dst, 'select id from users where email = $1 and id <> $2', [p.email, p.id]); if (other) { report.skipped.push({ id: String(p.id), why: 'an account with this address was already made in the new product' }); continue; } ids.push(String(p.id)); }
    report.people = ids.length; say(`${ids.length} people to copy, ${report.skipped.length} left out`);
    for (const t of TABLES) {
      const c = (report.tables[t.name] = { found: 0, copied: 0, there: 0, checked: 0 }); if (!has.has(t.name) || !ids.length) continue; const there = await cols(dst, t.name), list = (await cols(src, t.name)).filter((x) => there.includes(x)), names = list.map((x) => `"${x}"`).join(), auto = ['connection_log', 'email_chats'].includes(t.name);
      await src.query(`declare cur_${t.name} no scroll cursor for select ${list.map((x) => `t."${x}"`).join()} from ${t.name} t where ${t.own} = any($1::uuid[]) order by t.${t.key}`, [ids]);
      for (;;) {
        const l = await rows(src, `fetch ${t.batch ?? 200} from cur_${t.name}`); if (!l.length) break; c.found += l.length;
        for (const r of l) {
          const w: Row = { ...r }; let secret: Buffer | null = null, picture: Uint8Array | null = null;
          if (t.name === 'connections' && r.secret) { try { if (!oldKey || !newKey) throw new Error(); secret = unseal(oldKey, String(r.secret), String(r.user_id)); w.secret = reseal(newKey, secret, String(r.user_id)); } catch { w.secret = null; w.status = 'error'; w.message = 'Enter the key again. It could not be moved from the earlier version.'; report.reconnect++; } }
          if (!o.apply) continue; const [exists] = await rows(dst, `select 1 from ${t.name} where ${t.key} = $1`, [r[t.key]]); if (exists) { c.there++; continue; }
          if (t.name === 'email_assets') { picture = await bytesOf(r); if (picture.length !== Number(r.size)) throw new Error(`Image ${r.id} has ${picture.length} bytes and not ${r.size}.`); const f = await putFile(`email/${r.id}.${String(r.mime).split('/')[1].replace('jpeg', 'jpg')}`, picture, String(r.mime)); Object.assign(w, { store: f.store, key: f.key, url: f.url, bytes: f.store === 'db' ? Buffer.from(picture) : null }); }
          const k = Object.keys(w); await dst.query(`insert into ${t.name} (${k.map((x) => `"${x}"`).join()}) ${auto ? 'overriding system value ' : ''}values (${k.map((_, i) => `$${i + 1}`).join()})`, k.map((x) => { const v = w[x]; return v && typeof v === 'object' && !(v instanceof Date) && !(v instanceof Uint8Array) ? JSON.stringify(v) : v; })); c.copied++;
          /* Read back and compare with the source, not with what was meant to be written. */
          const [n] = await rows(dst, `select ${names} from ${t.name} where ${t.key} = $1`, [r[t.key]]), skip = new Set(t.name === 'email_assets' ? ['store', 'key', 'url', 'bytes'] : t.name === 'connections' ? ['secret', ...(r.secret && !secret ? ['status', 'message'] : [])] : []), bad = list.filter((x) => !skip.has(x) && JSON.stringify(plain(n[x])) !== JSON.stringify(plain(r[x])));
          if (bad.length) throw new Error(`${t.name} ${r[t.key]} differs after the copy: ${bad.join(', ')}.`); if (secret && !unseal(newKey!, String(n.secret), String(r.user_id)).equals(secret)) throw new Error(`The key of connection ${r.id} differs after the copy.`); if (picture && n.store === 'db' && sha(n.bytes as Buffer) !== sha(picture)) throw new Error(`Image ${r.id} differs after the copy.`); c.checked++;
        }
      }
      await src.query(`close cur_${t.name}`); if (o.apply && auto) await dst.query(`select setval(pg_get_serial_sequence('${t.name}', 'id'), greatest((select coalesce(max(id), 0) from ${t.name}), 1))`); say(`${t.name}: ${c.found} found${o.apply ? `, ${c.copied} copied and compared, ${c.there} already there` : ''}`);
    }
    await dst.query(o.apply ? 'commit' : 'rollback'); return report;
  } catch (e) { await dst.query('rollback').catch(() => { /* the connection is gone */ }); throw e; } finally { await src.query('rollback').catch(() => { /* nothing was written */ }); await src.end(); await dst.end(); }
}
if (process.argv[1] && import.meta.filename === process.argv[1]) {
  try { const r = await migrate({ apply: process.argv.includes('--apply'), all: process.argv.includes('--all'), log: console.log }); for (const s of r.skipped) console.log(`Left out: account ${s.id}, ${s.why}`); if (r.reconnect) console.log(`${r.reconnect} connections need their key again. Set SOURCE_CREDENTIALS_KEY and CREDENTIALS_KEY to move the keys too.`); const f = `migration-report-${Date.now()}.json`; writeFileSync(f, JSON.stringify(r, null, 1)); console.log(r.applied ? `Done. Report: ${f}` : `Nothing was changed. Add --apply to copy. Report: ${f}`); process.exit(0); }
  catch (e) { console.error(`Stopped. Nothing was changed in either database.\n${(e as Error).message}`); process.exit(1); }
}
