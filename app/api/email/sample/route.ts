import { z } from 'zod';
import { body, HttpError, json, limit, route } from '@/lib/server/http';
import { requireReal, requireUser } from '@/lib/server/auth';
import { site } from '@/lib/server/site';
import { enter, loadSample, removeSample, sampleData, sampleOf } from '@/lib/server/sample';
/** Contacts in pages, the report, or the earnings of the sample workspace. */
export const GET = route(async (req) => {
  const u = await requireUser(); if (!u.sample) throw new HttpError(404, 'Open the sample workspace first.', 'missing'); const p = new URL(req.url).searchParams, d = await sampleData(u.id), part = p.get('part'); if (part === 'report') return json({ report: d.report }); if (part === 'earnings') return json({ earnings: d.earnings });
  const s = (p.get('q') ?? '').trim().toLowerCase().slice(0, 80), state = p.get('status') ?? '', page = Math.max(0, Math.min(1000, Math.floor(Number(p.get('page')) || 0))), hit = d.contacts.filter((c) => (!state || c.status === state) && (!s || `${c.name} ${c.email}`.toLowerCase().includes(s))); return json({ contacts: hit.slice(page * 25, page * 25 + 25), found: hit.length, total: d.contacts.length });
});
export const POST = route(async () => { const u = await requireReal(); if (!(await site()).flags.sample) throw new HttpError(403, 'Demo data is off at the moment.', 'closed'); limit(`sample:${u.id}`, 10, 3600e3); await loadSample(u.id); await enter(true); return json({ ok: true }, { status: 201 }); });
export const PATCH = route(async (req) => { const u = await requireReal(), b = await body(req, z.object({ on: z.boolean() })); if (b.on && !(await sampleOf(u.id))) throw new HttpError(404, 'There is no sample workspace yet.', 'missing'); await enter(b.on); return json({ ok: true }); });
export const DELETE = route(async () => { const u = await requireReal(); await removeSample(u.id); await enter(false); return json({ ok: true }); });
