import { Legal, legalMeta } from '@/components/site/legal';
export const generateMetadata = legalMeta('refunds');
export default function Page() { return <Legal id="refunds" />; }
