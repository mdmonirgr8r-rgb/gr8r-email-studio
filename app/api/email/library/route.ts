import { body, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { libraryOf } from '@/lib/server/library';
import { libraryPatch } from '@/lib/email/library';
/** Favorites belong to the person, also inside a team. */
const who = async () => { const u = await requireUser(); return u.real ?? u.id; };
export const GET = route(async () => json({ library: await libraryOf(await who()) }));
export const PATCH = route(async (req) => { const id = await who(), p = await body(req, libraryPatch), sent = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)); await q(`insert into email_library (user_id, data) values ($1,$2::jsonb) on conflict (user_id) do update set data = email_library.data || excluded.data, updated_at = now()`, [id, JSON.stringify(sent)]); return json({ library: await libraryOf(id) }); });
