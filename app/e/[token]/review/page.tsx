import { notFound } from 'next/navigation';
import { Review } from '@/components/email/review';
import { q } from '@/lib/server/db';
export const metadata = { title: 'Review an email', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ token: string }> }) { const { token } = await params, [d] = await q<{ name: string }>('select name from email_designs where share_token = $1 and deleted_at is null', [token]); if (!d) notFound(); return <Review token={token} name={d.name} />; }
