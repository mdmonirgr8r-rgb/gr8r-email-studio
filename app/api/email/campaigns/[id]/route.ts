import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { own } from '@/lib/server/connections';
import { nameSchema, ownDesign } from '@/lib/server/email';
import { halt } from '@/lib/server/sending';
import { ours, ownCampaign, settings, view } from '@/lib/server/campaigns';
export const GET = route(async (_r, x) => { const u = await requireUser(); return json({ campaign: view(await ownCampaign(u, (await x.params).id)) }); });
/** Any edit throws away an earlier approval. */
export const PATCH = route(async (req, x) => { const u = await requireUser(), c = await ownCampaign(u, (await x.params).id); if (!['draft', 'failed'].includes(c.status)) throw new HttpError(409, 'This campaign is already on its way and cannot be changed here.', 'done'); const b = await body(req, z.object({ name: nameSchema.optional(), design: z.uuid().optional(), connection: z.union([z.uuid(), z.literal('gr8r')]).optional(), settings: settings.optional() })); if (b.design) await ownDesign(u, b.design); const house = b.connection === 'gr8r'; if (b.connection && !house) await own(u, b.connection, 'send'); const other = b.connection && (house ? !ours(c) : b.connection !== c.connection_id || ours(c)); await q(`update email_campaigns set name = $2, design_id = $3, connection_id = $4, settings = ((settings - 'approval')${other ? ` - 'audience' - 'audienceName' - 'extra' - 'fromId' - 'via'` : ''}) || $5::jsonb, updated_at = now() where id = $1`, [c.id, b.name ?? c.name, b.design ?? c.design_id, house ? null : (b.connection ?? c.connection_id), JSON.stringify({ ...b.settings, ...(house ? { via: 'gr8r' } : {}) })]); return json({ campaign: view(await ownCampaign(u, c.id)) }); });
export const DELETE = route(async (_r, x) => { const u = await requireUser(), c = await ownCampaign(u, (await x.params).id); if (c.mail) { if (['sending', 'scheduled', 'paused'].includes(c.status)) await halt(u, c.id); await q('update email_campaigns set removed_at = now() where id = $1', [c.id]); } else await q('delete from email_campaigns where id = $1', [c.id]); return json({ ok: true }); });
