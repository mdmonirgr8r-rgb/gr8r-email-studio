'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ASKED } from '@/lib/client/asked';
import { I } from '../ui';
import { Stroke } from './edge';
const IDEAS = [['A launch', 'Announce a desk lamp with one moving part. Say who it is for, and the date it is out.'], ['A monthly letter', 'A monthly newsletter with one main story and three short ones.'], ['An invitation', 'Invite people to an evening event. Date, place, two speakers, one reply button.']] as const;
/** The first sentence of an email, typed on the website. The assistant in the app has it ready, also after signing in. */
export function Ask() {
  const [text, setText] = useState(''), router = useRouter();
  return <form className="edge ask p-5 sm:p-7" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; try { sessionStorage.setItem(ASKED, text.trim()); } catch { /* A browser without storage opens the assistant empty. */ } router.push('/ai'); }}><Stroke /><label htmlFor="ask" className="text-[15px] text-muted">What should the email do?</label><textarea id="ask" rows={3} maxLength={6000} required value={text} onChange={(e) => setText(e.target.value)} placeholder="Tell our customers that the autumn lamp is here" className="mt-2 block w-full resize-none bg-transparent text-xl leading-8 tracking-[-0.015em] placeholder:text-faint focus:outline-none sm:text-2xl sm:leading-9" />
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4"><div role="group" aria-label="Examples" className="flex flex-wrap gap-2">{IDEAS.map(([l, t]) => <button key={l} type="button" onClick={() => setText(t)} className="h-9 rounded-[9px] border border-line px-3 text-sm text-soft hover:border-line-strong hover:text-ink">{l}</button>)}</div><button className="btn btn-dark ml-auto !h-10 !px-4 !text-[15px]"><I n="ai-sparkle" size={16} />Hand it to the assistant</button></div></form>;
}
