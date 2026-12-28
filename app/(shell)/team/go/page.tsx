import { GoTeam } from '@/components/pages/team';
export const metadata = { title: 'Opening', robots: { index: false, follow: false } };
/** A notice about an email of another team opens that team first. */
export default async function Page({ searchParams }: { searchParams: Promise<{ team?: string; to?: string }> }) { const s = await searchParams; return <GoTeam team={s.team ?? ''} to={s.to ?? '/'} />; }
