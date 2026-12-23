import { Templates } from '@/components/email/pages/templates';
export const metadata = { title: 'Email templates' };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; view?: string; open?: string }> }) { const { tab, view = '', open = '' } = await searchParams; return <Templates key={open} start={tab === 'mine' ? 'mine' : 'ours'} view={view} open={open} />; }
