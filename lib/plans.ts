/** Single source for plan limits. The server enforces these; the UI only reads them. */
export const LIMITS = { free: { api: false, sharing: false }, pro: { api: true, sharing: true } } as const;
export type Plan = keyof typeof LIMITS;
export const PRO_PRICE = 12;
export const PRO_FEATURES = [
  ['All 50 templates', 'Free accounts use 30 of them.'], ['Campaigns', 'Review, approve, schedule and send through your own platform, with results.'], ['Every export', 'MJML, ZIP with images, Figma, design tokens and Framer.'],
  ['50 brand kits', 'One for each client. Free accounts have one.'], ['Advanced blocks', 'Product grids, countdowns, custom MJML and 500 saved blocks.'], ['MCP server', 'Let Claude, ChatGPT and other AI apps work on your emails.'],
] as const;
/** Email Studio limits. Checked on the server when a template is opened, a file is exported or a campaign is sent. */
export const EMAIL_LIMITS = {
  free: { premium: false, formats: ['html', 'text', 'json'], kits: 1, blocks: 20, advanced: false, campaigns: false, storage: 50e6 },
  pro: { premium: true, formats: ['html', 'text', 'json', 'mjml', 'zip', 'figma', 'tokens', 'framer'], kits: 50, blocks: 500, advanced: true, campaigns: true, storage: 1e9 },
} as const;
