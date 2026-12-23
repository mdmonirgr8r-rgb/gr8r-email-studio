'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { app, toast } from '@/lib/client/app';
import { edit } from '@/lib/client/email';
import { data, load, type BrandRow } from '@/lib/client/email-data';
import { applyBrand, applyBrandTo } from '@/lib/email/brand';
import { I } from '../ui';
export const Swatches = ({ b }: { b: BrandRow['data'] }) => <span className="flex shrink-0 overflow-hidden rounded-md ring-1 ring-black/10" aria-hidden>{[b.background, b.primary, b.secondary, b.accent].map((c, i) => <span key={i} className="h-5 w-3.5" style={{ background: c }} />)}</span>;
/** Puts a brand kit on the whole email, or on one section when `section` is set. */
export function BrandApply({ section }: { section?: string }) {
  const user = app.use((s) => s.user), l = data.use((s) => s.brands); useEffect(() => { load('brands'); }, [user]);
  if (!user) return <p className="hint">Save your colors, fonts and logo once, then use them in every email. <Link className="font-medium text-accent-deep underline" href="/signin">Sign in</Link></p>;
  if (!l?.length) return l ? <Link className="btn btn-line btn-sm" href="/brand"><I n="palette" size={14} />Create a brand kit</Link> : <p className="hint">Loading</p>;
  return <div className="grid gap-1.5">{l.map((b) => <button key={b.id} className="flex h-9 items-center gap-2 rounded-md border border-line px-2 text-xs hover:border-line-strong" onClick={() => { edit((d) => (section ? applyBrandTo(d, section, b.data) : applyBrand(d, b.data))); toast(`${b.name} applied`); }}><Swatches b={b.data} /><span className="truncate font-medium">{b.name}</span><span className="ml-auto text-muted">Apply</span></button>)}</div>;
}
