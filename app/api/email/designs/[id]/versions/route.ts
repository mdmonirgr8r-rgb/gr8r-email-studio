import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { ownDesign, parse, saveDesign } from '@/lib/server/email';
export const GET = route(async (req, c) => {
  const u = await requireUser(), d = await ownDesign(u, (await c.params).id), one = new URL(req.url).searchParams.get('v');
  if (one) { const [v] = await q('select id, label, doc, created_at as "createdAt" from email_versions where id = $1 and design_id = $2', [z.uuid().parse(one), d.id]); if (!v) throw new HttpError(404, 'That version is gone.', 'missing'); return json({ version: v }); }
  return json({ versions: await q(`select id, label, created_at as "createdAt", doc->>'subject' as subject, jsonb_array_length(doc->'sections') as sections from email_versions where design_id = $1 order by created_at desc`, [d.id]) });
});
/** Restoring keeps the current state as a version first, so nothing is lost either way. */
export const POST = route(async (req, c) => {
  const u = await requireUser(), d = await ownDesign(u, (await c.params).id), b = await body(req, z.object({ restore: z.uuid() })); const [v] = await q<{ doc: unknown }>('select doc from email_versions where id = $1 and design_id = $2', [b.restore, d.id]); if (!v) throw new HttpError(404, 'That version is gone.', 'missing');
  const doc = parse(v.doc); await q('insert into email_versions (design_id, label, doc) values ($1,$2,$3::jsonb)', [d.id, 'Before restoring', JSON.stringify(d.doc)]); const s = await saveDesign(u, d.id, { doc }); return json({ design: { ...d, ...s, doc } });
});
