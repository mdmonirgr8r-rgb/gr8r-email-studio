import { Legal, legalMeta } from '@/components/site/legal';
export const generateMetadata = legalMeta('terms');
export default function Page() { return <Legal id="terms" />; }
