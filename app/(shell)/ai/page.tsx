import { AiStudio } from '@/components/email/pages/ai-studio';
export const metadata = { title: 'AI Studio' };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) { return <AiStudio tab={(await searchParams).tab === 'claude' ? 'claude' : 'built'} />; }
