import { TEMPLATE_META, type TemplateMeta } from './meta';
/** Sorted by hand, by looking at each design. */
export const INDUSTRIES = ['Any business', 'Software', 'Retail', 'Food and drink', 'Agency and studio', 'Events and culture', 'Finance', 'Media'] as const, LAYOUTS = ['One column', 'Split', 'Grid', 'Rows and tables', 'Card'] as const, STYLES = ['Minimal', 'Editorial', 'Bold', 'Playful', 'Dark', 'Elegant', 'Technical'] as const;
type Row = [industry: number, layout: number, style: number];
const F: Record<string, Row> = {
  'minimal-welcome': [0, 0, 0], 'editorial-introduction': [2, 1, 1], 'product-onboarding': [1, 3, 6], 'saas-welcome': [1, 0, 6], 'premium-membership': [3, 0, 4], 'editorial-newsletter': [7, 0, 1], magazine: [7, 1, 1], 'weekly-digest': [7, 3, 2], 'company-updates': [0, 3, 0], 'studio-newsletter': [4, 2, 3],
  'product-announcement': [2, 0, 2], 'minimal-reveal': [2, 0, 4], 'feature-release': [1, 2, 2], 'product-story': [2, 1, 1], 'product-showcase': [2, 2, 4], 'new-collection': [2, 2, 0], 'product-spotlight': [2, 1, 5], 'abandoned-cart': [2, 4, 0], 'order-confirmation': [2, 4, 6], 'shipping-update': [2, 0, 2],
  'seasonal-sale': [2, 0, 5], 'limited-offer': [1, 0, 2], 'member-offer': [2, 0, 5], 'flash-sale': [2, 0, 2], 'minimal-discount': [2, 0, 0], 'new-feature': [1, 0, 6], changelog: [1, 3, 6], 'subscription-update': [1, 3, 6], 'trial-expiration': [1, 4, 2], 'usage-report': [1, 3, 6],
  'company-announcement': [0, 0, 5], 'corporate-newsletter': [0, 2, 0], 'investor-update': [6, 3, 1], partnership: [0, 1, 2], 'event-invitation': [5, 0, 5], 'studio-introduction': [4, 3, 2], 'portfolio-showcase': [4, 0, 0], 'agency-newsletter': [4, 2, 2], 'case-study': [4, 3, 2], 'resource-release': [4, 3, 3],
  'payment-confirmation': [6, 4, 0], invoice: [6, 3, 0], 'password-reset': [1, 4, 3], 'account-verification': [1, 4, 0], 'subscription-renewal': [3, 4, 5], 'event-registration': [5, 4, 2], 'webinar-invitation': [5, 3, 4], 'event-reminder': [5, 0, 2], 'community-update': [5, 2, 3], 'thank-you': [2, 0, 3],
};
export const facets = (t: TemplateMeta) => { const [i, l, s] = F[t.id] ?? [0, 0, 0]; return { industry: INDUSTRIES[i], layout: LAYOUTS[l], style: STYLES[s] }; };
export const FEATURED = ['studio-newsletter', 'product-announcement', 'magazine', 'product-showcase', 'agency-newsletter', 'event-invitation', 'saas-welcome', 'community-update', 'limited-offer', 'new-collection'];
/** Newest first means the ones that were made last. */
export const byNewest = [...TEMPLATE_META].reverse();
/** The shelves of the marketplace. They are made from the ten categories and the hand sorted styles, so no template is left out. */
export const SHELVES: readonly { id: string; name: string; has: (t: TemplateMeta) => boolean }[] = [
  { id: 'newsletter', name: 'Newsletter', has: (t) => t.category === 'Newsletter' }, { id: 'ecommerce', name: 'E-commerce', has: (t) => t.category === 'E-commerce' }, { id: 'marketing', name: 'Marketing', has: (t) => t.category === 'Promotions & Sales' }, { id: 'saas', name: 'SaaS', has: (t) => t.category === 'SaaS & Technology' },
  { id: 'editorial', name: 'Editorial', has: (t) => facets(t).style === 'Editorial' || t.tags.includes('editorial') }, { id: 'announcement', name: 'Announcement', has: (t) => t.category === 'Product Launch' || /announcement/i.test(t.name) }, { id: 'transactional', name: 'Transactional', has: (t) => t.category === 'Transactional' },
  { id: 'welcome', name: 'Welcome', has: (t) => t.category === 'Welcome & Onboarding' }, { id: 'events', name: 'Events', has: (t) => t.category === 'Events & Community' }, { id: 'business', name: 'Business', has: (t) => t.category === 'Business & Corporate' }, { id: 'portfolio', name: 'Portfolio', has: (t) => t.category === 'Creative & Portfolio' },
];
