import { Emails, type Show } from '@/components/email/pages/designs';
export const metadata = { title: 'Emails' };
const SHOW: Show[] = ['all', 'draft', 'scheduled', 'sent', 'favorites', 'shared', 'archived', 'trash'];
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) { const { q = '', show = '' } = await searchParams; return <Emails key={`${q}:${show}`} show={SHOW.find((s) => s === show) ?? 'all'} find={q} />; }
