import { Suspense } from 'react';
import { Audience } from '@/components/email/pages/audience';
export const metadata = { title: 'Audience' };
export default function Page() { return <Suspense><Audience /></Suspense>; }
