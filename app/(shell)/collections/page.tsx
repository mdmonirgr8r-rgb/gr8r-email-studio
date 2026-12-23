import { Collections } from '@/components/email/pages/collections';
export const metadata = { title: 'Email collections' };
export default async function Page({ searchParams }: { searchParams: Promise<{ name?: string }> }) { const n = (await searchParams).name ?? ''; return <Collections key={n} name={n} />; }
