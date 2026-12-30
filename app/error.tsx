'use client';
import { useEffect } from 'react';
import { Broken } from '@/components/site/broken';
/** Something on a page failed. The person gets a way on, and the number that finds the entry in the log. */
export default function Failed({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) { useEffect(() => { console.error(error); }, [error]); return <Broken code={error.digest} again={reset} />; }
