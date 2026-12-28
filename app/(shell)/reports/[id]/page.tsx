import { ReportPage } from '@/components/email/pages/reports';
export const metadata = { title: 'Report', robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <ReportPage id={(await params).id} />; }
