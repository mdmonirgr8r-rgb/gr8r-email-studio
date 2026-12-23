import { randomBytes } from 'node:crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { auth, UnauthorizedError, type OAuthClientProvider } from '@modelcontextprotocol/sdk/client/auth.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { McpTool } from '@/lib/email/connect';
import { HttpError } from './http';
import { safeFetch } from './net';
import { secretOf, setSecret, type Conn } from './connections';
interface Secret { key?: string; header?: string; client?: never; tokens?: never; verifier?: string; state?: string; discovery?: never }
/** OAuth state lives sealed in the connection row, so the sign in can finish on any server instance. */
class Store implements OAuthClientProvider {
  to: URL | null = null; private s: Secret; constructor(private c: Conn, private origin: string, private interactive: boolean) { this.s = secretOf<Secret>(c); }
  private put(p: Partial<Secret>) { this.s = { ...this.s, ...p }; return setSecret(this.c, this.s).then(() => {}); }
  get redirectUrl() { return `${this.origin}/api/email/connections/callback`; } get clientMetadata() { return { client_name: 'Gr8r Email Studio', redirect_uris: [this.redirectUrl], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' }; }
  async state() { const state = `${this.c.id}.${randomBytes(24).toString('base64url')}`; await this.put({ state }); return state; }
  clientInformation() { return this.s.client; } saveClientInformation(client: never) { return this.put({ client }); } tokens() { return this.s.tokens; } saveTokens(tokens: never) { return this.put({ tokens }); }
  redirectToAuthorization(u: URL) { if (!this.interactive) throw new HttpError(409, `${this.c.name} needs you to sign in again. Open Integrations and choose Sign in.`, 'reconnect'); if (u.protocol !== 'https:' && process.env.ALLOW_PRIVATE_HOSTS !== '1') throw new HttpError(400, 'The sign in page of that server is not on https.', 'invalid'); this.to = u; }
  saveCodeVerifier(verifier: string) { return this.put({ verifier }); } codeVerifier() { return this.s.verifier ?? ''; }
}
const url = (c: Conn) => String(c.config.url);
function options(c: Conn, origin: string) { const s = secretOf<Secret>(c), a = c.config.auth, headers: Record<string, string> = a === 'bearer' ? { Authorization: `Bearer ${s.key}` } : a === 'header' ? { [String(c.config.header)]: s.key ?? '' } : {}; return { requestInit: { headers }, fetch: safeFetch, ...(a === 'oauth' ? { authProvider: new Store(c, origin, false) } : {}) }; }
export async function withClient<T>(c: Conn, origin: string, f: (k: Client) => Promise<T>): Promise<T> {
  const make = () => new Client({ name: 'gr8r-email-studio', version: '1.0.0' }); let k = make();
  try { try { await k.connect(new StreamableHTTPClientTransport(new URL(url(c)), options(c, origin)), { timeout: 20e3 }); } catch (e) { const code = (e as { code?: number }).code; if (e instanceof HttpError || e instanceof UnauthorizedError || code === 401 || code === 403 || !(code === 404 || code === 405 || code === 400)) throw e; k = make(); await k.connect(new SSEClientTransport(new URL(url(c)), options(c, origin)), { timeout: 20e3 }); } return await f(k); }
  catch (e) { if (e instanceof HttpError) throw e; const x = e as Error & { code?: number; cause?: { message?: string } }; if (e instanceof UnauthorizedError || x.code === 401 || /401|unauthorized/i.test(x.message)) throw new HttpError(409, c.config.auth === 'none' ? 'The server asks for a sign in. Choose another way to authenticate.' : c.config.auth === 'oauth' ? 'The server needs you to sign in.' : 'The server refused the key.', 'provider_auth'); throw new HttpError(502, `The MCP server could not be used. ${x.cause?.message ?? x.message}`.slice(0, 300), 'provider'); }
  finally { await k.close().catch(() => { /* already closed */ }); }
}
/** Reads the tools the server offers. New ones start switched on only when the server marks them as read only. */
export async function discover(c: Conn, origin: string): Promise<{ server: string; tools: McpTool[] }> { return withClient(c, origin, async (k) => { const old = new Map(((c.config.tools as McpTool[]) ?? []).map((t) => [t.name, t])), tools: McpTool[] = []; let cursor: string | undefined; do { const r = await k.listTools({ cursor }, { timeout: 20e3 }); for (const t of r.tools) { const readOnly = t.annotations?.readOnlyHint === true; tools.push({ name: t.name, title: t.title ?? t.annotations?.title, description: t.description?.slice(0, 1000), readOnly, destructive: !readOnly && t.annotations?.destructiveHint !== false, on: old.get(t.name)?.on ?? readOnly, schema: t.inputSchema as Record<string, unknown> }); } cursor = r.nextCursor; } while (cursor && tools.length < 200); return { server: k.getServerVersion()?.name ?? '', tools }; }); }
export async function call(c: Conn, origin: string, name: string, args: Record<string, unknown>): Promise<{ text: string; error: boolean }> { return withClient(c, origin, async (k) => { const r = await k.callTool({ name, arguments: args }, undefined, { timeout: 90e3 }), text = ((r.content ?? []) as { type: string; text?: string; resource?: { text?: string } }[]).map((x) => (x.type === 'text' ? x.text : x.type === 'resource' ? x.resource?.text ?? '' : `[${x.type}]`)).join('\n'); return { text: (text || JSON.stringify(r.structuredContent ?? {})).slice(0, 40_000), error: !!r.isError }; }); }
/** Starts the sign in. Returns the page to open, or null when the saved tokens still work. */
export async function signIn(c: Conn, origin: string): Promise<string | null> { const s = new Store(c, origin, true); try { const r = await auth(s, { serverUrl: url(c), fetchFn: safeFetch }); return r === 'REDIRECT' ? s.to?.toString() ?? null : null; } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(502, `Sign in could not start. ${(e as Error).message}`.slice(0, 300), 'provider'); } }
export async function finish(c: Conn, origin: string, code: string, state: string) { const s = secretOf<Secret>(c); if (!s.state || s.state !== state) throw new HttpError(400, 'This sign in has expired. Start it again.', 'invalid'); const p = new Store(c, origin, true); await auth(p, { serverUrl: url(c), authorizationCode: code, fetchFn: safeFetch }); const now = secretOf<Secret>(c); await setSecret(c, { ...now, state: undefined, verifier: undefined }); }
