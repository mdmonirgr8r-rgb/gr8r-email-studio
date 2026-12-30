/** The legal pages. The headings say what each text has to cover. The final words come from the owner and a lawyer, and are written in the admin area. Until then `legal-drafts.ts` has a first draft for some of them. */
export const LEGAL = {
  terms: { path: '/terms', name: 'Terms', title: 'Terms of service', heads: ['Who we are', 'Your account', 'What you may send', 'Your content', 'Templates and licenses', 'Payment and cancellation', 'Liability', 'Changes to these terms', 'Law and disputes'] },
  privacy: { path: '/privacy', name: 'Privacy', title: 'Privacy policy', heads: ['Who is responsible', 'What we store', 'Why we store it', 'Companies that process data for us', 'How long we keep it', 'Cookies and browser storage', 'Your rights', 'How to reach us'] },
  refunds: { path: '/refunds', name: 'Refunds', title: 'Refund policy', heads: ['When you can get your money back', 'Letterplate Pro', 'Templates of creators', 'How to ask for a refund', 'How long it takes'] },
  cookies: { path: '/cookies', name: 'Cookies', title: 'Cookie policy', heads: ['What a cookie is', 'Cookies that the site needs', 'What is kept in your browser', 'How to delete them'] },
  license: { path: '/template-license', name: 'Template license', title: 'Template license', heads: ['What you may do with a template', 'What you may not do', 'Standard license', 'Extended license', 'Pictures and fonts', 'When a license ends'] },
  creators: { path: '/creator-agreement', name: 'Creator agreement', title: 'Creator agreement', heads: ['Who can sell', 'What you confirm about your work', 'What we may do with it', 'Your share and when it is paid', 'Refunds and disputes', 'Taxes', 'Taking a template down', 'Ending the agreement'] },
} as const;
export type LegalId = keyof typeof LEGAL;
export const LEGAL_IDS = Object.keys(LEGAL) as LegalId[];
/** Pro and paid templates stay off until these are final. */
export const NEEDED_TO_SELL: readonly LegalId[] = ['terms', 'privacy', 'refunds'], NEEDED_FOR_TEMPLATES: readonly LegalId[] = [...NEEDED_TO_SELL, 'license', 'creators'];
/** What the software really stores in the browser. Facts, not legal text. */
export const COOKIES: [name: string, what: string, time: string][] = [['gr8r_email_session', 'Keeps you signed in', '30 days'], ['gr8r_in', 'Remembers that you are signed in, so the website shows the way back to the app. It opens nothing', '30 days'], ['gr8r_email_workspace', 'Remembers which workspace is open', 'Until you sign out'], ['gr8r_email_first', 'Holds a new sign up while you type your name', '30 minutes'], ['gr8r_email_google', 'Protects sign in with Google', '10 minutes'], ['gr8r_v_ and a number', 'Remembers that you typed the passcode of a shared email', '1 day'], ['Browser storage', 'Drafts without an account, unsaved work, the theme and the layout of the editor', 'Until you clear it']];
