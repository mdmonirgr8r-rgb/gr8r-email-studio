import { createHash, createHmac } from 'node:crypto';
import { q } from './db';
import { HttpError } from './http';
/**
 * Where uploaded images are kept. S3 or anything that speaks its language (R2, Spaces, MinIO), Vercel Blob, or the database.
 * All three outlive a server instance. The disk of the server is never used.
 */
export type Store = 'db' | 's3' | 'blob';
const e = process.env;
/** A store connected in Vercel sets BLOB_STORE_ID, and the deployment signs in by itself. An older connection sets a token. */
export const fileStore = (): Store => (e.S3_BUCKET && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY ? 's3' : e.BLOB_READ_WRITE_TOKEN || e.BLOB_STORE_ID ? 'blob' : 'db');
const hex = (v: string | Uint8Array) => createHash('sha256').update(v).digest('hex'), mac = (k: Buffer | string, v: string) => createHmac('sha256', k).update(v).digest(), enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
/** AWS Signature Version 4 for one request. */
export function sign(o: { method: string; url: URL; headers: Record<string, string>; body: Uint8Array | string; region: string; key: string; secret: string; at?: Date; service?: string }): Record<string, string> {
  const t = (o.at ?? new Date()).toISOString().replace(/[-:]|\.\d{3}/g, ''), day = t.slice(0, 8), hash = hex(o.body), h: Record<string, string> = { ...Object.fromEntries(Object.entries(o.headers).map(([k, v]) => [k.toLowerCase(), v.trim()])), host: o.url.host, 'x-amz-date': t, ...(o.service === undefined || o.service === 's3' ? { 'x-amz-content-sha256': hash } : {}) };
  const names = Object.keys(h).sort(), signed = names.join(';'), query = [...o.url.searchParams].map(([k, v]) => [enc(k), enc(v)]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1)).map((p) => p.join('=')).join('&'), service = o.service ?? 's3', scope = `${day}/${o.region}/${service}/aws4_request`;
  const canon = [o.method, o.url.pathname, query, ...names.map((n) => `${n}:${h[n]}`), '', signed, hash].join('\n'), text = ['AWS4-HMAC-SHA256', t, scope, hex(canon)].join('\n'), key = [o.region, service, 'aws4_request'].reduce<Buffer>((k, v) => mac(k, v), mac(`AWS4${o.secret}`, day)), { host: _, ...rest } = h;
  return { ...rest, Authorization: `AWS4-HMAC-SHA256 Credential=${o.key}/${scope}, SignedHeaders=${signed}, Signature=${mac(key, text).toString('hex')}` };
}
const s3Url = (key: string) => { const region = e.S3_REGION || 'us-east-1', path = key.split('/').map(enc).join('/'); return new URL(e.S3_ENDPOINT ? `${e.S3_ENDPOINT.replace(/\/$/, '')}/${e.S3_BUCKET}/${path}` : `https://${e.S3_BUCKET}.s3.${region}.amazonaws.com/${path}`); };
async function s3(method: 'PUT' | 'GET' | 'DELETE', key: string, body: Uint8Array | string = '', headers: Record<string, string> = {}) { const url = s3Url(key); return fetch(url, { method, headers: sign({ method, url, headers, body, region: e.S3_REGION || 'us-east-1', key: e.S3_ACCESS_KEY_ID!, secret: e.S3_SECRET_ACCESS_KEY! }), body: method === 'PUT' ? (body as BodyInit) : undefined, signal: AbortSignal.timeout(30e3) }); }
const broke = (what: string, why: unknown) => { console.error('[gr8r-files]', what, why instanceof Error ? why.message : why); return new HttpError(502, 'The file storage did not take the image. Nothing was saved. Try again in a moment.', 'storage'); };
const CACHE = 'public, max-age=31536000, immutable';
/** Stores a file and reads the answer of the storage before it says so. `url` is a public address that does not depend on this site. */
export async function putFile(key: string, bytes: Uint8Array, mime: string): Promise<{ store: Store; key: string | null; url: string | null }> {
  const store = fileStore(); if (store === 'db') return { store, key: null, url: null };
  if (store === 's3') { const r = await s3('PUT', key, bytes, { 'Content-Type': mime, 'Cache-Control': CACHE }).catch((x) => { throw broke('put', x); }); if (!r.ok) throw broke('put', `${r.status} ${(await r.text().catch(() => '')).slice(0, 200)}`); return { store, key, url: e.S3_PUBLIC_URL ? `${e.S3_PUBLIC_URL.replace(/\/$/, '')}/${key.split('/').map(enc).join('/')}` : null }; }
  const { put } = await import('@vercel/blob'); const b = await put(key, Buffer.from(bytes), { access: 'public', contentType: mime, addRandomSuffix: false, cacheControlMaxAge: 31536000 }).catch((x) => { throw broke('put', x); }); return { store, key, url: b.url };
}
export interface Stored { store: Store; key: string | null; url: string | null; bytes: Uint8Array | null }
/** The bytes of a stored file, wherever it was put. Null means the storage says it is gone. */
export async function getFile(f: Stored): Promise<Uint8Array | null> {
  if (f.store === 'db') return f.bytes ? new Uint8Array(f.bytes) : null; const r = await (f.store === 's3' ? s3('GET', f.key!) : fetch(f.url!, { signal: AbortSignal.timeout(30e3) })).catch((x) => { throw broke('get', x); });
  if (r.status === 404) return null; if (!r.ok) throw broke('get', r.status); return new Uint8Array(await r.arrayBuffer());
}
export async function dropFile(f: Pick<Stored, 'store' | 'key' | 'url'>) { if (f.store === 's3') { const r = await s3('DELETE', f.key!).catch((x) => { throw broke('delete', x); }); if (!r.ok && r.status !== 404) throw broke('delete', r.status); } if (f.store === 'blob') { const { del } = await import('@vercel/blob'); await del(f.url!).catch((x) => { throw broke('delete', x); }); } }
/** Deletes accounts and the files of their pictures. The rows go with the account by themselves, but a file in S3 or Blob would stay behind. A store that fails does not bring the account back: the name of the file is logged. */
export async function withFiles(user: string, gone: () => Promise<unknown>) {
  const l = await q<Stored>(`select a.store, a.key, a.url from email_assets a join users u on u.id = a.user_id where (u.id = $1 or u.sample_of = $1) and a.store <> 'db'`, [user]); await gone();
  await Promise.all(l.map((f) => dropFile(f).catch(() => console.error('[gr8r-files]', 'left behind', f.key ?? f.url))));
}
