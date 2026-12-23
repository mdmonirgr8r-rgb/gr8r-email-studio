'use client';
import { fail, toast } from './app';
export async function svgToBlob(svg: string, w: number, h: number, type: 'image/png' | 'image/webp', background?: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.width = w; img.height = h; img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; if (background) { x.fillStyle = background; x.fillRect(0, 0, w, h); } x.drawImage(img, 0, 0, w, h);
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, type, 0.95)); if (!b || b.type !== type) throw new Error(`This browser cannot encode ${type.split('/')[1].toUpperCase()}.`); return b;
  } finally { URL.revokeObjectURL(url); }
}
export async function writeClipboard(text: string, svg = false) {
  try {
    if (svg && typeof ClipboardItem !== 'undefined' && ClipboardItem.supports?.('image/svg+xml')) { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'image/svg+xml': new Blob([text], { type: 'image/svg+xml' }) })]); return; }
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove();
    if (!ok) throw new Error('The browser blocked clipboard access. Use Download instead.');
  }
}
export async function copyText(text: string, label = 'Copied') { try { await writeClipboard(text, /^\s*<svg/.test(text)); toast(label); return true; } catch (e) { fail(e); return false; } }
export function save(data: Blob | string, name: string, type = 'text/plain') { const a = document.createElement('a'), url = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); }
