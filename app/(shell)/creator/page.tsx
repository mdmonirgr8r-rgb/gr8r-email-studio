import { CreatorPage } from '@/components/market/creator';
export const metadata = { title: 'Sell templates' };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) { return <CreatorPage tab={(await searchParams).tab} />; }
