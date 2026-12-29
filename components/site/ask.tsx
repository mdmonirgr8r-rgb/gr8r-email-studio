'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ASKED } from '@/lib/client/asked';
import { I } from '../ui';
const IDEAS = [['A launch', 'Announce a desk lamp with one moving part. Say who it is for, and the date it is out.'], ['A monthly letter', 'A monthly newsletter with one main story and three short ones.'], ['An invitation', 'Invite people to an evening event. Date, place, two speakers, one reply button.']] as const;
/** The first sentence of an email, typed on the website. The assistant in the app has it ready, also after signing in. */
export function Ask() {
  const [text, setText] = useState(''), router = useRouter();
  return <form className="mt-auto flex flex-1 flex-col px-6 pb-7 sm:px-8 sm:pb-8" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; try { sessionStorage.setItem(ASKED, text.trim()); } catch { /* A browser without storage opens the assistant empty. */ } router.push('/ai'); }}><label htmlFor="ask" className="label">What should the email do?</label><textarea id="ask" rows={4} maxLength={6000} required value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell our customers that the autumn lamp is here" className="field min-h-[118px] flex-1 resize-none !rounded-xl !p-4 !text-[17px] leading-7" />
    <div role="group" aria-label="Examples" className="mt-3 flex flex-wrap gap-2">{IDEAS.map(([l, t]) => <button key={l} type="button" onClick={() => setText(t)} className="h-9 rounded-md bg-subtle px-3 text-sm text-soft hover:text-ink">{l}</button>)}</div><button className="btn btn-dark mt-5 !h-11 self-start !px-5 !text-[15px]"><I n="ai-sparkle" size={16} />Hand it to the assistant</button></form>;
}
