import { Legal, legalMeta } from '@/components/site/legal';
export const generateMetadata = legalMeta('cookies');
export default function Page() { return <Legal id="cookies" />; }
