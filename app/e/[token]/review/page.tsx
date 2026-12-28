import { permanentRedirect } from 'next/navigation';
/** Review links from before lead to the page that does both now. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) { permanentRedirect(`/v/${encodeURIComponent((await params).token)}`); }
