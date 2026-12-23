import { Suspense } from 'react';
import { Connections } from '@/components/email/pages/connections';
export const metadata = { title: 'Delivery settings' };
export default function Page() { return <Suspense><Connections part="delivery" /></Suspense>; }
