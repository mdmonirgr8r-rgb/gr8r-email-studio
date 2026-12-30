import { Hub } from '@/components/site/parts/hub';
import { FEATURES_PAGE } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...FEATURES_PAGE, image: 'features' });
export default function Page() { return <Hub />; }
