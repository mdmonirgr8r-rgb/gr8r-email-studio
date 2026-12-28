/** Who may do what in the admin area. The server decides with this table, and the pages only read it to leave out what would be refused. */
export const ROLES = { super: 'Super admin', reviewer: 'Reviewer', finance: 'Finance', support: 'Support' } as const;
export type Role = keyof typeof ROLES;
export type Perm = 'overview' | 'people.view' | 'people.edit' | 'templates.view' | 'templates.edit' | 'system.view' | 'system.edit' | 'admins.edit' | 'audit.view';
const MAY: Record<Role, readonly Perm[]> = {
  super: ['overview', 'people.view', 'people.edit', 'templates.view', 'templates.edit', 'system.view', 'system.edit', 'admins.edit', 'audit.view'],
  reviewer: ['overview', 'templates.view', 'templates.edit'], finance: ['overview', 'people.view'], support: ['overview', 'people.view', 'people.edit', 'system.view'],
};
export const may = (r: Role, p: Perm) => MAY[r].includes(p);
export const ROLE_NOTES: Record<Role, string> = { super: 'Everything, including roles and the audit log', reviewer: 'Templates', finance: 'Reads accounts and plans', support: 'Accounts, and the state of the system' };
/** Switches for the whole site, with the value they have until somebody changes them. */
export const FLAGS = { signups: { name: 'New accounts', note: 'People can sign up', on: true }, editor: { name: 'New editor for everyone', note: 'Desktop and phone side by side. Each person can still switch back', on: false }, sample: { name: 'Demo data', note: 'Offer the sample workspace', on: true } } as const;
export type Flag = keyof typeof FLAGS;
