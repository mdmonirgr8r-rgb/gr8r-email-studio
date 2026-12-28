import { Support } from '@/components/pages/support';
export const metadata = { title: 'Support' };
export default async function Page({ searchParams }: { searchParams: Promise<{ open?: string; new?: string; design?: string }> }) { const s = await searchParams; return <Support open={s.open} fresh={s.new !== undefined} design={s.design} />; }
