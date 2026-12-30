import { Sell } from '@/components/site/parts/money';
import { CREATOR_SHARE, HOLD_DAYS, MIN_PRICE } from '@/lib/market';
import { site } from '@/lib/server/site';
import { SELL_PAGE } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...SELL_PAGE, image: 'sell' });
export default async function Page() { const s = await site().catch(() => null); return <Sell open={!!s?.flags.market} direct={!!s?.flags.creators} buying={!!s?.buying} share={s?.share ?? CREATOR_SHARE} least={s?.least ?? MIN_PRICE} hold={s?.hold ?? HOLD_DAYS} />; }
