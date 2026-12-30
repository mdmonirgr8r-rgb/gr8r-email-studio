import { json, route } from '@/lib/server/http';
import { currentUser, hint, publicUser } from '@/lib/server/auth';
import { q, storageMode } from '@/lib/server/db';
import { people } from '@/lib/server/people';
import { sampleOf } from '@/lib/server/sample';
import { flagsFor, site } from '@/lib/server/site';
import { testStage } from '@/lib/server/testing';
import { ways } from '@/lib/server/signin';
export const GET = route(async () => { if (storageMode() === 'missing') return json({ user: null, storage: false }); const u = await currentUser(); /* For people who signed in before the website knew this cookie. */ if (u) await hint(); const r = u && !u.sample ? await sampleOf(u.id) : null, [own] = u && !u.sample ? await q<{ sells: boolean; teams: boolean }>('select exists(select 1 from creators where user_id = $1) as sells, exists(select 1 from team_members where user_id = $2) as teams', [u.id, u.real ?? u.id]) : []; return json({ user: u && { ...publicUser(u), sells: !!own?.sells, teams: !!own?.teams }, hasSample: !!u?.sample || !!r, site: { ...(await site()), flags: await flagsFor(u) }, demo: !!testStage(), people: people(), temporary: storageMode() === 'demo', signin: ways() }); });
