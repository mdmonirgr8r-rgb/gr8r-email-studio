import { randomBytes } from 'node:crypto';
import type { Contact, Incoming, Rules, Segment, SendDomain, SignupForm } from '@/lib/audience';
import { formSchema, isEmail, rulesSchema, tidy } from '@/lib/audience';
import { sha } from './auth';
import { q, tx } from './db';
import { HttpError } from './http';
import { canVerify, postNote } from './mail';
/** The people of a workspace. Every one of them carries where the consent came from and when it was given. */
export const MOST = 100_000;
const COLS = `c.id, c.email, c.first_name, c.last_name, c.company, c.data, c.tags, c.status, c.source, c.source_note as "sourceNote", c.consent_at as "consentAt", c.created_at as "createdAt"`;
const like = (s: string) => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
/** Turns the rules of a segment into SQL. Every value is a parameter. */
export function where(r: Rules, p: unknown[]): string {
  const add = (v: unknown) => `$${p.push(v)}`, days = (v: string) => `now() - make_interval(days => ${add(Number(v))}::int)`, did = (col: string, op: string, v: string) => `${op === 'not' ? 'not ' : ''}exists (select 1 from send_mail m where m.contact_id = c.id and m.${col} > ${days(v)})`;
  const one = (x: Rules['rules'][number]) => x.field === 'tag' ? `${x.op === 'not' ? 'not ' : ''}(${add(x.value)}::text = any(c.tags))` : x.field === 'source' ? `c.source ${x.op === 'not' ? '<>' : '='} ${add(x.value)}` : x.field === 'added' ? `c.consent_at ${x.op === 'before' ? '<' : '>='} ${days(x.value)}` : x.field === 'opened' ? did('opened_at', x.op, x.value) : x.field === 'clicked' ? did('clicked_at', x.op, x.value) : `c.${x.field} ${x.op === 'not' ? 'not ' : ''}ilike ${add(like(x.value))}`;
  return `(${r.rules.map(one).join(r.match === 'any' ? ' or ' : ' and ')})`;
}
export async function ownSegment(u: { id: string }, id: string) { const [s] = await q<{ id: string; name: string; rules: Rules }>('select id, name, rules from segments where id = $1 and user_id = $2', [id, u.id]); if (!s) throw new HttpError(404, 'That segment does not exist.', 'missing'); return { ...s, rules: rulesSchema.parse(s.rules) }; }
/** What stands behind the audience of a campaign: `all`, `tag:name` or `seg:id`. Only people who are subscribed. */
export async function reach(u: { id: string }, audience: string, p: unknown[]): Promise<string> {
  const base = `c.user_id = $${p.push(u.id)} and c.status = 'active'`; if (audience === 'all') return base; if (audience.startsWith('tag:')) return `${base} and $${p.push(audience.slice(4))}::text = any(c.tags)`; if (/^seg:[\da-f-]{36}$/.test(audience)) return `${base} and ${where((await ownSegment(u, audience.slice(4))).rules, p)}`; throw new HttpError(400, 'Choose who gets this email.', 'invalid');
}
export async function countOf(u: { id: string }, audience: string) { const p: unknown[] = []; return (await q<{ n: number }>(`select count(*)::int as n from contacts c where ${await reach(u, audience, p)}`, p))[0].n; }
export interface Find { text?: string; status?: string; tag?: string; segment?: string; page?: number }
export async function find(u: { id: string }, f: Find, size = 50) {
  const p: unknown[] = [u.id], w = ['c.user_id = $1']; if (f.text) { const x = `$${p.push(like(f.text))}`; w.push(`(c.email ilike ${x} or concat_ws(' ', c.first_name, c.last_name) ilike ${x} or c.company ilike ${x})`); } if (f.status) w.push(`c.status = $${p.push(f.status)}`); if (f.tag) w.push(`$${p.push(f.tag)}::text = any(c.tags)`); if (f.segment) w.push(where((await ownSegment(u, f.segment)).rules, p));
  const sql = w.join(' and '), [people, [{ n }]] = await Promise.all([q<Contact>(`select ${COLS} from contacts c where ${sql} order by c.created_at desc, c.email limit ${size} offset ${Math.max(0, f.page ?? 0) * size}`, p), q<{ n: number }>(`select count(*)::int as n from contacts c where ${sql}`, p)]); return { people, found: n };
}
/** Everything the page shows around the list. */
export async function overview(u: { id: string }) {
  const [counts, tags, segs, forms, [{ grown }]] = await Promise.all([q<{ status: string; n: number }>('select status, count(*)::int as n from contacts where user_id = $1 group by 1', [u.id]), q<{ tag: string; n: number }>(`select t as tag, count(*) filter (where c.status = 'active')::int as n from contacts c, unnest(c.tags) t where c.user_id = $1 group by 1 order by 2 desc, 1 limit 200`, [u.id]), q<{ id: string; name: string; rules: Rules }>('select id, name, rules from segments where user_id = $1 order by name', [u.id]), formsOf(u), q<{ grown: number }>(`select count(*)::int as grown from contacts where user_id = $1 and status = 'active' and consent_at > now() - interval '30 days'`, [u.id])]);
  const segments: Segment[] = await Promise.all(segs.map(async (s) => ({ ...s, people: await countOf(u, `seg:${s.id}`) }))); return { counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Record<string, number>, tags, segments, forms, grown, confirm: canVerify() };
}
/** Addresses that may never be written to again, out of a list. */
export async function blocked(u: { id: string }, emails: string[]) { const by = new Map(emails.map((e) => [sha(e), e])); return new Set((await q<{ hash: string }>('select hash from contact_blocks where user_id = $1 and hash = any($2::text[])', [u.id, [...by.keys()]])).map((r) => by.get(r.hash)!)); }
export const block = (user: string, email: string, reason: 'left' | 'bounced' | 'complained' | 'hand', t = q) => t('insert into contact_blocks (user_id, hash, reason) values ($1,$2,$3) on conflict do nothing', [user, sha(email), reason]);
const room = async (u: { id: string }, more: number) => { const [{ n }] = await q<{ n: number }>('select count(*)::int as n from contacts where user_id = $1', [u.id]); if (n + more > MOST) throw new HttpError(409, `An audience holds ${MOST.toLocaleString('en')} people. Write to support if you need more.`, 'limit'); };
export interface Origin { source: 'import' | 'form' | 'hand'; note: string; at?: string }
/** Adds people. Somebody who is already there gets the new details, and keeps the status and the date of the first consent. Whoever left stays out. */
export async function add(u: { id: string }, list: Incoming[], o: Origin) {
  const clean = new Map<string, Incoming>(); /* The same address twice is one person: later rows fill in, and take nothing away. */ for (const p of list) { const e = tidy(p.email), had = clean.get(e); if (isEmail(e)) clean.set(e, had ? { ...had, first_name: p.first_name || had.first_name, last_name: p.last_name || had.last_name, company: p.company || had.company, data: { ...had.data, ...p.data }, tags: [...new Set([...(had.tags ?? []), ...(p.tags ?? [])])], consent: had.consent ?? p.consent } : p); } if (!clean.size) return { added: 0, updated: 0, kept: 0 }; const out = await blocked(u, [...clean.keys()]); for (const e of out) clean.delete(e); if (!clean.size) return { added: 0, updated: 0, kept: out.size }; await room(u, clean.size);
  const l = [...clean].map(([email, p]) => ({ email, first_name: p.first_name ?? '', last_name: p.last_name ?? '', company: p.company ?? '', data: p.data ?? {}, tags: p.tags ?? [], consent_at: p.consent ?? o.at ?? new Date().toISOString() }));
  const r = await q<{ fresh: boolean }>(`insert into contacts as c (user_id, email, first_name, last_name, company, data, tags, source, source_note, consent_at) select $1, x.email, x.first_name, x.last_name, x.company, x.data, array(select jsonb_array_elements_text(x.tags)), $3, $4, least(x.consent_at, now()) from jsonb_to_recordset($2::jsonb) as x(email text, first_name text, last_name text, company text, data jsonb, tags jsonb, consent_at timestamptz)
    on conflict (user_id, email) do update set first_name = coalesce(nullif(excluded.first_name, ''), c.first_name), last_name = coalesce(nullif(excluded.last_name, ''), c.last_name), company = coalesce(nullif(excluded.company, ''), c.company), data = c.data || excluded.data, tags = array(select distinct t from unnest(c.tags || excluded.tags) t order by t), updated_at = now() returning (xmax = 0) as fresh`, [u.id, JSON.stringify(l), o.source, o.note.slice(0, 200)]);
  const added = r.filter((x) => x.fresh).length; return { added, updated: r.length - added, kept: out.size };
}
/** What an import would do, before anything is saved. */
export async function lookAhead(u: { id: string }, emails: string[]) { const l = [...new Set(emails.map(tidy))].filter(isEmail), [here, out] = await Promise.all([q<{ n: number }>('select count(*)::int as n from contacts where user_id = $1 and email = any($2::text[])', [u.id, l]), blocked(u, l)]); return { here: here[0].n, blocked: out.size }; }
export async function change(u: { id: string }, ids: string[], b: { tag?: string; untag?: string; status?: 'left'; person?: { first_name: string; last_name: string; company: string; tags: string[] } }) {
  if (b.person) { const [c] = await q(`update contacts set first_name = $3, last_name = $4, company = $5, tags = $6::text[], updated_at = now() where user_id = $1 and id = $2 returning id`, [u.id, ids[0], b.person.first_name, b.person.last_name, b.person.company, b.person.tags]); if (!c) throw new HttpError(404, 'That person is not in your audience.', 'missing'); return 1; }
  if (b.tag) return (await q(`update contacts set tags = array(select distinct t from unnest(tags || array[$3::text]) t order by t), updated_at = now() where user_id = $1 and id = any($2::uuid[]) returning id`, [u.id, ids, b.tag])).length; if (b.untag) return (await q(`update contacts set tags = array_remove(tags, $3), updated_at = now() where user_id = $1 and id = any($2::uuid[]) returning id`, [u.id, ids, b.untag])).length;
  if (b.status === 'left') return tx(async (t) => { const l = await t<{ email: string }>(`update contacts set status = 'left', updated_at = now() where user_id = $1 and id = any($2::uuid[]) and status in ('active','waiting') returning email`, [u.id, ids]); for (const c of l) await block(u.id, c.email, 'hand', t); return l.length; }); return 0;
}
/** Deletes what is known about people. The block list keeps only a hash, so somebody who left cannot come back in with the next file. */
export const remove = async (u: { id: string }, ids: string[]) => (await q('delete from contacts where user_id = $1 and id = any($2::uuid[]) returning id', [u.id, ids])).length;
/** Everything as a file. The rows can be read again by the import. */
export async function csv(u: { id: string }) {
  const l = await q<Contact>(`select ${COLS} from contacts c where user_id = $1 order by created_at`, [u.id]), keys = [...new Set(l.flatMap((c) => Object.keys(c.data)))].sort(), cell = (v: unknown) => { let s = String(v ?? ''); /* A spreadsheet would run these as a formula. */ if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [['email', 'first_name', 'last_name', 'company', 'tags', 'status', 'source', 'source_note', 'consent_date', ...keys], ...l.map((c) => [c.email, c.first_name, c.last_name, c.company, c.tags.join('; '), c.status, c.source, c.sourceNote, new Date(c.consentAt).toISOString(), ...keys.map((k) => c.data[k] ?? '')])].map((r) => r.map(cell).join(',')).join('\r\n');
}
/* Forms */
const FORM = `f.id, f.token, f.name, f.live, f.data, (select count(*)::int from contacts c where c.form_id = f.id and c.status <> 'waiting') as people`;
export const formsOf = async (u: { id: string }): Promise<SignupForm[]> => (await q<SignupForm>(`select ${FORM} from signup_forms f where f.user_id = $1 order by f.created_at`, [u.id])).map((f) => ({ ...f, data: formSchema.parse(f.data) }));
export async function saveForm(u: { id: string }, b: { id?: string; name: string; live: boolean; data: SignupForm['data'] }) {
  if (b.data.confirm && b.live && !canVerify()) throw new HttpError(503, 'The email that confirms an address cannot go out yet, because mail is not set up on this site. Turn the confirmation off, or publish the form later.', 'not_configured');
  if (b.id) { const [f] = await q<{ id: string }>('update signup_forms set name = $3, live = $4, data = $5::jsonb where id = $1 and user_id = $2 returning id', [b.id, u.id, b.name, b.live, JSON.stringify(b.data)]); if (!f) throw new HttpError(404, 'That form does not exist.', 'missing'); return f.id; }
  const [{ n }] = await q<{ n: number }>('select count(*)::int as n from signup_forms where user_id = $1', [u.id]); if (n >= 50) throw new HttpError(409, 'A workspace has up to 50 forms.', 'limit'); return (await q<{ id: string }>('insert into signup_forms (user_id, token, name, live, data) values ($1,$2,$3,$4,$5::jsonb) returning id', [u.id, randomBytes(9).toString('base64url'), b.name, b.live, JSON.stringify(b.data)]))[0].id;
}
export async function formBy(token: string) { const [f] = /^[\w-]{8,40}$/.test(token) ? await q<SignupForm & { user_id: string; who: string }>(`select ${FORM}, f.user_id, coalesce((select t.name from teams t where t.id = f.user_id), '') as who from signup_forms f where f.token = $1 and f.live`, [token]) : []; return f ? { ...f, data: formSchema.parse(f.data) } : null; }
/** Somebody signs up. The answer never says whether the address was already there. */
export async function signUp(f: NonNullable<Awaited<ReturnType<typeof formBy>>>, b: { email: string; first_name: string }, origin: string) {
  const email = tidy(b.email), u = { id: f.user_id }; if (!isEmail(email)) throw new HttpError(400, 'Check the address. It should look like name@example.com.', 'invalid'); const [had] = await q<{ id: string; status: string }>('select id, status from contacts where user_id = $1 and email = $2', [u.id, email]), tags = f.data.tag ? [f.data.tag] : [], ask = f.data.confirm;
  /* Whoever bounced or complained cannot be signed up again by somebody else. */ const [b0] = await q<{ reason: string }>('select reason from contact_blocks where user_id = $1 and hash = $2', [u.id, sha(email)]); if (b0?.reason === 'complained' || b0?.reason === 'bounced') return; if ((had?.status === 'active' && !b0) || (b0 && !ask)) { if (had?.status === 'active') await change(u, [had.id], { tag: f.data.tag || undefined }); return; }
  await room(u, 1); const code = ask ? randomBytes(24).toString('base64url') : ''; await q(`insert into contacts (user_id, email, first_name, tags, status, source, source_note, form_id, confirm_hash) values ($1,$2,$3,$4::text[],$5,'form',$6,$7,$8) on conflict (user_id, email) do update set status = case when contacts.status = 'active' then 'active' else excluded.status end, first_name = coalesce(nullif(excluded.first_name, ''), contacts.first_name), form_id = excluded.form_id, confirm_hash = excluded.confirm_hash, consent_at = now(), updated_at = now()`, [u.id, email, b.first_name, tags, ask ? 'waiting' : 'active', f.name, f.id, code ? sha(code) : null]);
  if (ask) await postNote(email, 'Confirm your subscription', `You asked for emails${f.who ? ` from ${f.who}` : ''} through the form “${f.data.title}”.\n\nPress the button to confirm. If this was not you, do nothing and you will not hear from us again.`, `${origin}/f/${f.token}?yes=${code}`, 'Yes, sign me up');
}
/** The link in the confirmation. Only now does the person count, and an earlier unsubscribe is over. */
export async function confirmed(code: string): Promise<boolean> { return tx(async (t) => { const [c] = await t<{ user_id: string; email: string }>(`update contacts set status = 'active', consent_at = now(), confirm_hash = null, updated_at = now() where confirm_hash = $1 and status in ('waiting','left') returning user_id, email`, [sha(code)]); if (!c) return false; await t(`delete from contact_blocks where user_id = $1 and hash = $2 and reason in ('left','hand')`, [c.user_id, sha(c.email)]); return true; }); }
export type { SendDomain };
