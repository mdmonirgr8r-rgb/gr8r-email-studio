import { appUrl, HttpError, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { own } from '@/lib/server/connections';
import { signIn } from '@/lib/server/mcp-client';
export const POST = route(async (req, x) => { const u = await requireUser(), c = await own(u, (await x.params).id, 'mcp'); if (c.config.auth !== 'oauth') throw new HttpError(400, 'This server does not use a sign in page.', 'invalid'); return json({ url: await signIn(c, appUrl(req)) }); });
