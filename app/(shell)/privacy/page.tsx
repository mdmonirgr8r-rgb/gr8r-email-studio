import { Legal } from '@/components/pages/info';
export const metadata = { title: 'Privacy', robots: { index: false } };
export default function Page() { return <Legal title="Privacy policy" heads={['Who is responsible', 'What we store', 'Why we store it', 'Companies that process data for us', 'How long we keep it', 'Cookies and browser storage', 'Your rights', 'How to reach us']} />; }
