import { HttpError, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { own } from '@/lib/server/connections';
import { credsOf } from '@/lib/server/connect-check';
import { ADAPTERS } from '@/lib/server/send';
import { senderInfo, type SendId } from '@/lib/email/connect';
/** What the platform's own log says about a test. Nothing is guessed: without an entry there it stays "waiting". */
export const GET = route(async (req) => {
  const u = await requireUser(), p = new URL(req.url).searchParams, ids = p.getAll('id').slice(0, 5); limit(`test-status:${u.id}`, 120, 600e3); if (!ids.length || ids.some((i) => i.length > 200)) throw new HttpError(400, 'There is no message to look up.', 'invalid');
  const c = await own(u, p.get('connection') ?? '', 'send'), a = ADAPTERS[c.provider as SendId]; if (!a.delivery) throw new HttpError(400, `${senderInfo(c.provider)?.name} does not report single tests.`, 'invalid');
  return json({ messages: await Promise.all(ids.map((i) => a.delivery!(credsOf(c), i))) });
});
