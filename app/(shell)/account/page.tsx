import { redirect } from 'next/navigation';
import { AccountPage } from '@/components/pages/account';
export const metadata = { title: 'Account' };
/** People who paid came back here before Billing had a page of its own. */
export default async function Page({ searchParams }: { searchParams: Promise<{ upgraded?: string }> }) { if ((await searchParams).upgraded) redirect('/billing?upgraded=1'); return <AccountPage />; }
