import { Closing, FeatureList, Head } from '@/components/site/pages';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'Features', path: '/features', image: 'features', description: 'A visual editor with real columns, brand kits from your website, previews of Gmail, Apple Mail and Outlook, clean HTML and campaigns that a person approves.' });
export default function Page() { return <><Head title="From a blank page to the inbox" lead="Design it, check it, and hand it over. Every step is on this page with a picture of the real thing." /><FeatureList /><Closing /></>; }
