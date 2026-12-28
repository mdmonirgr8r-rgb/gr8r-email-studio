/** Who may do what in a team. The server decides with `mayWrite`, and the pages only read it to leave out what would be refused. */
export const TEAM_ROLES = { owner: 'Owner', admin: 'Admin', editor: 'Editor', approver: 'Approver', reviewer: 'Reviewer' } as const;
export type TeamRole = keyof typeof TEAM_ROLES;
export const TEAM_NOTES: Record<TeamRole, string> = { owner: 'Everything, and can delete the team', admin: 'Everything except deleting the team', editor: 'Makes and changes emails, and asks for a review', approver: 'Reads, comments, approves and sends campaigns', reviewer: 'Reads and comments' };
export const runs = (r: TeamRole) => r === 'owner' || r === 'admin', edits = (r: TeamRole) => runs(r) || r === 'editor', approves = (r: TeamRole) => runs(r) || r === 'approver';
/** Requests that only read or belong to the person: checks, previews, comments, presence, their own test. */
const ALL = /^(auth\/|team(\/|$)|billing\/|keys$|oauth\/|admin\/|email\/(library|apps|comments|presence|decision|render|check|links|export|sample|verify|test\/self|review\/[^/]+)$)/, SEND = /^email\/campaigns\/[^/]+\/(review|send|refresh)$/, RUN = /^(email\/connections(\/[^/]+(\/signin)?)?|sending\/domains)$/;
/** Everything that is not named here is work on emails, and needs an editor. So a new address is closed until somebody thinks about it. */
export function mayWrite(role: TeamRole, method: string, path: string, forever = false): boolean { if (['GET', 'HEAD'].includes(method) || ALL.test(path)) return true; if (runs(role)) return true; if (SEND.test(path)) return approves(role) || (role === 'editor' && !path.endsWith('/send')); if (RUN.test(path) || forever) return false; return edits(role); }
