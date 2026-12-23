import { Templates } from '@/components/email/pages/templates';
export const metadata = { title: 'Email templates' };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) { return <Templates start={(await searchParams).tab === 'mine' ? 'mine' : 'ours'} />; }
