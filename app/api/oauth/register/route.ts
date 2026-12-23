import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { body, ip, json, limit, route } from '@/lib/server/http';
import { q } from '@/lib/server/db';
import { goodRedirect } from '@/lib/server/oauth';
const cors = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
/** Dynamic client registration. It gives no access by itself: a person still has to sign in and agree. */
export const POST = route(async (req) => { limit(`oauth-reg:${ip(req)}`, 20, 3600e3); const b = await body(req, z.object({ client_name: z.string().trim().max(80).default('An app'), redirect_uris: z.array(z.string().max(500).refine(goodRedirect, 'Not an allowed redirect address')).min(1).max(10) })), id = randomUUID(), name = b.client_name.replace(/[^\p{L}\p{N} ._()-]/gu, '').trim() || 'An app'; await q('insert into oauth_clients (id, name, redirect_uris) values ($1,$2,$3)', [id, name, b.redirect_uris]); return json({ client_id: id, client_id_issued_at: Math.floor(Date.now() / 1000), client_name: name, redirect_uris: b.redirect_uris, token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] }, { status: 201, headers: cors }); }, { crossOrigin: true });
export const OPTIONS = () => new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type' } });
