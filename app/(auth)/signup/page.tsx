import { SignInPage } from '@/components/auth/page';
export const metadata = { title: 'Create your account' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) { const { next = '' } = await searchParams; return <SignInPage join next={next} />; }
