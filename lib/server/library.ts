import { emptyLibrary, librarySchema, type Library } from '@/lib/email/library';
import { q } from './db';
export async function libraryOf(id: string): Promise<Library> { const [r] = await q<{ data: unknown }>('select data from email_library where user_id = $1', [id]), p = librarySchema.safeParse(r?.data ?? {}); return p.success ? p.data : emptyLibrary(); }
