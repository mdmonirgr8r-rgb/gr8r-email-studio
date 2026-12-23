import { appUrl, route } from '@/lib/server/http';
import { currentUser } from '@/lib/server/auth';
import { own, setConfig, using } from '@/lib/server/connections';
import { check } from '@/lib/server/connect-check';
import { finish } from '@/lib/server/mcp-client';
/** Where an MCP server sends the person back. The connection has to belong to whoever is signed in here. */
export const GET = route(async (req) => {
  const p = new URL(req.url).searchParams, home = (m: string, ok = false) => Response.redirect(`${appUrl(req)}/connections?${ok ? 'connected' : 'problem'}=${encodeURIComponent(m)}`, 303), u = await currentUser(); if (!u) return home('Sign in to Gr8r Email Studio first, then try again.'); const state = p.get('state') ?? '', code = p.get('code'); if (!code) return home(p.get('error_description')?.slice(0, 200) ?? 'The sign in was cancelled.');
  try { const c = await own(u, state.split('.')[0], 'mcp'); await finish(c, appUrl(req), code, state); await using(c, 'Sign in', () => check(c, appUrl(req))); await setConfig(c, c.config); return home(c.name, true); } catch (e) { return home((e as Error).message.slice(0, 200)); }
});
