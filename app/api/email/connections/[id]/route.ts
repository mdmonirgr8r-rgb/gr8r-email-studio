import { z } from 'zod';
import { body, HttpError, json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { own, setConfig, view } from '@/lib/server/connections';
import { log } from '@/lib/server/email';
import type { McpTool } from '@/lib/email/connect';
export const PATCH = route(async (req, x) => { const u = await requireUser(), c = await own(u, (await x.params).id), b = await body(req, z.object({ name: z.string().trim().min(1).max(60).optional(), tools: z.record(z.string(), z.boolean()).optional(), model: z.string().max(200).optional(), freeOnly: z.boolean().optional(), defaults: z.object({ from: z.union([z.literal(''), z.email('Enter a valid sender address')]), replyTo: z.union([z.literal(''), z.email('Enter a valid reply address')]) }).optional() })); if (b.name) { c.name = b.name; await q('update connections set name = $2 where id = $1', [c.id, b.name]); } if (b.tools) { if (c.kind !== 'mcp') throw new HttpError(400, 'Only MCP servers have tools.', 'invalid'); await setConfig(c, { ...c.config, tools: ((c.config.tools as McpTool[]) ?? []).map((t) => ({ ...t, on: b.tools![t.name] ?? t.on })) }); } if (b.model !== undefined && c.kind === 'ai') await setConfig(c, { ...c.config, model: b.model }); if (b.freeOnly !== undefined && c.provider === 'gemini') await setConfig(c, { ...c.config, freeOnly: b.freeOnly }); if (b.defaults && c.kind === 'send') await setConfig(c, { ...c.config, defaults: b.defaults }); return json({ connection: view(c) }); });
/** Disconnecting deletes the key here. The key itself stays valid at the service until it is revoked there. */
export const DELETE = route(async (_r, x) => { const u = await requireUser(), c = await own(u, (await x.params).id); await q('delete from connections where id = $1', [c.id]); await log(u.id, null, `Disconnect ${c.name}`, true); return json({ ok: true }); });
