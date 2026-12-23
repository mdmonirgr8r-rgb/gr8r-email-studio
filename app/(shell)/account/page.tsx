import { AccountPage } from '@/components/pages/account';
export const metadata = { title: 'Account' };
export default async function Page({ searchParams }: { searchParams: Promise<{ upgraded?: string }> }) { return <AccountPage upgraded={!!(await searchParams).upgraded} />; }
