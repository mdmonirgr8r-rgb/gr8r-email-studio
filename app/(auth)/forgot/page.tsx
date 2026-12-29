import { ForgotPage } from '@/components/auth/page';
export const metadata = { title: 'Forgot your password' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) { const { next = '' } = await searchParams; return <ForgotPage next={next} />; }
