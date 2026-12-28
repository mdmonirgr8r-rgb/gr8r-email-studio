import { json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { ownCampaign, view } from '@/lib/server/campaigns';
import { halt } from '@/lib/server/sending';
/** Takes a campaign of our own sending back. What is out stays out. */
export const POST = route(async (_r, x) => { const u = await requireUser(), c = await ownCampaign(u, (await x.params).id); await halt(u, c.id); return json({ campaign: view(await ownCampaign(u, c.id)) }); });
