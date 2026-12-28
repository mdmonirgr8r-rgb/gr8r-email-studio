import { Legal, legalMeta } from '@/components/site/legal';
export const generateMetadata = legalMeta('license');
export default function Page() { return <Legal id="license" />; }
