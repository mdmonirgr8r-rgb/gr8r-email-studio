import { useEffect } from 'react';
import { createStore } from './store';
/** The email beside the account forms. A form says which of its layers lie in place and whether it is on its way. Where no email stands beside the form, as in the dialog, nothing reads this. */
export const letter = createStore({ /** What each floating layer stands for, from the bottom up. */ names: [] as readonly string[], /** The layers in place, from 1 to 4, as a text so that equal lists are equal. */ down: '', go: false, /** The line under the email. */ line: '', /** The address typed last, so nobody types it twice on the way to a new password. */ mail: '' });
/** Lays a layer down for each answer that is ready. */
export function useLayers(names: readonly string[], ready: readonly boolean[], line: string) {
  const down = ready.map((on, i) => (on ? i + 1 : 0)).filter(Boolean).join(), key = names.join('|');
  useEffect(() => { letter.set({ names: key.split('|'), down, line }); }, [key, down, line]); useEffect(() => () => letter.set({ names: [], down: '' }), []);
}
/** Looks like an address. The server has the last word. */
export const mailish = (v: string) => /^\S+@\S+\.\S{2,}$/.test(v.trim());
/** Seals the email and waits until it is closed, where it can be seen. */
export async function seal(line: string) { const shut = letter.get().go; letter.set({ go: true, line }); if (!shut && matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches) await new Promise((r) => setTimeout(r, 1700)); }
