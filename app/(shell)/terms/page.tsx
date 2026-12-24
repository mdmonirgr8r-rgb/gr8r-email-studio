import { Legal } from '@/components/pages/info';
export const metadata = { title: 'Terms', robots: { index: false } };
export default function Page() { return <Legal title="Terms of service" heads={['Who we are', 'Your account', 'What you may send', 'Your content', 'Templates and licenses', 'Payment and cancellation', 'Liability', 'Changes to these terms', 'Law and disputes']} />; }
