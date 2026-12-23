/**
 * The original Gr8r artwork in packages/gr8r-assets is a copy with a record. This tool proves that the copy is untouched and brings in a newer one.
 *   npm run assets:check
 *   npm run assets:update -- --from ../gr8r-elements [--ref v1.2.0]          shows what would change
 *   npm run assets:update -- --from ../gr8r-elements [--ref v1.2.0] --apply  takes it over, if nothing that is in use would break
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = join(import.meta.dirname, '..'), PKG = join(ROOT, 'packages/gr8r-assets'), RECORD = 'SNAPSHOT.json';
/** What comes from Gr8r Elements, and where it goes. */
const PARTS: [string, string][] = [['packages/core/src', 'core'], ['lib/content/illustrations.ts', 'illustrations/index.ts'], ['public/icon.svg', 'brand/mark.svg'], ['packages/icons/LICENSE.md', 'LICENSE.md'], ['app/globals.css', 'tokens.css']];
/** Files of this package that are written here and not copied. */
const OWN = [RECORD, 'README.md', 'CHANGELOG.md', 'package.json'];
interface Snapshot { version: string; source: { repository: string; commit: string; ref: string }; taken: string; icons: number; styles: string[]; illustrations: number; drawings: string; files: Record<string, string> }
type Core = typeof import('../packages/gr8r-assets/core/index');
type Art = typeof import('../packages/gr8r-assets/illustrations/index');
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex'), walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = (dir: string) => Object.fromEntries(walk(dir).map((f) => [relative(dir, f), sha(readFileSync(f))] as const).filter(([f]) => !OWN.includes(f)).sort(([a], [b]) => (a < b ? -1 : 1)));
/** One fingerprint for each icon. Every icon is drawn in the two basic styles, and the ones that Email Studio shows in all of them. */
const drawn = (c: Core, all: Set<string>) => new Map(c.GLYPHS.map((g) => [g.id, sha((all.has(g.id) ? c.STYLES : (['line', 'duotone'] as const)).map((style) => c.renderIcon(g, { style, uid: 'x' })).join('\n')).slice(0, 16)]));
const total = (m: Map<string, string>) => sha([...m].sort(([a], [b]) => (a < b ? -1 : 1)).map((x) => x.join(':')).join('\n'));
export const record = (): Snapshot => JSON.parse(readFileSync(join(PKG, RECORD), 'utf8'));
/** Names of icons that the code of Email Studio asks for. Icons that people placed in emails are pictures by then and cannot break. */
export function used(core: Core): string[] {
  const names = new Set<string>(), known = new Set(core.GLYPHS.map((g) => g.id)); for (const f of ['app', 'components', 'lib', 'scripts'].flatMap((d) => walk(join(ROOT, d))).filter((x) => /\.tsx?$/.test(x))) { const s = readFileSync(f, 'utf8'); for (const m of s.matchAll(/\b(?:n|icon)=(?:"([a-z0-9-]+)"|\{([^{}]*)\})/g)) { if (m[1]) names.add(m[1]); else for (const q of m[2].matchAll(/'([a-z][a-z0-9-]*)'/g)) if (known.has(q[1])) names.add(q[1]); } for (const m of s.matchAll(/'([a-z][a-z0-9]*(?:-[a-z0-9]+)*)'/g)) if (known.has(m[1])) names.add(m[1]); }
  return [...names].sort();
}
/** Empty when every file is exactly as it was taken over and every icon in use exists. */
export async function check(): Promise<string[]> {
  const r = record(), now = files(PKG), bad: string[] = []; for (const [f, h] of Object.entries(r.files)) if (!now[f]) bad.push(`missing: ${f}`); else if (now[f] !== h) bad.push(`changed: ${f}`); for (const f of Object.keys(now)) if (!r.files[f]) bad.push(`not in the record: ${f}`);
  const core = await import('../packages/gr8r-assets/core/index'), ids = new Set(core.GLYPHS.map((g) => g.id)); if (ids.size !== r.icons) bad.push(`${ids.size} icons, the record says ${r.icons}`); for (const n of used(core)) if (!ids.has(n)) bad.push(`icon in use does not exist: ${n}`); return bad;
}
const tokens = (css: string) => { const i = css.indexOf('@theme {'), j = css.indexOf('\n}\n', i); if (i < 0 || j < 0) throw new Error('No design tokens found in app/globals.css.'); return `/* Design tokens of Gr8r Studio. Colors, type, radii, shadows and easing. */\n${css.slice(i, j + 3)}`; };
/** Builds the package from one commit of Gr8r Elements in an empty folder. Reads the history, never the working folder, and writes nothing there. */
function take(from: string, ref: string) {
  const git = (...a: string[]) => execFileSync('git', ['-C', from, ...a], { maxBuffer: 1 << 29 }), commit = git('rev-parse', `${ref}^{commit}`).toString().trim(), raw = mkdtempSync(join(tmpdir(), 'gr8r-src-')), out = mkdtempSync(join(tmpdir(), 'gr8r-assets-')); execFileSync('tar', ['-x', '-C', raw], { input: git('archive', commit, ...PARTS.map(([p]) => p)) });
  for (const [a, b] of PARTS) { mkdirSync(dirname(join(out, b)), { recursive: true }); if (b === 'tokens.css') writeFileSync(join(out, b), tokens(readFileSync(join(raw, a), 'utf8'))); else cpSync(join(raw, a), join(out, b), { recursive: true }); } const version = JSON.parse(git('show', `${commit}:packages/core/package.json`).toString()).version as string; rmSync(raw, { recursive: true, force: true }); return { out, commit, version };
}
/** The illustrations import the icon package by name, so a copy outside this folder needs that name resolved. */
async function open(dir: string): Promise<{ core: Core; art: Art }> { const f = join(dir, 'illustrations/index.ts'), s = readFileSync(f, 'utf8'), probe = join(dir, 'illustrations/probe.ts'); writeFileSync(probe, s.replace("'@gr8rstudio/core'", "'../core/index'")); try { return { core: await import(pathToFileURL(join(dir, 'core/index.ts')).href), art: await import(pathToFileURL(probe).href) }; } finally { rmSync(probe, { force: true }); } }
export async function update(from: string, ref = 'HEAD', apply = false) {
  const { out, commit, version } = take(from, ref); try {
    const next = await open(out), first = !existsSync(join(PKG, RECORD)), old = first ? null : record(), was = first ? null : await open(PKG), inUse = new Set(used((was ?? next).core)), after = drawn(next.core, inUse), before = was ? drawn(was.core, inUse) : new Map<string, string>();
    const removed = [...before.keys()].filter((i) => !after.has(i)), added = [...after.keys()].filter((i) => !before.has(i)), redrawn = [...after].filter(([i, h]) => before.has(i) && before.get(i) !== h).map(([i]) => i), lost = was ? [...Object.keys(was.core).filter((k) => !(k in next.core)), ...Object.keys(was.art).filter((k) => !(k in next.art)).map((k) => `illustrations: ${k}`), ...was.core.STYLES.filter((s) => !next.core.STYLES.includes(s)).map((s) => `style: ${s}`), ...was.art.ILLUSTRATIONS.filter((x) => !next.art.ILLUSTRATIONS.some((y) => y.id === x.id)).map((x) => `illustration: ${x.id}`)] : [];
    const breaks = [...removed.filter((i) => inUse.has(i)).map((i) => `icon in use: ${i}`), ...lost], report = { from: old?.source.commit.slice(0, 7) ?? null, to: commit.slice(0, 7), version, added, removed, redrawn, redrawnInUse: redrawn.filter((i) => inUse.has(i)), breaks, applied: false };
    if (!apply) return report; if (breaks.length) throw new Error(`Not taken over. This version misses something that Email Studio needs:\n${breaks.join('\n')}`); if (!first && !added.length && !removed.length && !redrawn.length && JSON.stringify(files(out)) === JSON.stringify(old!.files)) return report;
    const list = files(out), snap: Snapshot = { version, source: { repository: 'Gr8r Elements', commit, ref }, taken: new Date().toISOString().slice(0, 10), icons: after.size, styles: [...next.core.STYLES], illustrations: next.art.ILLUSTRATIONS.length, drawings: total(after), files: list };
    for (const f of OWN) if (existsSync(join(PKG, f))) cpSync(join(PKG, f), join(out, f)); writeFileSync(join(out, RECORD), `${JSON.stringify(snap, null, 1)}\n`); const log = join(out, 'CHANGELOG.md'), some = (l: string[]) => `${l.length}${l.length ? ` (${l.slice(0, 12).join(', ')}${l.length > 12 ? ' and more' : ''})` : ''}`; const text = existsSync(log) ? readFileSync(log, 'utf8') : '# Asset package\n';
    writeFileSync(log, text.replace('# Asset package\n', `# Asset package\n\n## ${version}, commit ${commit.slice(0, 7)}, ${snap.taken}\n\n${first ? `First copy: ${after.size} icons in ${snap.styles.length} styles, ${snap.illustrations} illustrations, the logo and the design tokens.` : `Icons added: ${some(added)}. Removed: ${some(removed)}. Redrawn: ${some(redrawn)}.`}\n`));
    const hold = `${PKG}.old`; rmSync(hold, { recursive: true, force: true }); if (existsSync(PKG)) renameSync(PKG, hold); try { cpSync(out, PKG, { recursive: true }); rmSync(hold, { recursive: true, force: true }); } catch (e) { rmSync(PKG, { recursive: true, force: true }); renameSync(hold, PKG); throw e; } return { ...report, applied: true };
  } finally { rmSync(out, { recursive: true, force: true }); }
}
if (process.argv[1] && import.meta.filename === process.argv[1]) {
  const a = process.argv.slice(2), opt = (k: string) => { const i = a.indexOf(k); return i < 0 ? undefined : a[i + 1]; };
  if (a[0] === 'check') { const bad = await check(), r = record(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`Untouched: ${r.icons} icons, ${r.styles.length} styles, ${r.illustrations} illustrations, version ${r.version}, commit ${r.source.commit.slice(0, 7)}.`); }
  else if (a[0] === 'update' && opt('--from')) { try { const r = await update(opt('--from')!, opt('--ref'), a.includes('--apply')); console.log(JSON.stringify({ ...r, added: r.added.length, removed: r.removed.length, redrawn: r.redrawn.length }, null, 1)); if (!r.applied) console.log(a.includes('--apply') ? 'Nothing to take over.' : 'Nothing was changed. Add --apply to take it over.'); } catch (e) { console.error((e as Error).message); process.exit(1); } }
  else { console.error('Usage: npm run assets:check   or   npm run assets:update -- --from <folder of gr8r-elements> [--ref <tag>] [--apply]'); process.exit(1); }
}
