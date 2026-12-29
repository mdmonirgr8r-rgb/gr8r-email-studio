/** Films the editor for the home page: public/site/editor.mp4, the same as .webm, and the first frame. Needs `npm run build` first, and ffmpeg. Usage: npx tsx scripts/build-video.ts [folder for the frames] */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { templateById } from '../lib/email/templates';
import { newUser, playwright, sendable, serve } from '../tests/e2e/helpers';
const root = resolve(import.meta.dirname, '..'), dir = process.argv[2] ?? mkdtempSync(join(tmpdir(), 'film-')), FPS = 20, W = 1440, H = 900; mkdirSync(dir, { recursive: true });
const s = await serve(), b = await playwright().chromium.launch(), u = await newUser(s.base), [name, value] = u.cookie().split('; ').find((c) => c.startsWith('gr8r_email_session'))!.split('=');
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, colorScheme: 'dark' }); await ctx.addCookies([{ name, value, url: s.base }]); await ctx.addInitScript('globalThis.__name = (f) => f; localStorage.setItem("gr8r.theme", JSON.stringify({ theme: "dark" }))');
await ctx.route('https://pictures.brand.com/**', async (r: any) => { const q = await fetch(`${s.base}/email/art/${r.request().url().split('/').pop()}`); await r.fulfill({ contentType: q.headers.get('content-type') ?? '', body: Buffer.from(await q.arrayBuffer()) }); }); // eslint-disable-line @typescript-eslint/no-explicit-any
const p = await ctx.newPage(); let n = 0, x = 350, y = 640;
/** One frame. The hand of the visitor is drawn, because a screenshot has none. */
const shot = async (k = 1) => { const f = await p.screenshot({ type: 'jpeg', quality: 92 }); for (let i = 0; i < k; i++) writeFileSync(join(dir, `${String(n++).padStart(4, '0')}.jpg`), f); };
const rest = async (ms: number) => { for (let i = 0; i < Math.round(ms / 1000 * FPS); i++) await shot(); };
const draw = (d = false) => p.evaluate(([x, y, d]: [number, number, boolean]) => { let h = document.getElementById('film-hand'); if (!h) { h = document.createElement('div'); h.id = 'film-hand'; h.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M5 3l14 8.2-6.2 1.6L9.6 19 5 3z" fill="#17171a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'; h.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;left:0;top:0;transform-origin:6px 4px'; document.body.append(h); } h.style.transform = `translate(${x - 6}px,${y - 4}px) scale(${d ? .86 : 1})`; }, [x, y, d]);
const glide = async (to: { x: number; y: number }, ms = 650) => { const a = x, c = y, k = Math.round(ms / 1000 * FPS); for (let i = 1; i <= k; i++) { const t = i / k, e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; x = a + (to.x - a) * e; y = c + (to.y - c) * e; await p.mouse.move(x, y); await draw(); await shot(); } };
const mid = async (q: any, dx = .5, dy = .5) => { const r = await q.boundingBox(); return { x: r.x + r.width * dx, y: r.y + r.height * dy }; }; // eslint-disable-line @typescript-eslint/no-explicit-any
const press = async (twice = false) => { await draw(true); await shot(2); if (twice) await p.mouse.dblclick(x, y); else await p.mouse.click(x, y); await draw(); await shot(2); };
try {
  const doc = JSON.parse(JSON.stringify(sendable(templateById('product-announcement'))).replaceAll('Road,Harbor Road 4', 'Road, Oslo')), id = (await u.c('email/designs', 'POST', { name: 'Autumn launch', doc })).data.design.id; await p.goto(`${s.base}/editor/${id}`, { waitUntil: 'networkidle' }); await p.getByRole('button', { name: 'Layers', exact: true }).first().click(); await p.waitForTimeout(1200); await p.mouse.move(x, y); await draw(); await rest(700);
  const text = p.locator('#em-page [data-kind="block"]').nth(2); await glide(await mid(text)); await press(true); await rest(300); await p.keyboard.press('Control+a'); await rest(350);
  for (const c of 'One lamp.\nEvery evening.') { if (c === '\n') await p.keyboard.press('Shift+Enter'); else await p.keyboard.type(c); await shot(2); } await rest(700); await p.keyboard.press('Escape'); await rest(500);
  const button = p.locator('#em-page [data-kind="block"]').filter({ hasText: /^Pre-order/ }).first(); await glide(await mid(button, .5, .5), 800); await press(); await rest(700); await p.keyboard.press('Escape'); await rest(250); await p.keyboard.press('ArrowUp'); await rest(1300);
  await glide({ x: 350, y: 640 }, 800); await rest(900);
} finally { await b.close(); await s.stop(); }
/* Two files, because not every browser plays the first kind. */ for (const [end, how] of [['webm', ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38', '-row-mt', '1', '-cpu-used', '3']], ['mp4', ['-c:v', 'libx264', '-preset', 'veryslow', '-crf', '27', '-movflags', '+faststart']]] as const) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.jpg'), '-vf', 'scale=1440:-2:flags=lanczos,format=yuv420p', ...how, '-an', join(root, `public/site/editor.${end}`)]); await sharp(join(dir, '0000.jpg')).resize(1440).webp({ quality: 84 }).toFile(join(root, 'public/site/editor-film.webp')); console.log(n, 'frames', dir);
