import { stable } from './effects';
import { allBlocks } from './ops';
import { visible, type BlockOf, type EmailDoc } from './schema';
/** Animations that a mail app plays because they are a GIF. The recipe stays on the image, so it can be changed later. The first picture always says everything, because old Outlook shows no other. */
export type Motion = NonNullable<BlockOf<'image'>['motion']>;
export const MOTIONS: Record<Motion['kind'], [string, string]> = { slides: ['Slideshow', 'Two to six pictures, one after the other'], spin: ['Product spin', 'Photos of one product from all sides, in order'], marquee: ['Marquee', 'One line that moves past'], words: ['Words one by one', 'A sentence that builds up'] };
export const LIMITS = { slides: [2, 6], spin: [3, 24] } as const;
/** Changes with everything that is drawn, and with nothing else. */
export function motionKey(m: Motion): string { const { key: _, ...x } = m, s = stable(x); let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); b = Math.imul(b, 33) ^ s.charCodeAt(i); } return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; }
export const drawn = (b: BlockOf<'image'>) => !b.motion || (!!b.src && b.motion.key === motionKey(b.motion));
/** Images whose GIF is missing or shows an older recipe. */
export const undrawn = (d: EmailDoc) => allBlocks(visible(d)).filter((b): b is BlockOf<'image'> => b.type === 'image' && !drawn(b));
