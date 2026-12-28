import { Legal, legalMeta } from '@/components/site/legal';
export const generateMetadata = legalMeta('privacy');
export default function Page() { return <Legal id="privacy" />; }
