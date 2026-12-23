import { Editor } from '@/components/email/editor';
export const metadata = { title: 'Email editor' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Editor id={(await params).id} />; }
