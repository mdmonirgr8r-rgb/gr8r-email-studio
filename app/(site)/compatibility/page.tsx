import { Support } from '@/components/site/parts/learn';
import { LEARN } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...LEARN.apps, image: 'compatibility' });
export default function Page() { return <Support />; }
