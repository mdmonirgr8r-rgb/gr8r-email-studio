/** Single source for plan limits. The server enforces these; the UI only reads them. */
export const LIMITS = { free: { api: false, sharing: false }, pro: { api: true, sharing: true } } as const;
export type Plan = keyof typeof LIMITS;
/** What a plan costs a month, in dollars. These are the proposals of the product plan. Staff set the real ones in the admin area, and nothing is charged before the sale is switched on. */
export interface Prices { pro: number; team: number; /** The least number of people in a team plan. */ seats: number; /** Pro for a whole year. 0 means that it is not offered. */ year: number; /** 1,000 more emails, and 100 more jobs of the assistant. 0 means that they are not offered. */ mail: number; jobs: number }
export const PRICES: Prices = { pro: 19, team: 15, seats: 3, year: 0, mail: 0, jobs: 0 };
/** What somebody can buy on top of Pro, for the month they are in. */
export const PACK = { mail: { size: 1000, name: 'emails' }, jobs: { size: 100, name: 'jobs of the assistant' } } as const;
export type PackKind = keyof typeof PACK;
/** Email Studio limits. Checked on the server when a template is opened, a file is exported or a campaign is sent. */
export interface EmailLimits { premium: boolean; formats: readonly string[]; kits: number; blocks: number; advanced: boolean; campaigns: boolean; storage: number; /** Jobs of the built in assistant in a month. */ ai: number; /** Emails that our own sending takes in a month. */ sends: number }
export const EMAIL_LIMITS: Record<Plan, EmailLimits> = {
  free: { premium: false, formats: ['html', 'text', 'json'], kits: 1, blocks: 20, advanced: false, campaigns: false, storage: 50e6, ai: 20, sends: 0 },
  pro: { premium: true, formats: ['html', 'text', 'json', 'mjml', 'zip', 'figma', 'tokens', 'framer'], kits: 50, blocks: 500, advanced: true, campaigns: true, storage: 1e9, ai: 300, sends: 10_000 },
};
/** The numbers that staff can change, with their names. */
export const COUNTS = { kits: 'Brand kits', blocks: 'Saved blocks', storage: 'Megabytes for pictures', ai: 'Jobs of the assistant a month', sends: 'Emails to an own audience a month' } as const;
export type Count = keyof typeof COUNTS;
export type LimitChanges = Partial<Record<Plan, Partial<Record<Count, number>>>>;
const PLAIN = { free: { ...EMAIL_LIMITS.free }, pro: { ...EMAIL_LIMITS.pro } };
/** Puts the numbers of the admin area in place. The server does it when it reads the settings, and the browser when it gets them. */
export function applyLimits(c: LimitChanges = {}) { for (const p of ['free', 'pro'] as const) for (const k of Object.keys(COUNTS) as Count[]) EMAIL_LIMITS[p][k] = c[p]?.[k] ?? PLAIN[p][k]; }
/** What Pro adds, in words, with the numbers that count right now. */
export const proFeatures = (all: number, free: number) => [
  [`All ${all} templates`, `Free accounts use ${free} of them.`], ['Campaigns', 'Review, approve and send to your own audience, or through a platform you connect, with results.'], ['Every export', 'MJML, ZIP with images, Figma, design tokens and Framer.'],
  [`${EMAIL_LIMITS.pro.kits} brand kits`, `One for each client. Free accounts have ${EMAIL_LIMITS.free.kits === 1 ? 'one' : EMAIL_LIMITS.free.kits}.`], ['Advanced blocks', `Product grids, countdowns, custom MJML and ${EMAIL_LIMITS.pro.blocks} saved blocks.`], ['MCP server', 'Let Claude, ChatGPT and other AI apps work on your emails.'],
] as const;
