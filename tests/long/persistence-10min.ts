/** The test from the QA report: create, edit, wait ten minutes, redeploy, reopen, compare. Run: npm run test:persistence */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeAll, readAll } from '../e2e/persistence-kit';
import { root, serve } from '../e2e/helpers';
import { objects, postgres } from '../pg';
const MIN = +(process.env.WAIT_MINUTES ?? 10), say = (t: string) => console.log(`${new Date().toISOString().slice(11, 19)}  ${t}`);
/** A second deployment: its own folder and its own build, sharing nothing with the first but the database and the file storage. */
function deploy(name: string) { const d = mkdtempSync(join(tmpdir(), `gr8r-${name}-`)); for (const f of readdirSync(root)) if (!['.git', '.next', '.data', 'node_modules'].includes(f) && !f.startsWith('.env')) cpSync(join(root, f), join(d, f), { recursive: true, verbatimSymlinks: true }); execFileSync('cp', ['-al', join(root, 'node_modules'), join(d, 'node_modules')]); execFileSync(process.execPath, [join(d, 'node_modules/next/dist/bin/next'), 'build'], { cwd: d, stdio: 'pipe' }); return d; }
const pg = await postgres(), s3 = await objects(), env = { DATABASE_URL: await pg.create('ten'), CREDENTIALS_KEY: Buffer.alloc(32, 3).toString('base64'), ...s3.env }, dirs: string[] = [];
try {
  dirs.push(deploy('one')); say('deployment 1 is built'); let a = await serve(env, '/api/health', dirs[0]), b = await serve(env, '/api/health', dirs[0]); const m = await makeAll(a.base); await readAll(b.base, m); say('created one of everything on instance A, read it on instance B');
  for (let i = 1; i <= MIN; i++) { await new Promise((r) => setTimeout(r, 60e3)); await readAll(i % 2 ? a.base : b.base, m); say(`minute ${i}: everything is there`); }
  await a.stop(); await b.stop(); rmSync(dirs[0], { recursive: true, force: true }); say('both instances are gone, with their disks'); dirs.push(deploy('two')); say('deployment 2 is built from scratch'); a = await serve(env, '/api/health', dirs[1]); await readAll(a.base, m); await a.stop(); say(`PASS: emails, templates, images, campaigns, brand kits, saved blocks, comments, versions and collections survived ${MIN} minutes and a new deployment`);
} finally { pg.stop(); await s3.stop(); dirs.forEach((d) => rmSync(d, { recursive: true, force: true })); }
process.exit(0);
