'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useSignedIn } from './menu';
/** Pays for Pro. While Pro is not on sale it says so, and no button pretends otherwise. */
export function BuyPro({ selling, year = 0, className = 'btn btn-dark !h-11 !px-5 !text-[15px]' }: { selling: boolean; /** What a whole year costs. 0 when it is not offered. */ year?: number; className?: string }) {
  const on = useSignedIn(), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  if (!selling) return <><button className={className} disabled aria-describedby="buy-why">Get Pro</button><p id="buy-why" className="mt-3 max-w-[36ch] text-sm text-muted">Pro opens when our terms are final. Until then everything in Free is yours to use.</p></>;
  if (!on) return <Link href="/signin?next=/pricing" className={className}>Get Pro</Link>;
  const pay = async (every: string) => { setBusy(true); setBad(''); try { const r = await fetch(`/api/billing/checkout${every}`, { method: 'POST' }), d = await r.json(); if (!r.ok) throw new Error(d.error); location.href = d.url; } catch (e) { setBad((e as Error).message); setBusy(false); } };
  return <><button className={className} disabled={busy} onClick={() => void pay('')}>{busy ? 'Opening the payment page' : 'Get Pro'}</button>{year > 0 && <button className="btn btn-ghost !h-11 !px-4 !text-[15px]" disabled={busy} onClick={() => void pay('?every=year')}>Pay ${year} a year</button>}{bad && <p role="alert" className="mt-3 text-sm text-bad">{bad}</p>}</>;
}
