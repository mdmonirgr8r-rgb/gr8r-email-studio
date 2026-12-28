import { Templates } from '@/components/email/pages/templates';
import { Shelf } from '@/components/shelf';
import { site } from '@/lib/server/site';
export const metadata = { title: 'Email templates' };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; view?: string; open?: string; use?: string }> }) { const { tab, view = '', open = '', use = '' } = await searchParams, s = await site().catch(() => null); return <Shelf limits={s?.limits ?? {}} shelf={s?.shelf ?? {}} first={s?.first ?? []}><Templates key={open} start={tab === 'mine' ? 'mine' : 'ours'} view={view} open={open} use={use} /></Shelf>; }
