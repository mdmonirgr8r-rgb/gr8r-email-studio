/**
 * Renders the still lifes of the templates and puts them into public/email/art.
 * Usage: npx tsx scripts/build-scenes.ts [samples] [names]
 * 160 samples for each pixel is clean. One picture takes one to six minutes on a computer without a graphics card.
 */
import { mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { ART } from '../lib/email/art';
import { playwright } from '../tests/e2e/helpers';
import { HEAD, TAIL } from './art/engine';
import { SCENES } from './art/scenes';
const root = resolve(import.meta.dirname, '..'), dst = join(root, 'public/email/art'), out = join(root, 'node_modules/.cache/scenes'), [spp = '160', ...only] = process.argv.slice(2), n = Number(spp), k = 1, chromium = playwright().chromium; mkdirSync(out, { recursive: true });
/** Email pictures stay under 180 KB, so a phone gets them at once. */
async function place(id: string) { const a = ART.find((x) => x.id === id); if (!a) return; const f = join(dst, `${id}.jpg`); for (let quality = 84; quality > 40; quality -= 6) { await sharp(join(out, `${id}.png`)).resize(a.w, a.h, { fit: 'fill', kernel: 'lanczos3' }).jpeg({ quality, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(f); if (statSync(f).size < 180_000) break; } }
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, [w0, h0, code]] of Object.entries(SCENES)) { if (only.length && !only.includes(name)) continue; const w = Math.round(w0 * k), h = Math.round(h0 * k), t = Date.now(), p = await b.newPage(); await p.goto('about:blank'); await p.evaluate('globalThis.__name = (f) => f');
  const data = await p.evaluate(async ({ src, w, h, n }: { src: string; w: number; h: number; n: number }) => { const T = 160, c = document.createElement('canvas'); c.width = T; c.height = T; const g = c.getContext('webgl2', { preserveDrawingBuffer: true })!, sh = (type: number, s: string) => { const x = g.createShader(type)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x) ?? 'shader'); return x; }, pr = g.createProgram()!;
    g.attachShader(pr, sh(g.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }')); g.attachShader(pr, sh(g.FRAGMENT_SHADER, src)); g.linkProgram(pr); g.useProgram(pr); const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(pr, 'a'), 2, g.FLOAT, false, 0, 0); g.uniform2f(g.getUniformLocation(pr, 'R'), w, h); const us = g.getUniformLocation(pr, 'SEED'), uo = g.getUniformLocation(pr, 'OFF'), acc = new Float32Array(w * h * 3), px = new Uint8Array(T * T * 4), lin = new Float32Array(256).map((_, i) => Math.pow(i / 255, 2.2) * 4);
    for (let s = 0; s < n; s++) { g.uniform1f(us, s + 1); for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) { g.uniform2f(uo, x, y); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, T, T, g.RGBA, g.UNSIGNED_BYTE, px); for (let j = 0; j < T && y + j < h; j++) for (let i = 0; i < T && x + i < w; i++) { const q = (j * T + i) * 4, o = ((h - 1 - y - j) * w + x + i) * 3; acc[o] += lin[px[q]]; acc[o + 1] += lin[px[q + 1]]; acc[o + 2] += lin[px[q + 2]]; } } }
    const tone = (v: number) => { v /= n; const x = v < .7 ? v : .7 + .3 * (1 - Math.exp(-(v - .7) / .3)); return Math.round(255 * Math.pow(Math.min(1, x), 1 / 2.2)); }, o = new Uint8Array(w * h * 3); for (let i = 0; i < o.length; i++) o[i] = tone(acc[i]); let s2 = ''; for (let i = 0; i < o.length; i += 8190) s2 += btoa(String.fromCharCode(...o.subarray(i, i + 8190))); return s2; }, { src: HEAD + code + TAIL, w, h, n }).catch((e: Error) => { console.log(name, 'FAILED', e.message.slice(0, 600)); return null; });
  await p.close(); if (!data) continue; const raw = Buffer.concat(data.match(/.{1,10920}/g)!.map((x: string) => Buffer.from(x, 'base64'))); await sharp(raw, { raw: { width: w, height: h, channels: 3 } }).median(n < 60 ? 3 : 1).png().toFile(`${out}/${name}.png`); console.log(name, w, h, Math.round((Date.now() - t) / 100) / 10, 's'); await place(name); }
await b.close();
