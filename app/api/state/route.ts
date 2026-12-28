import { json, route } from '@/lib/server/http';
import { currentUser, publicUser } from '@/lib/server/auth';
import { storageMode } from '@/lib/server/db';
import { sampleOf } from '@/lib/server/sample';
import { site } from '@/lib/server/site';
import { testStage } from '@/lib/server/testing';
export const GET = route(async () => { if (storageMode() === 'missing') return json({ user: null, storage: false }); const u = await currentUser(), r = u && !u.sample ? await sampleOf(u.id) : null; return json({ user: u && publicUser(u), hasSample: !!u?.sample || !!r, site: await site(), demo: !!testStage(), temporary: storageMode() === 'demo' }); });
