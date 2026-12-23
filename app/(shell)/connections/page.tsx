import { Suspense } from 'react';
import { Connections } from '@/components/email/pages/connections';
export const metadata = { title: 'Connections' };
export default function Page() { return <Suspense><Connections /></Suspense>; }
