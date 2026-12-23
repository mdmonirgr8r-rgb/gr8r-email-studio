import { json, route } from '@/lib/server/http';
import { currentUser } from '@/lib/server/auth';
import { templateDoc } from '@/lib/server/email';
export const GET = route(async (_r, c) => { const u = await currentUser(), t = await templateDoc((await c.params).id, u?.plan ?? null); return json({ name: t.meta.name, doc: t.doc }); });
