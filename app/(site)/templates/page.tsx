import { AllTemplates } from '@/components/site/parts/library';
import { offers } from '@/lib/server/market';
import { site } from '@/lib/server/site';
import { TEMPLATES_PAGE } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...TEMPLATES_PAGE, image: 'templates' });
export default async function Page() { const s = await site().catch(() => null); return <AllTemplates hidden={s?.hidden ?? []} made={s?.flags.market ? await offers('', 12) : []} />; }
