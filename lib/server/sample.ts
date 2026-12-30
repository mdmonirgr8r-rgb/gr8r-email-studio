import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { blankBrand } from '@/lib/email/brand';
import { SAMPLE_EMAILS, SAMPLE_NAMES, sampleSet, type SampleSet } from '@/lib/email/sample-data';
import { freshDoc } from '@/lib/email/ops';
import { TEMPLATE_META } from '@/lib/email/templates/meta';
import { hashPassword, WORKSPACE } from './auth';
import { NO_STORAGE, q, storageMode, tx, type Db } from './db';
import { HttpError } from './http';
import { PUBLIC_URL } from './origin';
/** Nothing real happens from a sample workspace. The check reads the database and not the session, so it holds for every way in. */
export const isSample = async (id: string) => (await q('select 1 from users where id = $1 and sample_of is not null', [id])).length > 0;
export async function refuseSample(id: string, what = 'Nothing is sent from the sample workspace.') { if (await isSample(id)) throw new HttpError(403, `${what} Go back to your own workspace to do that.`, 'sample'); }
export const sampleOf = async (owner: string): Promise<string | null> => (await q<{ id: string }>('select id from users where sample_of = $1', [owner]))[0]?.id ?? null;
export async function enter(on: boolean) { const c = await cookies(); if (on) c.set(WORKSPACE, 'sample', { httpOnly: true, sameSite: 'lax', secure: PUBLIC_URL.startsWith('https'), path: '/', maxAge: 30 * 86400 }); else c.delete(WORKSPACE); }
/** Sample emails with their folder and brand kit, for one account. Returns the id of each email by its template. */
export async function putEmails(t: Db['q'], user: string, list: readonly string[]): Promise<Record<string, string>> {
  const { templateById } = await import('@/lib/email/templates'), kit = { ...blankBrand(), name: SAMPLE_NAMES.sender, senderName: SAMPLE_NAMES.sender, senderEmail: SAMPLE_NAMES.address, website: 'https://example.com', address: '1 Example Street, Example City' }, ids: Record<string, string> = {}; await t('insert into email_collections (user_id, name) values ($1,$2)', [user, SAMPLE_NAMES.collection]); await t('insert into email_brands (user_id, name, data, active) values ($1,$2,$3::jsonb,true)', [user, kit.name, JSON.stringify(kit)]);
    for (const [i, id] of list.entries()) { const d0 = freshDoc(templateById(id)), d = { ...d0, sender: { name: SAMPLE_NAMES.sender, email: SAMPLE_NAMES.address, replyTo: '' } }, [r] = await t<{ id: string }>(`insert into email_designs (user_id, name, template_id, doc, collection, created_at, updated_at) values ($1,$2,$3,$4::jsonb,$5, now() - $6 * interval '1 day', now() - $6 * interval '1 day') returning id`, [user, `Sample: ${TEMPLATE_META.find((m) => m.id === id)!.name}`, id, JSON.stringify(d), SAMPLE_NAMES.collection, i * 2 + 1]); ids[id] = r.id; }
  return ids;
}
/** Makes the workspace in one step, so it is either complete or not there. A second call opens the one that exists. */
export async function loadSample(owner: string): Promise<string> {
  if (storageMode() === 'demo') throw new HttpError(503, NO_STORAGE, 'storage'); const has = await sampleOf(owner); if (has) return has;
  const set = sampleSet(), pass = await hashPassword(randomBytes(24).toString('hex'));
  return tx(async (t) => {
    const [u] = await t<{ id: string }>(`insert into users (email, name, pass, sample_of) values ('sample-' || $1::text || '@sample.gr8r.invalid', 'Sample', $2, $1::uuid) on conflict do nothing returning id`, [owner, pass]); if (!u) { const [x] = await t<{ id: string }>('select id from users where sample_of = $1', [owner]); return x.id; }
    const ids = await putEmails(t, u.id, SAMPLE_EMAILS);
    const people = set.contacts.filter((c) => c.status === 'subscribed').length, to = { audience: 'sample', audienceName: `Sample contacts (${people})`, fromName: SAMPLE_NAMES.sender, fromEmail: SAMPLE_NAMES.address }, add = (name: string, design: string, status: string, message: string, more: object, stats: object | null, days: number) => t(`insert into email_campaigns (user_id, design_id, name, status, settings, message, stats, updated_at) values ($1,$2,$3,$4,$5::jsonb,$6,$7::jsonb, now() - $8 * interval '1 day')`, [u.id, ids[design], name, status, JSON.stringify({ ...to, ...more }), message, stats ? JSON.stringify(stats) : null, days]);
    const { delivered: _, ...stats } = set.report.stats; await add(set.report.campaign, 'new-collection', 'sent', 'Sample data. This campaign never went out.', { subject: set.report.subject }, stats, 6); await add('Sample: weekly digest', 'weekly-digest', 'scheduled', 'Sample data. Nothing will be sent at this time.', { subject: 'Seven links for Sunday', at: new Date(Date.now() + 3 * 864e5).toISOString() }, null, 1); await add('Sample: flash sale', 'flash-sale', 'draft', '', { subject: 'Six hours' }, null, 0);
    await t('insert into sample_data (user_id, data) values ($1,$2::jsonb)', [u.id, JSON.stringify(set)]); return u.id;
  });
}
/** Every table hangs on the account, so one row takes all of it along. The owner is part of the condition: nothing else can match. */
export const removeSample = (owner: string) => q('delete from users where sample_of = $1', [owner]);
export async function sampleData(id: string): Promise<SampleSet> { const [r] = await q<{ data: SampleSet }>('select data from sample_data where user_id = $1', [id]); if (!r) throw new HttpError(404, 'There is no sample data here.', 'missing'); return r.data; }
