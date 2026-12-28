/** Words and rules of the marketplace that both the pages and the server read. */
/** Creators keep 80 percent, and a paid template costs at least $9. Staff can change both in the admin area. */
export const CREATOR_SHARE = .8, MIN_PRICE = 900, PER_DAY = 5;
export const STATES = { draft: 'Draft', checking: 'Checking', review: 'In review', changes: 'Changes needed', live: 'Live', retired: 'Retired' } as const;
export type TState = keyof typeof STATES;
export const LICENSES = { standard: { name: 'Standard', note: 'Use it for your own brand and for the emails of your clients. Selling the design itself is not included.' }, extended: { name: 'Extended', note: 'Like Standard, and it can be part of a product that you sell, such as a course or a client kit.' } } as const;
export type License = keyof typeof LICENSES;
export const BUMPS = { patch: ['Patch', 'Small repairs that nobody has to look at'], minor: ['Minor', 'Something new, and everything from before still works'], major: ['Major', 'A new design, or sections that moved or went'] } as const;
export type Bump = keyof typeof BUMPS;
export type V = { major: number; minor: number; patch: number };
export const vName = (v: V) => `${v.major}.${v.minor}.${v.patch}`;
export const nextV = (v: V | null, b: Bump): V => (!v ? { major: 1, minor: 0, patch: 0 } : b === 'major' ? { major: v.major + 1, minor: 0, patch: 0 } : b === 'minor' ? { ...v, minor: v.minor + 1, patch: 0 } : { ...v, patch: v.patch + 1 });
export const REPORTS = { copy: 'It copies somebody else', broken: 'It does not work', offensive: 'It is offensive or misleading', other: 'Something else' } as const;
export interface Check { id: string; name: string; ok: boolean; text: string; node?: string }
export const money = (cents: number) => (cents ? `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}` : 'Free');
/** What the person who made it gets from one sale. */
export const shareOf = (cents: number, share: number = CREATOR_SHARE) => Math.floor(cents * share);
export interface Offer { id: string; name: string; note: string; category: string; tags: string[]; price: number; license: License; state: TState; ai: boolean; version: string; versionId: string; creator: string; updatedAt: string; stars: number | null; ratings: number }
