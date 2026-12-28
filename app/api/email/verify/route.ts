import { z } from 'zod';
import { body, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { canVerify, checkCode, isVerified, sendCode } from '@/lib/server/mail';
/** The address belongs to the person, also inside a team. */
const person = async () => { const u = await requireUser(); return u.real ? { ...u, id: u.real } : u; };
export const GET = route(async () => { const u = await person(); return json({ email: u.email, verified: await isVerified(u.id), available: canVerify() }); });
export const POST = route(async (req) => { const u = await person(), b = await body(req, z.object({ code: z.string().regex(/^\d{6}$/, 'The code has six digits').optional() })); if (b.code) { limit(`code:${u.id}`, 10, 900e3); await checkCode(u.id, b.code); return json({ verified: true }); } limit(`code-send:${u.id}`, 4, 3600e3); await sendCode(u); return json({ sent: true }); });
