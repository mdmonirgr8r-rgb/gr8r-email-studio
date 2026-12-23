import { Suspense } from 'react';
import { Connections } from '@/components/email/pages/connections';
export const metadata = { title: 'Integrations' };
export default function Page() { return <Suspense><Connections /></Suspense>; }
