'use client';
import { Broken } from '@/components/site/broken';
import './globals.css';
/** The frame of all pages failed, so this one brings its own. */
export default function Failed({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) { return <html lang="en"><head><title>This page did not open | Letterplate</title></head><body><Broken code={error.digest} again={reset} /></body></html>; }
