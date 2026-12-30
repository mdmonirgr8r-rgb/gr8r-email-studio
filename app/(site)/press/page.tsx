import { Press } from '@/components/site/parts/company';
import { PRICES } from '@/lib/plans';
import { site } from '@/lib/server/site';
import { COMPANY } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...COMPANY.press, image: 'press' });
export default async function Page() { const s = await site().catch(() => null); return <Press pro={(s?.prices ?? PRICES).pro} />; }
