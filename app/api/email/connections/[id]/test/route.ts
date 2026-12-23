import { appUrl, json, limit, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { own, setConfig, using, view } from '@/lib/server/connections';
import { check } from '@/lib/server/connect-check';
export const POST = route(async (req, x) => { const u = await requireUser(); limit(`ctest:${u.id}`, 60, 600e3); const c = await own(u, (await x.params).id), note = await using(c, 'Test', () => check(c, appUrl(req))); await setConfig(c, c.config); return json({ connection: view(await own(u, c.id)), note }); });
