import { Collections } from '@/components/email/pages/collections';
import { Emails, type Show } from '@/components/email/pages/designs';
export const metadata = { title: 'Emails' };
const SHOW: Show[] = ['all', 'draft', 'scheduled', 'sent', 'favorites', 'shared', 'archived', 'trash'];
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; folder?: string }> }) { const { q = '', show = '', folder = '' } = await searchParams; return folder ? <Collections key={folder} name={folder} /> : <Emails key={`${q}:${show}`} show={SHOW.find((s) => s === show) ?? 'all'} find={q} />; }
