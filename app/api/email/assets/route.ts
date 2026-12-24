import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { appUrl, body, HttpError, json, limit, route } from '@/lib/server/http';
import { refuseSample } from '@/lib/server/sample';
import { needPro, requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { usesOf } from '@/lib/server/email';
import { dropFile, putFile, type Stored } from '@/lib/server/files';
import { EMAIL_LIMITS } from '@/lib/plans';
import { sniff } from '@/lib/email/image-size';
const MAX = 3 * 1024 * 1024, COLS = 'id, name, mime, w, h, size, folder, alt, collection, url, created_at as "createdAt"';
const out = (r: Record<string, unknown>) => ({ ...r, src: `/api/email/assets/${r.id}` });
/** `?used=<id>` answers where one image is used. */
export const GET = route(async (req) => { const u = await requireUser(), used = new URL(req.url).searchParams.get('used'); if (used) return json({ uses: await usesOf(u, z.uuid().parse(used)) }); const l = await q(`select ${COLS} from email_assets where user_id = $1 order by created_at desc limit 500`, [u.id]); return json({ assets: l.map(out), used: l.reduce((n, a) => n + Number(a.size), 0), max: EMAIL_LIMITS[u.plan].storage }); });
/** Images in sent email have to stay reachable without signing in, so each one gets a public address that cannot be guessed. */
export const POST = route(async (req) => {
  const u = await requireUser(); await refuseSample(u.id, 'The sample workspace takes no uploads.'); limit(`asset:${u.id}`, 120, 3600e3); if (Number(req.headers.get('content-length') ?? 0) > MAX + 4096) throw new HttpError(413, 'Images can be up to 3 MB.', 'large');
  const b = await req.formData().catch(() => { throw new HttpError(400, 'Send the image as a file.', 'invalid'); }), f = b.get('file'), folder = z.string().trim().max(60).catch('').parse(b.get('folder') ?? ''); if (!(f instanceof File)) throw new HttpError(400, 'Send the image as a file.', 'invalid'); if (f.size > MAX) throw new HttpError(413, 'Images can be up to 3 MB.', 'large');
  const bytes = new Uint8Array(await f.arrayBuffer()), i = sniff(bytes); if (!i || !i.w || !i.h || i.w > 8000 || i.h > 8000) throw new HttpError(415, 'Use a PNG, JPG, GIF or WebP image. SVG does not show in email.', 'invalid');
  const [{ used }] = await q<{ used: string }>('select coalesce(sum(size),0) as used from email_assets where user_id = $1', [u.id]); if (Number(used) + bytes.length > EMAIL_LIMITS[u.plan].storage) throw u.plan === 'free' ? needPro('More than 50 MB of images') : new HttpError(409, 'Your image storage is full. Delete images you no longer use.', 'limit');
  const id = randomUUID(), file = await putFile(`email/${id}.${i.mime.split('/')[1].replace('jpeg', 'jpg')}`, bytes, i.mime);
  try { const [r] = await q(`insert into email_assets (id, user_id, name, mime, w, h, size, bytes, store, key, url, folder) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning ${COLS}`, [id, u.id, f.name.replace(/[^\w. -]/g, '').slice(0, 80) || 'image', i.mime, i.w, i.h, bytes.length, file.store === 'db' ? bytes : null, file.store, file.key, file.url, folder]); return json({ asset: out(r), url: r.url ?? `${appUrl(req)}/api/email/assets/${r.id}` }, { status: 201 }); }
  catch (e) { await dropFile(file).catch(() => { /* an orphan file is harmless */ }); throw e; }
});
export const PATCH = route(async (req) => {
  const u = await requireUser(), b = await body(req, z.object({ id: z.uuid(), name: z.string().trim().min(1, 'Give it a name').max(80).optional(), folder: z.string().trim().max(60).optional(), alt: z.string().trim().max(400).optional(), collection: z.string().trim().max(60).optional() }));
  const [r] = await q(`update email_assets set name = coalesce($3, name), folder = coalesce($4, folder), alt = coalesce($5, alt), collection = coalesce($6, collection) where id = $1 and user_id = $2 returning ${COLS}`, [b.id, u.id, b.name ?? null, b.folder ?? null, b.alt ?? null, b.collection ?? null]); if (!r) throw new HttpError(404, 'That image does not exist.', 'missing'); return json({ asset: out(r) });
});
/** An image that is still used is only deleted when the person says so a second time. */
export const DELETE = route(async (req) => {
  const u = await requireUser(), b = await body(req, z.object({ id: z.uuid(), force: z.boolean().default(false) })); if (!b.force) { const l = await usesOf(u, b.id); if (l.length) throw new HttpError(409, `This image is used in ${l.slice(0, 3).map((x) => `“${x.name}”`).join(', ')}${l.length > 3 ? ` and ${l.length - 3} more` : ''}.`, 'used'); }
  const [r] = await q<Stored>('delete from email_assets where id = $1 and user_id = $2 returning store, key, url', [b.id, u.id]); if (r) await dropFile(r).catch(() => { /* the row is gone, the orphan file is logged */ }); return json({ ok: true });
});
