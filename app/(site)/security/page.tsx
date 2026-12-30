import { Security } from '@/components/site/parts/company';
import { COMPANY } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...COMPANY.security, image: 'security' });
export default function Page() { return <Security />; }
