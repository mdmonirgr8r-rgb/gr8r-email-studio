import { notFound } from 'next/navigation';
import { AdminApp } from '@/components/admin/app';
import { door } from '@/lib/server/admin';
import { storageMode } from '@/lib/server/db';
export const metadata = { title: 'Admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
/** For everyone without a role this address does not exist. */
export default async function Page({ params }: { params: Promise<{ page?: string[] }> }) { if (storageMode() === 'missing') notFound(); const d = await door().catch(() => null), p = (await params).page ?? []; if (!d || p.length > 1 || (p[0] && !['people', 'templates', 'market', 'money', 'system', 'admins', 'audit'].includes(p[0]))) notFound(); return <AdminApp first={d} page={p[0] ?? 'overview'} />; }
