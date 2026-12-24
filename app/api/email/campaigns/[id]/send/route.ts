import { z } from 'zod';
import { appUrl, body, json, limit, route } from '@/lib/server/http';
import { needPro, requireUser } from '@/lib/server/auth';
import { refuseSample } from '@/lib/server/sample';
import { deliver, ownCampaign, view } from '@/lib/server/campaigns';
import { EMAIL_LIMITS } from '@/lib/plans';
/** Reached only from the confirmation screen of a signed in person. API keys, MCP clients and the AI assistant have no way in. */
export const POST = route(async (req, x) => { const u = await requireUser(); await refuseSample(u.id); if (!EMAIL_LIMITS[u.plan].campaigns) throw needPro('Sending campaigns'); limit(`campaign:${u.id}`, 20, 3600e3); const b = await body(req, z.object({ token: z.string().min(20).max(100), mode: z.enum(['send', 'schedule', 'draft']) })); return json({ campaign: view(await deliver(u, await ownCampaign(u, (await x.params).id), appUrl(req), b.token, b.mode)) }); });
