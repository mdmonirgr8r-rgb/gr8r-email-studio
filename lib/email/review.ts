import type { Block, Section } from './schema';
/** Customer reviews side by side, one to three. Each is a column of ordinary blocks, so a part can be deleted. */
export const STARS = /\/email\/art\/stars(?:-([1-4]))?\.png$/, PERSON = '/email/art/person.png';
export const starsSrc = (n: number) => `/email/art/stars${n < 5 ? `-${n}` : ''}.png`;
export const starsAlt = (n: number) => `${n} out of 5 stars`;
/** The rating of a star picture, or 0 for any other picture. */
export const starsOf = (src: string) => { const m = STARS.exec(src); return m ? +(m[1] ?? 5) : 0; };
export const isStars = (b: Block) => b.type === 'image' && starsOf(b.src) > 0;
export const reviewsOf = (s: Section) => (s.part === 'reviews' && s.cols.length < 4 ? s.cols.length : 0);
