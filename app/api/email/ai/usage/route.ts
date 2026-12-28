import { json, route } from '@/lib/server/http';
import { requireUser } from '@/lib/server/auth';
import { usageOf } from '@/lib/server/ai/house';
export const GET = route(async () => json(await usageOf(await requireUser())));
