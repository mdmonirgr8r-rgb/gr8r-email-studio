'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { app, boot } from '@/lib/client/app';
import { SignInBox } from '../auth/box';
import { Segmented, Toasts } from '../ui';
import { MailFrame, OfferCard } from './parts';
import { desk, ProfileForm, type Desk } from './profile';
import type { Offer } from '@/lib/market';
/** The real email in a closed frame, on the page of a template that everybody can open. */
export function OfferLook({ id, name }: { id: string; name: string }) {
  const [view, setView] = useState<'d' | 'm'>('d'); return <div className="min-w-0"><Segmented label="Screen size" className="mb-4" value={view} options={[['d', 'Desktop'], ['m', 'Phone']]} onChange={setView} /><div className="flex justify-center overflow-hidden rounded-[6px] bg-raised p-3 sm:p-9"><MailFrame path={`market/preview?id=${id}`} title={`${name}, ${view === 'd' ? 'on a desktop' : 'on a phone'}`} width={view === 'd' ? 700 : 375} height={760} className="rounded-lg shadow-[0_0_0_1px_rgb(255_255_255/.1)]" /></div></div>;
}
export const OfferGrid = ({ list }: { list: Offer[] }) => <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">{list.map((t) => <li key={t.id}><OfferCard t={t} href={t.slug ? `/templates/${t.slug}` : undefined} /></li>)}</ul>;
/** Asks to sell, on the public page. Signing in happens right here, so the form is never lost behind a door. */
export function SellForm() {
  const ready = app.use((s) => s.ready), user = app.use((s) => s.user), [d, setD] = useState<Desk | null>(null), [bad, setBad] = useState(''), get = () => desk().then(setD, (e) => setBad((e as Error).message)); useEffect(() => { void boot(); }, []); useEffect(() => { if (user) void get(); }, [user]);
  const at = d?.creator?.state, open = <Link className="btn btn-dark !h-11 !px-5 !text-[15px]" href="/creator">Open your creator page</Link>;
  return <>{!ready ? <p role="status" className="text-muted">Loading</p> : !user ? <div className="max-w-[420px]"><p className="mb-5 text-soft">You need an account first. It is free, and there is no password to remember.</p><SignInBox next="/sell#apply" onDone={() => { void boot(); }} /></div> : bad ? <p role="alert">{bad}</p> : !d ? <p role="status" className="text-muted">Loading</p> : at === 'active' ? <><p className="mb-5 text-soft">You sell as {d.creator!.name} already.</p>{open}</> : at === 'applied' ? <><p className="mb-5 text-soft">We have your application. A person reads it, and the answer comes in the app.</p>{open}</> : at === 'refused' || at === 'closed' || at === 'invited' ? open : <ProfileForm c={null} apply={!d.direct} onDone={() => void get()} />}<Toasts /></>;
}
