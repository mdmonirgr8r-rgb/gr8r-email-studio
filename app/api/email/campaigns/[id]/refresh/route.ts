import { json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { ownCampaign, refresh, view } from '@/lib/server/campaigns';
export const POST = route(async (_r, x) => { const u = await requireUser(); return json({ campaign: view(await refresh(u, await ownCampaign(u, (await x.params).id))) }); });
