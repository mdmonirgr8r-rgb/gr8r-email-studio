import { appUrl, json, route } from '@/lib/server/http';
import { needPro, requireUser } from '@/lib/server/auth';
import { ownCampaign, review } from '@/lib/server/campaigns';
import { EMAIL_LIMITS } from '@/lib/plans';
export const POST = route(async (req, x) => { const u = await requireUser(); if (!EMAIL_LIMITS[u.plan].campaigns) throw needPro('Sending campaigns'); return json(await review(u, await ownCampaign(u, (await x.params).id), appUrl(req))); });
