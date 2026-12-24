/** What a new person can say they send, and the three templates that fit. All of them are free, so nobody starts with a lock. */
export const SENDS = [
  { id: 'news', name: 'Newsletter', note: 'Stories and links on a schedule', icon: 'mail', templates: ['editorial-newsletter', 'weekly-digest', 'company-updates'] },
  { id: 'product', name: 'Product news', note: 'Launches and new features', icon: 'bolt', templates: ['product-announcement', 'feature-release', 'changelog'] },
  { id: 'sales', name: 'Offers', note: 'Sales, codes and collections', icon: 'percent', templates: ['new-collection', 'flash-sale', 'minimal-discount'] },
  { id: 'welcome', name: 'Welcome emails', note: 'The first message after signing up', icon: 'user', templates: ['minimal-welcome', 'saas-welcome', 'product-onboarding'] },
  { id: 'orders', name: 'Order emails', note: 'Confirmations, shipping, receipts', icon: 'cart', templates: ['order-confirmation', 'shipping-update', 'payment-confirmation'] },
  { id: 'events', name: 'Events', note: 'Invitations and reminders', icon: 'calendar', templates: ['event-registration', 'event-reminder', 'company-announcement'] },
] as const;
export type SendId = (typeof SENDS)[number]['id'];
/** The four hints of the editor. Each waits for the thing it asks for. */
export const HINTS = [
  ['Write your own words', 'Click a text in the email and type.'],
  ['Add something', 'Choose a block on the left. A click adds it, and you can also drag it to an exact place.'],
  ['Look at the phone version', 'Switch the screen size to phone. Long lines and wide pictures look different there.'],
  ['See it as a reader', 'Open Preview. It shows the inbox and everything that is left to fix.'],
] as const;
