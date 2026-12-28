import { z } from 'zod';
import { confirmed, formBy, signUp } from '@/lib/server/audience';
import { appUrl, HttpError, ip, json, limit, route } from '@/lib/server/http';
import { shared } from '@/lib/server/rate';
const shape = z.object({ email: z.string().max(254), first_name: z.string().trim().max(80).default(''), website: z.string().max(200).default('') });
/** A sign up, from our page or from a plain HTML form on any website. The answer is the same for new and for known addresses. */
export const POST = route(async (req, x) => {
  limit(`form:${ip(req)}`, 20, 600e3); const { token } = await x.params, plain = (req.headers.get('content-type') ?? '').includes('form'), raw: Record<string, unknown> = plain ? Object.fromEntries(await req.formData()) : ((await req.json().catch(() => ({}))) as Record<string, unknown>), to = (q: string) => new Response(null, { status: 303, headers: { Location: `${appUrl(req)}/f/${token}?${q}` } });
  if (typeof raw.yes === 'string') { if (!(await confirmed(raw.yes.slice(0, 100)))) throw new HttpError(404, 'This link was used already.', 'missing'); return json({ ok: true }); }
  const f = await formBy(token); if (!f) throw new HttpError(404, 'This form is closed.', 'missing'); const b = shape.parse(raw); try { if (!b.website) { await shared(`form:${f.id}:${ip(req)}`, 10, 3600); await signUp(f, b, appUrl(req)); } } catch (e) { if (plain && e instanceof HttpError && e.status === 400) return to('bad'); throw e; } return plain ? to('done') : json({ ok: true });
}, { crossOrigin: true });
