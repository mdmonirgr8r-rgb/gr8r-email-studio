'use client';
import { useEffect, useRef } from 'react';
import { createStore } from '@/lib/client/store';
import { Modal } from './ui';
/** A question that has to be answered before something is lost. It takes the place of the box that the browser draws. */
interface Question { title: string; text?: string; /** The words on the button that does it. */ action: string; /** It cannot be taken back, so the button is red. */ bad?: boolean; no?: string }
const asked = createStore({ q: null as Question | null, answer: null as ((yes: boolean) => void) | null });
export const sure = (q: Question) => new Promise<boolean>((ok) => { asked.get().answer?.(false); asked.set({ q, answer: ok }); });
export function Confirm() {
  const q = asked.use((s) => s.q), no = useRef<HTMLButtonElement>(null), done = (yes: boolean) => { const f = asked.get().answer; asked.set({ q: null, answer: null }); f?.(yes); };
  useEffect(() => { if (q) requestAnimationFrame(() => no.current?.focus()); }, [q]);
  return <Modal open={!!q} onClose={() => done(false)} title={q?.title ?? ''}>{q && <>{q.text && <p className="max-w-[52ch] text-sm leading-6 whitespace-pre-line text-soft">{q.text}</p>}<div className="mt-5 flex justify-end gap-2"><button ref={no} type="button" className="btn btn-line" onClick={() => done(false)}>{q.no ?? 'Cancel'}</button><button type="button" className={`btn ${q.bad ? 'btn-danger' : 'btn-dark'}`} onClick={() => done(true)}>{q.action}</button></div></>}</Modal>;
}
