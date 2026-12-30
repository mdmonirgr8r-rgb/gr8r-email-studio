import { Pricing } from '@/components/site/parts/money';
import { site } from '@/lib/server/site';
import { PRICES } from '@/lib/plans';
import { PRICING_PAGE } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...PRICING_PAGE, image: 'pricing' });
export default async function Page() { const s = await site().catch(() => null); return <Pricing prices={s?.prices ?? PRICES} selling={s?.selling ?? false} teamSelling={s?.sellingTeam ?? false} year={s?.offer.year ?? 0} />; }
