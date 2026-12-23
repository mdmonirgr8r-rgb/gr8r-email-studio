import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { emailServer } from '@/lib/server/mcp/email';
import { libraryOf } from '@/lib/server/library';
import { mcpUser } from '@/lib/server/oauth';
import { appUrl, json, limit, route } from '@/lib/server/http';
export const maxDuration = 300;
/** Stateless Streamable HTTP endpoint for Email Studio. Accepts an API key or a token from the sign in flow. */
export const POST = route(async (req) => { const origin = appUrl(req), u = await mcpUser(req, origin); limit(`mcp-email:${u.id}`, 120, 60e3); const s = emailServer(u, origin, (await libraryOf(u.id)).toolsOff), t = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true }); await s.connect(t); return t.handleRequest(req); }, { crossOrigin: true });
export const GET = route(async (req) => { await mcpUser(req, appUrl(req)); return json({ jsonrpc: '2.0', error: { code: -32000, message: 'This server is stateless. Use POST.' }, id: null }, { status: 405, headers: { Allow: 'POST' } }); }, { crossOrigin: true }); export const DELETE = GET;
