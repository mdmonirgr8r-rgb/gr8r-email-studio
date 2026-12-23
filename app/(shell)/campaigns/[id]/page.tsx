import { CampaignPage } from '@/components/email/pages/campaign';
export const metadata = { title: 'Campaign' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <CampaignPage id={(await params).id} />; }
