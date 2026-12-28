import { Legal, legalMeta } from '@/components/site/legal';
export const generateMetadata = legalMeta('creators');
export default function Page() { return <Legal id="creators" />; }
