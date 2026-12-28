import { z } from 'zod';
import { appUrl, body, HttpError, ip, json, limit, route } from '@/lib/server/http';
import { realUser, requireReal } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { decide, decisions, membership, say, tell, verdict } from '@/lib/server/teams';
import { ask, look, unlock, type Look } from '@/lib/server/share';
import { reaches, RIGHTS } from '@/lib/share';
import { approves } from '@/lib/teams';
import { htmlFor } from '@/lib/email/export';
import type { EmailDoc } from '@/lib/email/schema';
/* What somebody with a link, or somebody who was invited, can do on the page of an email. Nothing here changes the email itself. */
const COLS = `id, author, body, done, created_at as "createdAt"`;
const SAY = { missing: [404, 'This link is off or was never valid.'], private: [404, 'This email is private.'], ended: [410, 'This link has ended.'], pass: [401, 'This link asks for a passcode.'] } as const;
const open = (l: Awaited<ReturnType<typeof look>>): Look => { if (typeof l === 'string') throw new HttpError(SAY[l][0], SAY[l][1], l); return l; };
const visitor = (req: Request) => new URL(req.url).searchParams.get('as') === 'visitor';
export const GET = route(async (req, c) => {
  limit(`review:${ip(req)}`, 240, 60e3); const { token } = await c.params, me = visitor(req) ? null : await realUser(), d = open(await look(token, me)), talk = reaches(d.role, 'comment'), url = new URL(req.url);
  if (url.searchParams.has('html')) { if (!d.copy) throw new HttpError(403, 'The owner did not switch on copying.', 'role'); const [x] = await q<{ doc: EmailDoc }>('select doc from email_designs where id = $1', [d.id]); return json({ html: (await htmlFor(x.doc, appUrl(req), 'html')).html }); }
  const m = me && talk ? await membership(me.id, d.owner) : null, team = talk && (await q('select 1 from teams where id = $1', [d.owner])).length > 0;
  return json({ name: d.name, role: d.role, copy: d.copy, me: me?.name ?? null, ...(talk && me ? { rev: d.rev, canDecide: team ? !!m && approves(m.role) : me.id !== d.owner, decisions: await decisions(d.id) } : {}), comments: talk ? await q(`select ${COLS} from email_comments where design_id = $1 order by created_at`, [d.id]) : null });
});
export const POST = route(async (req, c) => {
  const { token } = await c.params, b = await body(req, z.union([z.object({ pass: z.string().max(64) }), z.object({ ask: z.enum(['view', 'comment', 'edit']), note: z.string().trim().max(500).default('') }), z.object({ body: z.string().trim().min(1, 'Write a comment').max(2000) })]));
  if ('pass' in b) { await unlock(token, b.pass, ip(req)); return json({ ok: true }); }
  const u = await requireReal(); if ('ask' in b) { await ask(token, u, b.ask, b.note); return json({ ok: true }); }
  const d = open(await look(token, u)); if (!reaches(d.role, 'comment')) throw new HttpError(403, `You ${RIGHTS[d.role as 'view']} this email. Ask the owner if you should comment.`, 'role'); limit(`comment:${u.id}`, 30, 600e3); const [{ n }] = await q<{ n: number }>('select count(*)::int as n from email_comments where design_id = $1', [d.id]); if (n >= 500) throw new HttpError(409, 'This email has 500 comments already.', 'limit');
  const [r] = await q(`insert into email_comments (design_id, user_id, author, body) values ($1,$2,$3,$4) returning ${COLS}`, [d.id, u.id, u.name, b.body]); if (d.owner !== u.id && !(await q('select 1 from teams where id = $1', [d.owner])).length) await tell([d.owner], u, { design: d.id, name: d.name, body: b.body, text: `${u.name} commented on “${d.name}”` }); return json({ comment: r }, { status: 201 });
});
/** Approve or ask for changes, right on the page. In a team its approvers decide. For an email of one person it is everybody who may comment. */
export const PATCH = route(async (req, c) => {
  const u = await requireReal(), d = open(await look((await c.params).token, u)), b = await body(req, z.object(verdict)), m = await membership(u.id, d.owner); limit(`decide:${u.id}`, 60, 600e3);
  if (m) return json(await decide({ ...u, id: d.owner, real: u.id, team: { id: d.owner, name: m.name, role: m.role } }, d, b)); if ((await q('select 1 from teams where id = $1', [d.owner])).length) throw new HttpError(403, 'Only people of the team can decide.', 'role'); if (d.owner === u.id || !reaches(d.role, 'comment')) throw new HttpError(403, d.owner === u.id ? 'This is your own email.' : 'Ask the owner if you should comment.', 'role'); return json(await say(u, d, b));
});
