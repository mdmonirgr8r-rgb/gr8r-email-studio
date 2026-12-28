'use client';
import { useState } from 'react';
import { api, fail, toast } from '@/lib/client/app';
import type { Check, CState, License, TState } from '@/lib/market';
import { Avatar } from '../layout/top-bar';
/** What the creator page and the publish dialog both read. */
export interface Me { name: string; about: string; site: string; work: string; picture: string; slug: string | null; state: CState; answer: string; stripeAccount: string | null; stripeOk: boolean }
export interface Mine { id: string; name: string; note: string; category: string; tags: string[]; price: number; license: License; state: TState; ai: boolean; designId: string | null; slug: string | null; views: number; sales: number; version: string | null; people: number; earned: number; last: { id: string; state: 'waiting' | 'checking' | 'review' | 'changes' | 'live' | 'declined'; via: 'app' | 'mcp'; checks: Check[]; reason: string; version: string; versionId: string; note: string; notes: number; sentAt: string | null; decidedAt: string | null } | null }
export interface Desk { creator: Me | null; market: boolean; direct: boolean; templates: Mine[]; share: number; least: number; days: string; buying: boolean; payouts: boolean }
export const desk = () => api<Desk>('market/mine');
/** Cuts a picture to a small square in the browser, so the original never leaves it. */
export async function square(f: File, size: number): Promise<string> { const b = await createImageBitmap(f), s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')!.drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, size, size); return c.toDataURL('image/jpeg', .85); }
/** The page of a creator. Somebody who asks to sell also shows what they made so far. */
export function ProfileForm({ c, apply, onDone }: { c: Me | null; /** The person still has to be accepted. */ apply: boolean; onDone: (state: CState) => void }) {
  const [name, setName] = useState(c?.name ?? ''), [about, setAbout] = useState(c?.about ?? ''), [site, setSite] = useState(c?.site ?? ''), [work, setWork] = useState(c?.work ?? ''), [picture, setPicture] = useState(c?.picture ?? ''), [busy, setBusy] = useState(false), ready = name.trim().length > 1 && (!apply || work.trim().length > 9);
  const pick = async (f?: File) => { if (f) try { setPicture(await square(f, 160)); } catch { toast('This file is not a picture that your browser can read', 'bad'); } };
  return <form className="grid max-w-[520px] grid-cols-1 gap-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { const r = await api<{ state: CState }>('market/creator', 'POST', { name, about, site, work, picture }); toast(r.state === 'applied' ? 'Application sent' : 'Profile saved'); onDone(r.state); } catch (x) { fail(x); } finally { setBusy(false); } }}>
    <div className="flex items-center gap-4"><Avatar name={name || 'C'} src={picture} size={56} /><div className="flex gap-2"><label className="btn btn-line btn-sm cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-accent">{picture ? 'Change picture' : 'Add a picture'}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></label>{picture && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPicture('')}>Remove</button>}</div></div>
    <div><label htmlFor="c-n" className="label">Name people see</label><input id="c-n" className="field" maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} /></div>
    <div><label htmlFor="c-a" className="label">About you</label><textarea id="c-a" rows={3} maxLength={300} className="field" value={about} onChange={(e) => setAbout(e.target.value)} /><p className="hint mt-1">Two or three sentences. Everybody can read them on your page.</p></div>
    <div><label htmlFor="c-s" className="label">Website (optional)</label><input id="c-s" type="url" className="field" placeholder="https://" value={site} onChange={(e) => setSite(e.target.value)} /></div>
    {apply && <div><label htmlFor="c-w" className="label">Designs you made</label><textarea id="c-w" rows={3} maxLength={1000} className="field" placeholder="Links to one or two emails, a portfolio or a shop" value={work} onChange={(e) => setWork(e.target.value)} /><p className="hint mt-1">Only the people who read your application see this.</p></div>}
    <button className="btn btn-dark justify-self-start" disabled={!ready || busy}>{busy ? 'Sending' : apply ? 'Send application' : 'Save profile'}</button></form>;
}
