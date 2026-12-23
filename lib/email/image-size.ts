/** Reads the type and size from the file itself. The name and the declared type are not trusted. */
export function sniff(b: Uint8Array): { mime: string; w: number; h: number } | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), s = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n)); if (b.length < 30) return null;
  if (v.getUint32(0) === 0x89504e47 && s(12, 4) === 'IHDR') return { mime: 'image/png', w: v.getUint32(16), h: v.getUint32(20) }; if (/^GIF8[79]a/.test(s(0, 6))) return { mime: 'image/gif', w: v.getUint16(6, true), h: v.getUint16(8, true) };
  if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') { const k = s(12, 4), u24 = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16); if (k === 'VP8X') return { mime: 'image/webp', w: u24(24) + 1, h: u24(27) + 1 }; if (k === 'VP8 ') return { mime: 'image/webp', w: v.getUint16(26, true) & 0x3fff, h: v.getUint16(28, true) & 0x3fff }; if (k === 'VP8L') { const n = v.getUint32(21, true); return { mime: 'image/webp', w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; } }
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { mime: 'image/jpeg', w: v.getUint16(i + 7), h: v.getUint16(i + 5) }; if (m === 0xff) { i++; continue; } i += 2 + v.getUint16(i + 2); }
  return null;
}
