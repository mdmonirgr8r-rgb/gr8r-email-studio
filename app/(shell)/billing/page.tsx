import { BillingPage } from '@/components/pages/billing';
export const metadata = { title: 'Billing' };
export default async function Page({ searchParams }: { searchParams: Promise<{ upgraded?: string; more?: string }> }) { const s = await searchParams; return <BillingPage upgraded={!!s.upgraded} more={!!s.more} />; }
