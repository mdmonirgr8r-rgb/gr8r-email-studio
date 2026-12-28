import { json, route } from '@/lib/server/http';
import { currentUser, hint, publicUser } from '@/lib/server/auth';
import { storageMode } from '@/lib/server/db';
import { sampleOf } from '@/lib/server/sample';
import { flagsFor, site } from '@/lib/server/site';
import { testStage } from '@/lib/server/testing';
import { ways } from '@/lib/server/signin';
export const GET = route(async () => { if (storageMode() === 'missing') return json({ user: null, storage: false }); const u = await currentUser(); /* For people who signed in before the website knew this cookie. */ if (u) await hint(); const r = u && !u.sample ? await sampleOf(u.id) : null; return json({ user: u && publicUser(u), hasSample: !!u?.sample || !!r, site: { ...(await site()), flags: await flagsFor(u) }, demo: !!testStage(), temporary: storageMode() === 'demo', signin: ways() }); });
