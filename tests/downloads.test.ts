import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
const root = resolve(import.meta.dirname, '..'), all = (d: string): string[] => readdirSync(join(root, d)).flatMap((f) => { const p = `${d}/${f}`; return statSync(join(root, p)).isDirectory() ? all(p) : /\.tsx?$/.test(f) ? [p] : []; });
test('every file that a page offers or shows is really there', () => {
  const lost: string[] = []; for (const f of ['app', 'components', 'lib'].flatMap(all)) for (const m of readFileSync(join(root, f), 'utf8').matchAll(/["'`](\/(?:downloads|site|share|email|fonts)\/[\w./-]+\.\w{2,5})["'`]/g)) if (!existsSync(join(root, 'public', m[1]))) lost.push(`${f}: ${m[1]}`); assert.deepEqual(lost, []);
});
test('the Figma plugin to download is the one in the repository', () => {
  const zip = unzipSync(new Uint8Array(readFileSync(join(root, 'public/downloads/gr8r-email-figma.zip')))); for (const f of ['manifest.json', 'code.js', 'ui.html']) assert.equal(strFromU8(zip[`gr8r-email-figma/${f}`]), readFileSync(join(root, 'plugins/figma-email', f), 'utf8'), `${f}: run npm run build:figma-email`);
});
