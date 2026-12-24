import { report } from './compat';
import type { EmailDoc } from './schema';
/** The three mail apps that most people read with, and what each one does with one layer or with the whole email. It reads the same list as the checklist and the export. */
export const APPS = [['gmail', 'Gmail'], ['apple', 'Apple Mail'], ['outlook', 'Outlook']] as const;
export type AppId = (typeof APPS)[number][0];
export interface Works { id: AppId; name: string; ok: boolean; lines: { what: string; note: string }[] }
/** The notes name the apps that differ. "Apple Mail shows it" means that the other two do not. */
export function appsIn(note: string): AppId[] {
  if (/^Apple Mail/.test(note)) return ['gmail', 'outlook'];
  const l: AppId[] = [...(/Gmail/.test(note) ? ['gmail' as const] : []), ...(/Outlook/.test(note) ? ['outlook' as const] : [])]; return l.length ? l : ['gmail', 'apple', 'outlook'];
}
export function worksIn(d: EmailDoc, only?: string): Works[] {
  const l = report(d, only).filter((x) => x.fate !== 'everywhere' && x.fate !== 'picture');
  return APPS.map(([id, name]) => { const m = new Map<string, { what: string; note: string }>(); for (const x of l) if (x.fate !== 'most' || appsIn(x.note).includes(id)) m.set(x.what + x.note, { what: x.what, note: x.note }); return { id, name, ok: !m.size, lines: [...m.values()] }; });
}
