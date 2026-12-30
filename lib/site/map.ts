import { CATEGORIES } from '@/lib/email/templates/meta';
import { HELP, KIND_ICONS, slugOf } from './content';
import { GUIDES } from './guides';
import { KIND_PAGES } from './kinds';
import { LEGAL, LEGAL_IDS, type LegalId } from './legal';
/** Every page of the website, once. The menu, the footer, the overview, the sitemap and the links under a page all read this list, so a new page is one line here and one file for its words. */
export interface Page { path: string; /** The word in the menu. */ name: string; /** One line under it. */ note: string; icon: string; /** For search engines and for shared links. */ title: string; description: string }
const p = (path: string, name: string, icon: string, note: string, title: string, description: string): Page => ({ path, name, icon, note, title, description });
/** The parts of the product, in the order of work. */
export const PARTS = {
  editor: p('/features/editor', 'Editor', 'edit', 'Click a text and type', 'Email editor', 'A visual email editor with desktop and phone side by side, real columns, 89 blocks and 60 older states of every email. It opens in the browser without an account.'),
  'brand-kit': p('/features/brand-kit', 'Brand kit', 'palette', 'Your colors, from your website', 'Brand kits for email', 'Type the address of your website and get a brand kit with logo, colors, fonts and social links. One click puts it on any email template.'),
  'ai-assistant': p('/features/ai-assistant', 'AI assistant', 'ai-sparkle', 'Drafts, rewrites and repairs', 'AI email assistant', 'Describe an email and get real layers that you can change. Rewrite one text, translate all of it, or fix it for phones. It never sends anything.'),
  preview: p('/features/preview', 'Preview and checks', 'eye', 'Gmail, Apple Mail and Outlook', 'Email preview and checks', 'See how Gmail, Apple Mail and Outlook change your email, run over 50 checks and repair the common mistakes with one click.'),
  export: p('/features/export', 'Export', 'code', 'HTML, MJML, ZIP and more', 'Export HTML email', 'Export clean HTML that works in Outlook, plain text, MJML, a ZIP with pictures, Figma, Framer and design tokens. HTML and text are free.'),
  integrations: p('/features/integrations', 'Integrations', 'plug', 'Nine platforms, one click', 'Email integrations', 'Send a design to Mailchimp, Klaviyo, HubSpot, Brevo, Resend, SendGrid, Customer.io, Mailgun or Instantly. Everything else takes the HTML.'),
  campaigns: p('/features/campaigns', 'Campaigns', 'send', 'Contacts, sending and reports', 'Email campaigns', 'Keep your contacts, prove your domain, look at the final version and send it. A person always presses Send, and a report shows what was measured.'),
  mcp: p('/features/mcp', 'MCP server', 'link', 'Work from Claude, ChatGPT or Cursor', 'MCP server for email', 'Connect Claude, ChatGPT, Cursor or VS Code to your emails. 28 tools find a template, build the draft and run the checks. No tool can send.'),
  teams: p('/features/teams', 'Teams', 'users', 'Roles, comments and approval', 'Email teamwork and approval', 'Five roles, comments on a layer, approval for one exact version and locked sections. One workspace with shared brand kits and pictures.'),
  figma: p('/features/figma', 'Figma and Framer', 'layers', 'Frames with live text', 'Email to Figma and Framer', 'Move an email to Figma with auto layout, live text and color variables, or take a section to Framer as a code component.'),
} as const satisfies Record<string, Page>;
export type PartId = keyof typeof PARTS;
export const PART_IDS = Object.keys(PARTS) as PartId[];
export const WHO = {
  agencies: p('/for/agencies', 'Agencies', 'building', 'A kit for every client', 'Email design for agencies', 'Keep up to 50 client brands apart, share a draft by link, collect comments and hand over HTML that works in Outlook.'),
  shops: p('/for/shops', 'Online shops', 'cart', 'Launches, carts and receipts', 'Emails for online shops', 'Templates for launches, sales, abandoned carts, orders and parcels. Prices stay real text, and countdowns run in every mail app.'),
  software: p('/for/software', 'Software teams', 'grid', 'Onboarding, updates and codes', 'Emails for software teams', 'Welcome series, release notes, usage reports, codes and invoices. Export HTML or MJML and keep the design outside your code.'),
  newsletters: p('/for/newsletters', 'Newsletters', 'bookmark', 'From one column to a magazine', 'Newsletter design', 'Five newsletter templates, saved blocks for the parts that repeat, and a check for the size at which Gmail cuts an email off.'),
} as const satisfies Record<string, Page>;
export type WhoId = keyof typeof WHO;
export const LEARN = {
  blog: p('/blog', 'Blog', 'bookmark', 'How emails work, in plain words', 'Blog', 'How emails really work: Outlook, dark mode, the 102 KB of Gmail, descriptions for pictures, domains and the last look before you send.'),
  help: p('/help', 'Help center', 'info', 'Short answers, with a search', 'Help center', 'Short answers about designing, testing and sending emails with Letterplate.'),
  apps: p('/compatibility', 'Mail app support', 'checklist', 'What works where', 'What works in which mail app', 'Fonts, round corners, shadows, gradients, moving pictures and dark mode: what Gmail, Apple Mail and Outlook do with each of them.'),
  log: p('/changelog', 'What is new', 'history', 'Everything that changed', 'What is new', 'What changed in Letterplate, newest first.'),
} as const satisfies Record<string, Page>;
export const COMPANY = {
  about: p('/about', 'About', 'star', 'Why this exists', 'About', 'Why Letterplate exists, what it will not do, and who makes it.'),
  security: p('/security', 'Security', 'shield-check', 'How your data is kept', 'Security', 'How Letterplate keeps keys, passwords, sessions and emails, who can see what, and what we do not have yet.'),
  press: p('/press', 'Press kit', 'download', 'Logo, colors and pictures', 'Press kit', 'The logo, the colors, product pictures and a short text about Letterplate, ready to use.'),
  contact: p('/contact', 'Contact', 'message', 'Write to us', 'Contact', 'Write to the people who make Letterplate. Help with an email, a plan, the marketplace or your data.'),
  status: p('/status', 'Status', 'circle-check', 'Checked when you open it', 'Status', 'What works right now. Every line on this page is checked when you open it.'),
} as const satisfies Record<string, Page>;
export const FEATURES_PAGE = p('/features', 'All features', 'grid', 'The whole product on one page', 'Features', 'Editor, brand kits, AI assistant, previews, checks, exports, integrations, campaigns, teams and an MCP server. What each part does, with pictures of the real thing.');
export const TEMPLATES_PAGE = p('/templates', 'All templates', 'template', '50 designs, 30 of them free', 'Email templates', '50 designed email templates for newsletters, launches, sales, receipts and invitations. Open one in the editor, change the words and export clean HTML.');
export const PRICING_PAGE = p('/pricing', 'Pricing', 'crown', 'Free, Pro and Team', 'Pricing', 'The editor is free. Pro adds every template, more brand kits, more exports and campaigns. Team adds roles and approval.');
export const SELL_PAGE = p('/sell', 'Sell your templates', 'store', 'Keep 80 percent of a sale', 'Sell your templates', 'Design an email template, publish it from the editor and keep 80 percent of every sale. What the review checks and how you get paid.');
export const RULES_PAGE = p('/sell/rules', 'Rules for creators', 'checklist', 'What gets checked', 'Rules for creators', '');
export const KINDS: Page[] = CATEGORIES.map((c) => p(`/templates/${slugOf(c)}`, c, KIND_ICONS[c], KIND_PAGES[c].moment, c, c));
/** The panels of the menu: a name, and groups with a heading. */
export const PANELS: { id: string; name: string; groups: [string, readonly Page[]][] }[] = [
  { id: 'product', name: 'Product', groups: [['Make', [PARTS.editor, PARTS['brand-kit'], PARTS['ai-assistant'], PARTS.figma]], ['Check and send', [PARTS.preview, PARTS.export, PARTS.integrations, PARTS.campaigns]], ['Work together', [PARTS.teams, PARTS.mcp, FEATURES_PAGE]]] },
  { id: 'templates', name: 'Templates', groups: [['By kind', [TEMPLATES_PAGE, ...KINDS]]] },
  { id: 'resources', name: 'Resources', groups: [['Who it is for', Object.values(WHO)], ['Learn', Object.values(LEARN)], ['Company', Object.values(COMPANY)]] },
];
/** What the menu needs of a page. The menu runs in the browser, so it gets these few words from the server and never the texts of all pages. */
export type Spot = Pick<Page, 'path' | 'name' | 'note' | 'icon'>;
export type Panel = { id: string; name: string; groups: [string, Spot[]][] };
const spots = (l: readonly Page[]): Spot[] => l.map(({ path, name, note, icon }) => ({ path, name, note, icon }));
export const MENU: Panel[] = PANELS.map((x) => ({ ...x, groups: x.groups.map(([t, l]) => [t, spots(l)]) }));
/** The same pages as one list with six headings, for phones. */
export const PHONE_MENU: [string, Spot[]][] = [['Product', spots([FEATURES_PAGE, ...PANELS[0].groups.flatMap(([, l]) => l).filter((q) => q !== FEATURES_PAGE)])], ['Templates', MENU[1].groups[0][1]], ...MENU[2].groups];
export const ALL_PAGES: Page[] = [FEATURES_PAGE, ...Object.values(PARTS), TEMPLATES_PAGE, PRICING_PAGE, ...Object.values(WHO), ...Object.values(LEARN), ...Object.values(COMPANY)];
const LEGAL_NOTES: Record<LegalId, [icon: string, note: string]> = { terms: ['checklist', 'What we owe each other'], privacy: ['shield', 'What we store, and for how long'], refunds: ['undo', 'When you get your money back'], cookies: ['info', 'The few that we set'], license: ['key', 'What you may do with a design'], creators: ['store', 'For people who sell here'] };
export const LEGAL_PAGES: Page[] = LEGAL_IDS.map((k) => p(LEGAL[k].path, LEGAL[k].title, ...LEGAL_NOTES[k], LEGAL[k].title, ''));
/** Guides and answers, for links from one page to another. */
const TEXTS: Page[] = [...GUIDES.map((g) => p(`/blog/${g.slug}`, g.title, 'bookmark', g.topic, g.title, g.summary)), ...HELP.map((a) => p(`/help/${a.slug}`, a.title, 'info', a.topic, a.title, ''))];
export const pageOf = (path: string) => [...ALL_PAGES, ...KINDS, ...LEGAL_PAGES, SELL_PAGE, RULES_PAGE, ...TEXTS].find((x) => x.path === path)!;
