import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HttpError } from './http';
/** Credentials are sealed with AES-256-GCM. The owner's id is bound in, so a row copied to another account cannot be opened. */
let cached: Buffer | null = null;
function key(): Buffer {
  if (cached) return cached; const env = process.env.CREDENTIALS_KEY;
  if (env) { const k = Buffer.from(env, 'base64'); if (k.length !== 32) throw new HttpError(503, 'CREDENTIALS_KEY must be 32 bytes in base64. Create one with: openssl rand -base64 32', 'setup'); return (cached = k); }
  if (process.env.DATABASE_URL || process.env.VERCEL) throw new HttpError(503, 'Connections are off until the site owner sets CREDENTIALS_KEY. Nothing was saved.', 'setup');
  const dir = process.env.GR8R_DATA ?? join(process.cwd(), '.data'), f = join(dir, 'credentials.key'); if (existsSync(f)) return (cached = Buffer.from(readFileSync(f, 'utf8'), 'base64'));
  mkdirSync(dir, { recursive: true }); const k = randomBytes(32); writeFileSync(f, k.toString('base64'), { mode: 0o600 }); return (cached = k);
}
/** False on a hosted server that has no encryption key yet. */
export const canSeal = () => { try { key(); return true; } catch { return false; } };
export function seal(data: unknown, owner: string): string { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv); c.setAAD(Buffer.from(owner)); const b = Buffer.concat([c.update(JSON.stringify(data), 'utf8'), c.final()]); return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), b.toString('base64url')].join('.'); }
export function open<T = Record<string, string>>(sealed: string | null, owner: string): T { if (!sealed) return {} as T; const [, iv, tag, b] = sealed.split('.').map((x) => Buffer.from(x, 'base64url')); try { const d = createDecipheriv('aes-256-gcm', key(), iv); d.setAAD(Buffer.from(owner)); d.setAuthTag(tag); return JSON.parse(Buffer.concat([d.update(b), d.final()]).toString('utf8')); } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(409, 'The saved key cannot be read any more. Enter it again.', 'reconnect'); } }
/** Keys can turn up in error messages from other services, so every message is scrubbed before it is stored or shown. */
export const scrub = (m: string, secrets: Record<string, unknown>) => Object.values(secrets).reduce<string>((s, v) => (typeof v === 'string' && v.length > 5 ? s.split(v).join('[hidden]') : s), m).replace(/(sk-|pk_|re_|SG\.|xkeysib-|Bearer )[\w.-]{8,}/g, '$1[hidden]').replace(/AIza[\w-]{10,}/g, '[hidden]').slice(0, 500);
