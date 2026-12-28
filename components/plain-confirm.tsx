'use client';
import { useState } from 'react';
import { Note } from './plain';
/** The person presses once more here, because mail scanners open every link by themselves. */
export function Confirm({ token, code, done }: { token: string; code: string; done: string }) {
  const [state, setState] = useState<'' | 'busy' | 'done' | 'bad'>(''); if (state === 'done') return <Note title="Thank you">{done}</Note>; if (state === 'bad') return <Note title="This link was used already">If you pressed it before, you are on the list. If not, sign up again.</Note>;
  return <section className="w-full max-w-[440px] rounded-lg border border-line bg-canvas p-7"><h1 className="text-xl font-semibold tracking-tight">One last step</h1><p className="mt-3 text-sm">Press the button, and you are on the list.</p><button className="btn btn-dark mt-5" disabled={state === 'busy'} onClick={async () => { setState('busy'); const r = await fetch(`/api/f/${token}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ yes: code }) }).catch(() => null); setState(r?.ok ? 'done' : 'bad'); }}>{state === 'busy' ? 'One moment' : 'Confirm my address'}</button></section>;
}
