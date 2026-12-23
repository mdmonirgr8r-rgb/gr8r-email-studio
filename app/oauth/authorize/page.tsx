import Link from 'next/link';
import { currentUser, limits } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { sameRedirect } from '@/lib/server/oauth';
import { Consent } from '@/components/email/consent';
export const metadata = { title: 'Connect an app', robots: { index: false } };
const Box = ({ title, children }: { title: string; children: React.ReactNode }) => <main className="mx-auto grid min-h-dvh max-w-[440px] content-center p-6"><h1 className="text-xl font-semibold tracking-tight">{title}</h1><div className="mt-3 text-sm leading-6">{children}</div></main>;
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams, [c] = /^[\da-f-]{36}$/i.test(p.client_id ?? '') ? await q<{ id: string; name: string; redirect_uris: string[] }>('select id, name, redirect_uris from oauth_clients where id = $1', [p.client_id]) : []; let known = false; try { known = !!c && !!p.redirect_uri && sameRedirect(c.redirect_uris, p.redirect_uri); } catch { /* not an address */ }
  if (!c || !known) return <Box title="This link does not work">The app is not registered here, or its address changed. Start again from the app.</Box>; if (p.response_type !== 'code' || p.code_challenge_method !== 'S256' || !/^[\w-]{43,128}$/.test(p.code_challenge ?? '')) return <Box title="This app cannot connect">It does not use the secure sign in that Gr8r Email Studio needs (PKCE with S256).</Box>;
  const u = await currentUser(); if (!u) return <Box title={`Sign in to connect ${c.name}`}><p>You come back here right after, to confirm the connection.</p><Link className="btn btn-dark mt-5" href={`/signin?next=${encodeURIComponent(`/oauth/authorize?${new URLSearchParams(p as Record<string, string>)}`)}`}>Sign in</Link></Box>; if (!limits(u).api) return <Box title="Part of Pro"><p>Connecting other AI apps to Email Studio is part of Pro.</p><Link className="btn btn-dark mt-5" href="/pro">See Pro</Link></Box>;
  return <Consent client={c.id} name={c.name} account={u.email} redirect={p.redirect_uri!} challenge={p.code_challenge!} state={p.state ?? ''} />;
}
