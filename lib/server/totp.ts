import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
/** Six digit codes from an authenticator app, by the open standard RFC 6238. No other service takes part. */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(b: Uint8Array) { let bits = '', out = ''; for (const x of b) bits += x.toString(2).padStart(8, '0'); for (let i = 0; i < bits.length; i += 5) out += ABC[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]; return out; }
export function unbase32(s: string) { let bits = ''; for (const c of s.toUpperCase().replace(/[^A-Z2-7]/g, '')) bits += ABC.indexOf(c).toString(2).padStart(5, '0'); return Buffer.from((bits.match(/.{8}/g) ?? []).map((x) => parseInt(x, 2))); }
export const newSecret = () => base32(randomBytes(20));
export function codeAt(secret: string, step: number) { const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(step)); const h = createHmac('sha1', unbase32(secret)).update(m).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); }
export const stepOf = (ms: number) => Math.floor(ms / 30e3);
/** The step a code belongs to, or 0. One step before and after count, for clocks that are a little off. A step that was used, or an older one, never works again. */
export function check(secret: string, code: string, last: number, now = Date.now()): number { if (!/^\d{6}$/.test(code)) return 0; const at = stepOf(now); let hit = 0; for (const s of [at - 1, at, at + 1]) if (timingSafeEqual(Buffer.from(codeAt(secret, s)), Buffer.from(code)) && s > last) hit = hit || s; return hit; }
export const otpauth = (secret: string, account: string) => `otpauth://totp/${encodeURIComponent(`Gr8r Email Studio:${account}`)}?secret=${secret}&issuer=${encodeURIComponent('Gr8r Email Studio')}`;
