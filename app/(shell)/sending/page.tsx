import { Suspense } from 'react';
import { Connections } from '@/components/email/pages/connections';
export const metadata = { title: 'Sending platforms' };
export default function Page() { return <Suspense><Connections part="send" /></Suspense>; }
