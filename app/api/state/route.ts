import { json, route } from '@/lib/server/http';
import { currentUser, publicUser } from '@/lib/server/auth';
import { storageMode } from '@/lib/server/db';
export const GET = route(async () => { if (storageMode() === 'missing') return json({ user: null, storage: false }); const u = await currentUser(); return json({ user: u && publicUser(u) }); });
