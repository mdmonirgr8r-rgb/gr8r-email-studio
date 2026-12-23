import { route } from '@/lib/server/http';
import { sha } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
export const POST = route(async (req) => { const f = new URLSearchParams(await req.text()); await q('delete from oauth_tokens where token_hash = $1', [sha(f.get('token') ?? '')]); return new Response(null, { status: 200, headers: { 'Access-Control-Allow-Origin': '*' } }); }, { crossOrigin: true });
