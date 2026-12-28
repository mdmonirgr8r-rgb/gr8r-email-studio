import { SignInPage } from '@/components/auth/page';
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; why?: string }> }) { const { next = '', why = '' } = await searchParams; return <SignInPage next={next} why={why} />; }
