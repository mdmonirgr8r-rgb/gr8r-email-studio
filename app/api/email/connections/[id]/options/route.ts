import { json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { own, using } from '@/lib/server/connections';
import { credsOf } from '@/lib/server/connect-check';
import { ADAPTERS } from '@/lib/server/send';
import type { SendId } from '@/lib/email/connect';
export const GET = route(async (_r, x) => { const u = await requireUser(), c = await own(u, (await x.params).id, 'send'), a = ADAPTERS[c.provider as SendId], k = credsOf(c); return json(await using(c, 'Read audiences', async () => { const [audiences, senders, extra] = await Promise.all([a.audiences(k), a.senders(k), a.extras?.(k) ?? null]); return { audiences, senders, extra }; })); });
