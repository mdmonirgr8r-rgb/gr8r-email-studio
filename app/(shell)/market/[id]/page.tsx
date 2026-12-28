import { Item } from '@/components/market/item';
export const metadata = { title: 'Template' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Item id={(await params).id} />; }
