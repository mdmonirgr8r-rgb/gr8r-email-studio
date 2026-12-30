'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useSignedIn } from './menu';
/** Pays for Pro. While Pro is not on sale the button leads to a question instead, so it always does what it says. */
export function BuyPro({ selling, year = 0, className = 'btn btn-dark' }: { selling: boolean; /** What a whole year costs. 0 when it is not offered. */ year?: number; className?: string }) {
  const on = useSignedIn(), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  if (!selling) return <Link href="/contact?topic=plan" className={className}>Ask about Pro</Link>;
  if (!on) return <Link href="/signin?next=/pricing" className={className}>Get Pro</Link>;
  const pay = async (every: string) => { setBusy(true); setBad(''); try { const r = await fetch(`/api/billing/checkout${every}`, { method: 'POST' }), d = await r.json(); if (!r.ok) throw new Error(d.error); location.href = d.url; } catch (e) { setBad((e as Error).message); setBusy(false); } };
  return <><button className={className} disabled={busy} onClick={() => void pay('')}>{busy ? 'Opening the payment page' : 'Get Pro'}</button>{year > 0 && <button className="btn btn-ghost" disabled={busy} onClick={() => void pay('?every=year')}>Pay ${year} a year</button>}{bad && <p role="alert" className="mt-3 text-sm text-bad">{bad}</p>}</>;
}
