import Link from 'next/link';
import { I } from '@/components/ui';
export const metadata = { title: 'Page not found' };
export default function NotFound() { return <main className="grid min-h-dvh place-items-center p-6 text-center"><div className="grid justify-items-center"><I n="signpost" size={72} style="layered" /><h1 className="mt-6 text-xl font-semibold tracking-tight">This page does not exist</h1><p className="mt-2 max-w-[40ch] text-sm text-muted">The link may be old, or the page may have moved.</p><div className="mt-6 flex gap-2"><Link href="/" className="btn btn-dark">Go to Overview</Link><Link href="/templates" className="btn btn-line">Browse templates</Link></div></div></main>; }
