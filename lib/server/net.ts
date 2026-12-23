import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { Agent, fetch as raw, type RequestInit as UInit } from 'undici';
import { HttpError } from './http';
/** Requests to addresses that people type in: MCP servers and custom AI endpoints. They may only reach the public internet. */
const bad = new BlockList();
for (const [n, p] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) bad.addSubnet(n, p);
for (const [n, p] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96]] as const) bad.addSubnet(n, p, 'ipv6');
const isPrivate = (a: string) => { const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(a); if (m) return bad.check(m[1]); return isIP(a) === 6 ? bad.check(a, 'ipv6') : bad.check(a); };
/** For local development and tests only. Never set this on a public server. */
const openNet = () => process.env.ALLOW_PRIVATE_HOSTS === '1' && !process.env.VERCEL;
export async function publicUrl(v: string): Promise<URL> {
  let u: URL; try { u = new URL(v); } catch { throw new HttpError(400, 'That is not a web address.', 'invalid'); }
  if (u.username || u.password) throw new HttpError(400, 'Leave the user name and password out of the address.', 'invalid'); if (openNet()) return u;
  if (u.protocol !== 'https:') throw new HttpError(400, 'The address has to start with https.', 'invalid');
  const host = u.hostname.replace(/^\[|\]$/g, ''); let list: { address: string }[]; try { list = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }); } catch { throw new HttpError(400, `${host} could not be found.`, 'invalid'); }
  if (!list.length || list.some((a) => isPrivate(a.address))) throw new HttpError(400, 'That address points to a private network, so it is not allowed.', 'invalid'); return u;
}
/** The address is checked again at the moment of connecting, which closes the gap between checking a name and using it. */
const guard = new Agent({ connect: { lookup: (host, o, cb) => { lookup(host, { all: true }).then((l) => { if (!openNet() && l.some((a) => isPrivate(a.address))) cb(new Error('blocked address'), '', 0); else if ((o as { all?: boolean }).all) (cb as unknown as (e: null, a: typeof l) => void)(null, l); else cb(null, l[0].address, l[0].family); }, (e) => cb(e, '', 0)); } }, headersTimeout: 60e3, bodyTimeout: 300e3 });
export const safeFetch = (async (input: string | URL | Request, init?: RequestInit) => { const u = await publicUrl(String(input instanceof Request ? input.url : input)); const r = await raw(u, { ...(init as UInit), redirect: 'manual', dispatcher: guard }); if (r.status >= 300 && r.status < 400 && r.status !== 304) throw new HttpError(400, 'The server answered with a redirect. Use its final address.', 'invalid'); return r as unknown as Response; }) as typeof fetch;
/** Reads a public page and follows a few redirects. Every step is checked like the first one. */
export async function safeGet(input: string, headers: Record<string, string>, signal: AbortSignal): Promise<{ res: Response; url: string }> {
  let at = input; for (let i = 0; i < 5; i++) { const u = await publicUrl(at), r = await raw(u, { headers, signal, redirect: 'manual', dispatcher: guard }), to = r.headers.get('location'); if (r.status >= 300 && r.status < 400 && to) { await r.body?.cancel(); at = new URL(to, u).href; continue; } return { res: r as unknown as Response, url: u.href }; } throw new HttpError(422, 'That site redirects too many times.', 'unreadable');
}
