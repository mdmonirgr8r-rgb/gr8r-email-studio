import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { limits, needPro, requireUser, sha } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
export const GET = route(async () => { const u = await requireUser(); return json({ keys: await q('select id,name,prefix,created_at as "createdAt",last_used_at as "lastUsedAt" from api_keys where user_id=$1 order by created_at desc', [u.id]) }); });
export const POST = route(async (req) => {
  const u = await requireUser(); if (!limits(u).api) throw needPro('API and MCP access');
  const b = await body(req, z.object({ name: z.string().trim().min(1, 'Name the key').max(60) }));
  if ((await q('select 1 from api_keys where user_id=$1', [u.id])).length >= 10) throw new HttpError(409, 'You already have 10 keys. Delete one first.', 'limit');
  const key = `lum_${randomBytes(24).toString('base64url')}`;
  const [k] = await q('insert into api_keys (user_id,name,prefix,hash) values ($1,$2,$3,$4) returning id,name,prefix,created_at as "createdAt"', [u.id, b.name, key.slice(0, 9), sha(key)]);
  return json({ key, record: k }, { status: 201 });
});
export const DELETE = route(async (req) => { const u = await requireUser(), b = await body(req, z.object({ id: z.uuid() })); await q('delete from api_keys where id=$1 and user_id=$2', [b.id, u.id]); return json({ ok: true }); });
