/** Who may do what in the admin area. The server decides with this table, and the pages only read it to leave out what would be refused. */
export const ROLES = { super: 'Super admin', admin: 'Admin', reviewer: 'Reviewer', finance: 'Finance', support: 'Support' } as const;
export type Role = keyof typeof ROLES;
export type Perm = 'overview' | 'people.view' | 'people.edit' | 'templates.view' | 'templates.edit' | 'support.edit' | 'content.edit' | 'plans.edit' | 'usage.view' | 'system.view' | 'system.edit' | 'admins.edit' | 'audit.view' | 'market.edit' | 'money.view' | 'refund' | 'money.edit';
const MAY: Record<Role, readonly Perm[]> = {
  super: ['overview', 'people.view', 'people.edit', 'templates.view', 'templates.edit', 'support.edit', 'content.edit', 'plans.edit', 'usage.view', 'system.view', 'system.edit', 'admins.edit', 'audit.view', 'market.edit', 'money.view', 'refund', 'money.edit'],
  /* Runs the daily business. Staff, prices, limits, switches and payouts stay with a super admin. */
  admin: ['overview', 'people.view', 'people.edit', 'templates.view', 'templates.edit', 'support.edit', 'content.edit', 'usage.view', 'system.view', 'market.edit', 'money.view', 'refund'],
  reviewer: ['overview', 'templates.view', 'templates.edit', 'market.edit'], finance: ['overview', 'people.view', 'money.view', 'refund', 'money.edit'], support: ['overview', 'people.view', 'support.edit', 'system.view'],
};
export const may = (r: Role, p: Perm) => MAY[r].includes(p);
export const ROLE_NOTES: Record<Role, string> = { super: 'Everything, including staff, prices, limits, switches and the audit log. Two people at most', admin: 'Accounts, templates, support, refunds and the texts of the website', reviewer: 'Templates, submissions, creators and reports', finance: 'Payments, refunds and payouts', support: 'Messages, accounts and new sign in codes' };
/** No more than two people can hold the highest role. */
export const MAX_SUPER = 2;
/** Switches for the whole site, with the value they have until somebody changes them. */
export const FLAGS = { mailing: { name: 'Sending with Gr8r', note: 'People send to their own audience. It also needs a mail service', on: true }, signups: { name: 'New accounts', note: 'People can sign up', on: true }, editor: { name: 'New editor for everyone', note: 'Desktop and phone side by side. Each person can still switch back', on: false }, creators: { name: 'Open submissions', note: 'Anyone can offer templates. Off means only creators you invite', on: false }, sample: { name: 'Demo data', note: 'Offer the sample workspace', on: true }, assistant: { name: 'Built in assistant', note: 'Works without a key of the person. It also needs AI_PROVIDER, AI_KEY and AI_MODEL', on: true }, sales: { name: 'Sell Pro', note: 'The button to pay for Pro. It also needs final legal texts and a payment account', on: false }, market: { name: 'Marketplace', note: 'Links to templates of creators and to selling', on: false }, buying: { name: 'Paid templates', note: 'People can buy templates of creators. It also needs final legal texts and a payment account', on: false } } as const;
export type Flag = keyof typeof FLAGS;
