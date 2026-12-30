import { About } from '@/components/site/parts/company';
import { COMPANY } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...COMPANY.about, image: 'about' });
export default function Page() { return <About />; }
