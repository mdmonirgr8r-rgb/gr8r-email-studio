'use client';
import { useEffect, useMemo } from 'react';
import { fontOf, fontUrl } from '@/lib/email/fonts';
import { layerUrl } from '@/lib/email/effects';
import { fxPng } from '@/lib/email/fx-image';
import type { EmailDoc } from '@/lib/email/schema';
const made = new Map<string, string>();
/** Noise, textures and shaders drawn here, with the code the server uses for the email. Pulling a slider asks the server for nothing. */
export function layerData(q: string): string {
  if (typeof window === 'undefined') return layerUrl(q); const has = made.get(q); if (has) return has;
  const b = fxPng(q); if (!b) return layerUrl(q); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); const u = `data:image/png;base64,${btoa(s)}`; if (made.size > 80) made.delete(made.keys().next().value!); made.set(q, u); return u;
}
const asked = new Set<string>();
/** Fonts that this site does not carry come from Google, the same way the finished email loads them. */
export function needFont(id: string) { if (!id.startsWith('g:') || asked.has(id)) return; asked.add(id); const l = document.createElement('link'); l.rel = 'stylesheet'; l.crossOrigin = 'anonymous'; l.href = fontUrl(id); l.dataset.font = fontOf(id).name; document.head.append(l); }
export function useFonts(doc: EmailDoc) { const l = useMemo(() => [...new Set(JSON.stringify([doc.theme.heading, doc.theme.body, doc.sections]).match(/"g:[A-Za-z0-9 ]+:(?:sans|serif|mono)"/g) ?? [])].join(), [doc]); useEffect(() => { for (const f of l ? l.split(',') : []) needFont(f.slice(1, -1)); }, [l]); }
