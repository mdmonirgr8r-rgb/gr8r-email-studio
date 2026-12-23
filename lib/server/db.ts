import { readdir, readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { HttpError } from './http';
import { testStage } from './testing';

type Row = Record<string, unknown>;
export interface Db { q<T = Row>(sql: string, params?: unknown[]): Promise<T[]>; tx<T>(fn: (q: Db['q']) => Promise<T>): Promise<T>; exec(sql: string): Promise<void> }

/**
 * Where accounts and their work are kept. 'missing' is a hosted server without DATABASE_URL. Its own disk is private to one instance and is thrown away
 * with it, so nothing is written there: a refused save can be repeated, a save that disappears later cannot.
 * 'demo' is the one exception: a private test site (GR8R_STAGE=staging, never production) may run without a database. It keeps work in memory, says so on every
 * page, and takes no real accounts.
 */
export const storageMode = (): 'postgres' | 'local' | 'missing' | 'demo' => (process.env.DATABASE_URL ? 'postgres' : process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY ? (testStage() === 'staging' ? 'demo' : 'missing') : 'local');
export const NO_STORAGE = 'This server has no database, so nothing can be saved in an account here. The site owner has to set DATABASE_URL. Work you do now stays in this browser.';
async function connect(): Promise<Db> {
  if (storageMode() === 'missing') throw new HttpError(503, NO_STORAGE, 'storage');
  if (process.env.DATABASE_URL) {
    const { Pool } = (await import('pg')).default;
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: process.env.VERCEL ? 5 : 10, idleTimeoutMillis: 10e3, connectionTimeoutMillis: 15e3 });
    pool.on('error', (e) => console.error('[db]', e.message)); // A hosted database closes idle connections. The pool opens a new one.
    return {
      q: async <T,>(s: string, p: unknown[] = []) => (await pool.query(s, p)).rows as T[],
      exec: async (s) => { await pool.query(s); },
      tx: async (fn) => { const c = await pool.connect(); try { await c.query('begin'); const r = await fn(async <T,>(s: string, p: unknown[] = []) => (await c.query(s, p)).rows as T[]); await c.query('commit'); return r; } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); } },
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const demo = storageMode() === 'demo', dir = process.env.GR8R_DATA ?? join(process.cwd(), '.data');
  if (!demo) mkdirSync(dir, { recursive: true });
  const pg = demo ? await PGlite.create() : await PGlite.create(join(dir, 'pg'));
  return {
    q: async <T,>(s: string, p: unknown[] = []) => (await pg.query<T>(s, p as never[])).rows,
    exec: async (s) => { await pg.exec(s); },
    tx: (fn) => pg.transaction((t) => fn(async <T,>(s: string, p: unknown[] = []) => (await t.query<T>(s, p as never[])).rows)) as Promise<never>,
  };
}
/** Numbered files in db/migrations run once each, in order, in the same transaction as their record. A file that has run is never edited, only followed by a new one. */
export const migrations = async () => { const dir = join(process.cwd(), 'db/migrations'); return Promise.all((await readdir(dir)).filter((n) => /^\d{4}_[\w-]+\.sql$/.test(n)).sort().map(async (n) => { const sql = await readFile(join(dir, n), 'utf8'); return { id: n.slice(0, -4), sql, hash: createHash('sha256').update(sql).digest('hex') }; })); };
async function migrate(q: Db['q'], exec: (s: string) => Promise<unknown>) {
  await exec('create table if not exists schema_migrations (id text primary key, hash text not null, applied_at timestamptz not null default now())');
  const done = new Map((await q<{ id: string; hash: string }>('select id, hash from schema_migrations')).map((m) => [m.id, m.hash]));
  for (const m of await migrations()) { const was = done.get(m.id); if (was && was !== m.hash) throw new Error(`Migration ${m.id} was changed after it ran. Undo the edit and add a new file.`); if (was) continue; await exec(m.sql); await q('insert into schema_migrations (id, hash) values ($1,$2)', [m.id, m.hash]); }
}
/** Production and preview must never share a database. The first deployment writes its kind into it, and the other kind is refused. */
const stage = () => (process.env.VERCEL_ENV === 'production' ? 'production' : process.env.VERCEL_ENV === 'preview' ? 'preview' : process.env.GR8R_STAGE || '');
async function stamp(q: Db['q']) { const now = stage(); if (!now) return; const [m] = await q<{ value: string }>(`insert into meta values ('environment', $1) on conflict (key) do update set value = meta.value returning value`, [now]); if (m.value !== now) throw new HttpError(503, `This database belongs to the ${m.value} site. Give the ${now} site its own DATABASE_URL.`, 'storage'); }
/** The database of Gr8r Elements has the icon tables. Starting on it by mistake would mix two products, so it is refused before anything is written. */
async function alone(q: Db['q']) { if ((await q(`select 1 from information_schema.tables where table_schema = current_schema() and table_name in ('icons', 'collection_items')`)).length) throw new HttpError(503, 'This database belongs to Gr8r Elements. Give Gr8r Email Studio its own DATABASE_URL.', 'storage'); }
/** Brings the tables up to date once per version. On a shared database several servers can start together, so one does the work and the others wait for it. */
export async function prepare(db: Db) {
  const want = createHash('sha256').update((await migrations()).map((m) => m.hash).join('')).digest('hex');
  const done = async (q: Db['q']) => (await q(`select 1 as x from information_schema.tables where table_schema = current_schema() and table_name = 'meta'`)).length > 0 && (await q<{ value: string }>(`select value from meta where key = 'ready'`))[0]?.value === want;
  await alone(db.q); if (!process.env.DATABASE_URL) { await migrate(db.q, db.exec); return; } if (await done(db.q)) { await stamp(db.q); return; }
  const { Client } = (await import('pg')).default, c = new Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
  const q = async <T,>(s: string, p: unknown[] = []) => (await c.query(s, p)).rows as T[];
  try { await c.query('begin'); await c.query('select pg_advisory_xact_lock(716253842)'); if (!(await done(q))) { await c.query('create table if not exists meta (key text primary key, value text not null)'); await stamp(q); await migrate(q, (s) => c.query(s)); await c.query(`insert into meta values ('ready',$1) on conflict (key) do update set value = excluded.value`, [want]); } await c.query('commit'); }
  catch (e) { await c.query('rollback').catch(() => { /* the connection is gone */ }); throw e; } finally { await c.end(); }
}
const g = globalThis as unknown as { __gr8rEmailDb?: Promise<Db> }; 
export function getDb(): Promise<Db> {
  return (g.__gr8rEmailDb ??= (async () => { const db = await connect(); await prepare(db); return db; })().catch((e) => { g.__gr8rEmailDb = undefined; throw e; }));
}
/** Several writes that count as one. If any of them fails, none of them happened. */
export const tx = async <T,>(fn: (q: Db['q']) => Promise<T>) => (await getDb()).tx(fn);
export const q = async <T = Row,>(sql: string, params: unknown[] = []) => (await getDb()).q<T>(sql, params);
