import { z } from 'zod';
import { blankDoc, emailDoc, type EmailDoc, type Section } from '@/lib/email/schema';
import { cleanDoc, freshDoc, OpError, parseDoc, relink } from '@/lib/email/ops';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
import { EMAIL_LIMITS } from '@/lib/plans';
import { needPro, type User } from './auth';
import { q, tx, type Db } from './db';
import { HttpError } from './http';
import { site } from './site';
import { refuseHeld } from './teams';
export const COLS = `id, name, kind, collection, template_id as "templateId", share_token as "shareToken", archived_at as "archivedAt", rev, created_at as "createdAt", updated_at as "updatedAt", doc->>'subject' as subject`;
export interface DesignRow { id: string; name: string; kind: string; collection: string; templateId: string | null; shareToken: string | null; archivedAt: string | null; rev: number; doc: EmailDoc; createdAt: string; updatedAt: string; subject: string }
export const nameSchema = z.string().trim().min(1, 'Give it a name').max(120);
/** Documents are validated on the way in, and size is capped so one design cannot fill the database. */
export const docSchema = z.unknown().transform((v, c) => { if (JSON.stringify(v)?.length > 900_000) { c.addIssue({ code: 'custom', message: 'The email is too large to save' }); return z.NEVER; } const r = emailDoc.safeParse(v); if (!r.success) { r.error.issues.slice(0, 3).forEach((i) => c.addIssue({ code: 'custom', message: `${i.path.join('.')}: ${i.message}` })); return z.NEVER; } return cleanDoc(r.data); });
export async function ownDesign(u: { id: string }, id: string): Promise<DesignRow> { if (!/^[\da-f-]{36}$/i.test(id)) throw new HttpError(404, 'That email does not exist.', 'missing'); const [d] = await q<DesignRow>(`select ${COLS}, doc from email_designs where id = $1 and user_id = $2 and deleted_at is null`, [id, u.id]); if (!d) throw new HttpError(404, 'That email does not exist, or it belongs to another account.', 'missing'); return d; }
/** The only way to a template's contents. Premium ones need Pro, and nothing about them ships to the browser before that. */
export async function templateDoc(id: string, plan: User['plan'] | null) { const m = TEMPLATE_META.find((t) => t.id === id); if (!m) throw new HttpError(404, 'There is no template with that name.', 'missing'); if ((await site()).hidden.includes(id)) throw new HttpError(404, 'This template is not offered at the moment.', 'missing'); if (m.pro && !EMAIL_LIMITS[plan ?? 'free'].premium) throw needPro(`The ${m.name} template`); const { templateById } = await import('@/lib/email/templates'); return { meta: m, doc: templateById(id) }; }
export async function createDesign(u: User, o: { name?: string; doc?: EmailDoc; template?: string; from?: string; collection?: string; kind?: 'design' | 'template' }) {
  const [{ n }] = await q<{ n: number }>('select count(*)::int as n from email_designs where user_id = $1', [u.id]); if (n >= 1000) throw new HttpError(409, 'You have 1,000 designs. Delete some first.', 'limit');
  let doc = o.doc, name = o.name; if (o.template) { const t = await templateDoc(o.template, u.plan); doc = t.doc; name ??= t.meta.name; } doc ??= blankDoc();
  const kit = (await q<{ data: { apply?: boolean } }>('select data from email_brands where user_id = $1 and active', [u.id]))[0]; if (kit?.data.apply && (o.template || !o.doc)) { const { applyBrand } = await import('@/lib/email/brand'); doc = applyBrand(doc, kit.data as never); }
  const [d] = await q<DesignRow>(`insert into email_designs (user_id, name, kind, template_id, doc, collection) values ($1,$2,$3,$4,$5::jsonb,$6) returning ${COLS}, doc`, [u.id, name ?? 'Untitled email', o.kind ?? 'design', o.template ?? (TEMPLATE_META.some((t) => t.id === o.from) ? o.from : null), JSON.stringify(freshDoc(doc)), o.collection ?? '']); if (o.collection) await q('insert into email_collections (user_id, name) values ($1,$2) on conflict do nothing', [u.id, o.collection]); return d;
}
/** Saves with a revision check, and keeps a version at most every ten minutes, or whenever one is named. */
export async function saveDesign(u: Pick<User, 'id' | 'name' | 'real' | 'team'>, id: string, p: { name?: string; doc?: EmailDoc; rev?: number; label?: string; collection?: string; kind?: 'design' | 'template' }) {
  const cur = await ownDesign(u, id); if (p.doc && p.rev !== undefined && p.rev !== cur.rev) throw new HttpError(409, 'This email was changed somewhere else since you opened it.', 'conflict');
  if (p.doc && u.team) await refuseHeld(u as User, id, cur.doc, p.doc);
  /* The document and its version are written together, and the answer goes out after the commit. */
  return tx(async (t) => {
    const [d] = await t<DesignRow>(`update email_designs set name = $3, doc = $4::jsonb, collection = $5, kind = $6, rev = rev + $7, updated_at = case when $7 = 1 or name <> $3 then now() else updated_at end where id = $1 and user_id = $2 and rev = $8 and deleted_at is null returning ${COLS}`, [id, u.id, p.name ?? cur.name, JSON.stringify(p.doc ?? cur.doc), p.collection ?? cur.collection, p.kind ?? cur.kind, p.doc ? 1 : 0, cur.rev]); if (!d) throw new HttpError(409, 'This email was changed somewhere else since you opened it.', 'conflict');
    if (p.collection) await t('insert into email_collections (user_id, name) values ($1,$2) on conflict do nothing', [u.id, p.collection]);
    if (p.doc) { const [v] = await t<{ created_at: string }>('select created_at from email_versions where design_id = $1 order by created_at desc limit 1', [id]); if (p.label || !v || Date.now() - new Date(v.created_at).getTime() > 600e3) { await t('insert into email_versions (design_id, label, doc) values ($1,$2,$3::jsonb)', [id, p.label ?? '', JSON.stringify(p.label ? p.doc : cur.doc)]); await t(`delete from email_versions where design_id = $1 and id not in (select id from email_versions where design_id = $1 order by (label <> '') desc, created_at desc limit 60)`, [id]); } }
    return d;
  });
}
export const parse = (v: unknown) => { try { return parseDoc(v); } catch (e) { throw new HttpError(400, e instanceof OpError ? e.message : 'That document is not valid.', 'invalid'); } };
export async function log(userId: string, connectionId: string | null, action: string, ok: boolean, message = '') { await q('insert into connection_log (user_id, connection_id, action, ok, message) values ($1,$2,$3,$4,$5)', [userId, connectionId, action, ok, message.slice(0, 500)]).catch(() => { /* a log line never breaks the action */ }); }
/** Emails of this person that use an image, or a saved block when `link` is set. */
export const usesOf = (u: { id: string }, id: string, link = false) => q<{ id: string; name: string; kind: string }>(`select id, name, kind from email_designs where user_id = $1 and deleted_at is null and ${link ? `doc @> jsonb_build_object('sections', jsonb_build_array(jsonb_build_object('link', jsonb_build_object('id', $2::text))))` : `doc::text like '%' || $2 || '%'`} order by updated_at desc limit 100`, [u.id, id]);
/** Puts the new contents of a saved block into every email that is linked to it, and keeps a version of each email first. Without contents it only cuts the links. */
export async function syncBlock(t: Db['q'], userId: string, b: { id: string; data: Section[] | null; rev: number }): Promise<number> {
  const l = await t<{ id: string; doc: EmailDoc }>(`select id, doc from email_designs where user_id = $1 and doc @> jsonb_build_object('sections', jsonb_build_array(jsonb_build_object('link', jsonb_build_object('id', $2::text)))) for update`, [userId, b.id]);
  for (const d of l) { const doc = relink(d.doc, b.id, b.data, b.rev); if (b.data) await t('insert into email_versions (design_id, label, doc) values ($1,$2,$3::jsonb)', [d.id, 'Before a linked block changed', JSON.stringify(d.doc)]); await t('update email_designs set doc = $2::jsonb, rev = rev + 1, updated_at = now() where id = $1', [d.id, JSON.stringify(doc)]); } return l.length;
}
