'use client';
import type { Contact, Health, Segment, SendDomain, SignupForm } from '@/lib/audience';
import { api, app } from './app';
import { createStore } from './store';
export interface Overview { counts: Record<string, number>; tags: { tag: string; n: number }[]; segments: Segment[]; forms: SignupForm[]; grown: number; confirm: boolean }
export interface People { people: Contact[]; found: number }
export interface Sending { on: boolean; clock: boolean; domains: SendDomain[]; health: Health; best: { day: number; hour: number; clicks: number } | null }
/** The audience and the state of our own sending, shared by the audience, delivery and campaign pages. */
export const crowd = createStore({ who: '', all: null as Overview | null, sending: null as Sending | null, bad: '' });
const mine = () => { const id = app.get().user?.id ?? ''; if (crowd.get().who !== id) crowd.set({ who: id, all: null, sending: null, bad: '' }); return id; };
export async function loadCrowd() { const id = mine(); if (!id) return; try { const all = await api<Overview>('audience/overview'); if (mine() === id) crowd.set({ all, bad: '' }); } catch (e) { crowd.set({ bad: (e as Error).message }); } }
export async function loadSending() { const id = mine(); if (!id) return; try { const sending = await api<Sending>('sending/state'); if (mine() === id) crowd.set({ sending }); } catch { /* Pages work without it, and offer the connected platforms. */ } }
