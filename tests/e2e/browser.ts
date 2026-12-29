import { after, before } from 'node:test';
import { playwright, serve } from './helpers';
/** One server and one browser per test file. Collects every console error so a test can assert there were none. */
export function setup(extra?: () => Promise<Record<string, string>>) {
  const x = { base: '', browser: null as any, errors: [] as string[], page: async (o: object = {}) => {
    const ctx = await x.browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], ...o }); /* Long enough for a machine that runs four files at once. A step that works is done long before. */ ctx.setDefaultTimeout(20_000); ctx.setDefaultNavigationTimeout(45_000); /* Where sendable() says that the pictures are. */ await ctx.route('https://pictures.brand.com/**', (r: any) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="6"/>' }));
    await ctx.addInitScript(() => { const w = window as any; w.__ctx = 0; w.__plays = 0; const A = window.AudioContext; window.AudioContext = class extends A { constructor(o?: AudioContextOptions) { super(o); w.__ctx++; } }; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a: any) { w.__plays++; return s.apply(this, a); }; });
    await ctx.addInitScript('globalThis.__name = (f) => f'); const p = await ctx.newPage(); p.on('pageerror', (e: Error) => x.errors.push(`${p.url()} ${e.message}`)); p.on('console', (m: any) => { if (m.type() === 'error' && !/status of (4|503)/.test(m.text())) x.errors.push(`${p.url()} ${m.text()}`); });
    const go = p.goto.bind(p); p.goto = (u: string, q?: object) => go(x.base + u, { waitUntil: 'networkidle', ...q }); return p;
  } };
  let s: Awaited<ReturnType<typeof serve>>;
  before(async () => { s = await serve(await extra?.()); x.base = s.base; x.browser = await playwright().chromium.launch(); }); after(async () => { await x.browser?.close(); await s?.stop(); });
  return x;
}
export const clip = (p: any): Promise<string> => p.evaluate(() => navigator.clipboard.readText());
export const file = async (p: any, act: () => Promise<unknown>) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), act()]), { readFileSync } = await import('node:fs'); return { name: d.suggestedFilename() as string, data: new Uint8Array(readFileSync(await d.path())) }; };
export const text = (u: Uint8Array) => new TextDecoder().decode(u);
/** Width and height from a PNG header. */
export const png = (u: Uint8Array) => { const v = new DataView(u.buffer, u.byteOffset); return u[1] === 80 && u[2] === 78 ? [v.getUint32(16), v.getUint32(20)] : null; };
/** Asks again until it is true. A busy machine may take longer than any fixed number of milliseconds, and the last answer is the one that counts. */
export async function soon(check: () => Promise<void>, ms = 10000) { for (const end = Date.now() + ms; ;) try { return await check(); } catch (e) { if (Date.now() > end) throw e; await new Promise((k) => setTimeout(k, 100)); } }
