import { z } from 'zod';
import { appUrl, body, ip, limit, route } from '@/lib/server/http';
import { currentUser } from '@/lib/server/auth';
import { docSchema, nameSchema } from '@/lib/server/email';
import { allow, exportEmail, FORMATS } from '@/lib/email/export';
import { PLATFORMS } from '@/lib/email/tags';
export const POST = route(async (req) => {
  limit(`export:${ip(req)}`, 120, 600e3); const u = await currentUser(), b = await body(req, z.object({ doc: docSchema, name: nameSchema, format: z.enum(FORMATS), platform: z.enum(PLATFORMS).optional(), section: z.string().max(40).optional(), unsub: z.union([z.literal('keep'), z.string().max(500).regex(/^(https:\/\/|mailto:)[^\s"<>]+$/, 'Start the unsubscribe address with https:// or mailto:')]).optional() })); allow(b.doc, u?.plan ?? 'free', b.format);
  const f = await exportEmail(b.doc, { ...b, origin: appUrl(req) }); return new Response(f.data as BodyInit, { headers: { 'Content-Type': `${f.type}${typeof f.data === 'string' ? '; charset=utf-8' : ''}`, 'Content-Disposition': `attachment; filename="${f.name}"`, 'X-File-Name': f.name, 'X-File-Bytes': String(f.bytes), ...(f.missing?.length ? { 'X-Missing-Tags': f.missing.join(',') } : {}), 'Cache-Control': 'no-store' } });
});
