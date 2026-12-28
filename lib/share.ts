/** Who may do what with a shared email. The server decides; the pages read the same words. */
export const RIGHTS = { view: 'can view', comment: 'can comment', edit: 'can edit' } as const;
export type Right = keyof typeof RIGHTS;
export type Rank = Right | 'owner';
const ORDER: Rank[] = ['view', 'comment', 'edit', 'owner'];
export const reaches = (has: Rank, need: Rank) => ORDER.indexOf(has) >= ORDER.indexOf(need);
export const higher = (a: Rank, b: Rank): Rank => (reaches(a, b) ? a : b);
/** Days after which a link can end. */
export const ENDS = [[1, '1 day'], [7, '7 days'], [30, '30 days'], [90, '90 days']] as const;
export interface Person { id: string; email: string; name: string | null; role: Right; joined: boolean }
export interface Ask { id: string; name: string; email: string; role: Right; note: string; createdAt: string }
/** Everything the Share dialog shows. */
export interface ShareState { on: boolean; token: string | null; mode: 'view' | 'comment'; pass: boolean; endsAt: string | null; copy: boolean; owner: { name: string; email: string; me: boolean }; team: { name: string; people: number } | null; people: Person[]; asks: Ask[]; /** Only the owner, or the editors of the team it belongs to. */ manage: boolean; /** Invitations go out by email. Without it the person copies the link. */ mail: boolean }
