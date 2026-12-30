import { RulesPage } from '@/components/site/parts/money';
import { site } from '@/lib/server/site';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'Rules for creators', path: '/sell/rules', image: 'sell', description: 'What every template is checked for before it goes live in the Letterplate marketplace, and what the money rules are.' });
export default async function Page() { const s = await site().catch(() => null); return <RulesPage share={s?.share} least={s?.least} hold={s?.hold} />; }
