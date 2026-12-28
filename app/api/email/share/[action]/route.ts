import { z } from 'zod';
import { body, HttpError, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { ownDesign } from '@/lib/server/email';
import { again, decideAsk, handOver, inviteTo, openDesign, setLink, setRole, shareState } from '@/lib/server/share';
/* Who can open an email. Everything here belongs to the owner, or to the editors of the team that owns it. An invited editor can read it. */
const id = z.uuid(), role = z.enum(['view', 'comment', 'edit']);
export const GET = route(async (req, c) => { if ((await c.params).action !== 'state') throw new HttpError(404, 'There is nothing at this address.', 'missing'); const { u, d, role: r } = await openDesign(new URL(req.url).searchParams.get('design') ?? '', 'edit'); return json({ share: await shareState(u, d, r) }); });
export const POST = route(async (req, c) => {
  const u = await requireUser(), a = (await c.params).action; limit(`share:${u.real ?? u.id}`, 120, 600e3); const now = async (design: string) => shareState(u, await ownDesign(u, design), 'owner');
  switch (a) {
    case 'link': { const { design, ...b } = await body(req, z.object({ design: id, on: z.boolean().optional(), mode: z.enum(['view', 'comment']).optional(), pass: z.string().trim().min(4, 'A passcode has at least 4 characters').max(64).nullable().optional(), days: z.number().int().min(1).max(365).nullable().optional(), copy: z.boolean().optional() })); await setLink(u, await ownDesign(u, design), b); return json({ share: await now(design) }); }
    case 'invite': { const b = await body(req, z.object({ design: id, emails: z.array(z.email('One of these is not an email address').max(200)).min(1, 'Add an email address').max(20), role })), d = await ownDesign(u, b.design), links = []; for (const e of new Set(b.emails.map((x) => x.trim().toLowerCase()))) links.push(await inviteTo(u, d, e, b.role)); return json({ share: await now(d.id), links }, { status: 201 }); }
    case 'again': { const b = await body(req, z.object({ id })), { d, ...link } = await again(u, b.id); return json({ share: await now(d.id), links: [link] }); }
    case 'role': { const b = await body(req, z.object({ id, role: role.nullable() })); return json({ share: await now((await setRole(u, b.id, b.role)).id) }); }
    case 'ask': { const b = await body(req, z.object({ id, role: role.nullable() })); return json({ share: await now((await decideAsk(u, b.id, b.role)).id) }); }
    case 'owner': { const b = await body(req, z.object({ id })); await handOver(u, b.id); return json({ ok: true }); }
    default: throw new HttpError(404, 'There is nothing at this address.', 'missing');
  }
});
