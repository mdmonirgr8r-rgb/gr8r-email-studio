/** One name and one original Gr8r icon for every place. The bar at the top holds the main places, the rail the things people work with. */
export type Place = readonly [href: string, label: string, icon: string];
export const MAIN: readonly Place[] = [['/app', 'Home', 'home'], ['/editor', 'Editor', 'edit'], ['/app/templates', 'Templates', 'template'], ['/campaigns', 'Campaigns', 'send'], ['/ai', 'AI Studio', 'ai-sparkle'], ['/assets', 'Assets', 'image']];
export const TOOLS: readonly Place[] = [['/emails', 'Emails', 'mail'], ['/collections', 'Collections', 'folder'], ['/brand', 'Brand kit', 'palette'], ['/blocks', 'Saved blocks', 'bookmark']];
/** Everything about getting an email out. Tabs on each of these pages, and all of them light up Campaigns. */
export const SENDING: readonly Place[] = [['/campaigns', 'Campaigns', 'send'], ['/audience', 'Audience', 'users'], ['/sending', 'Sending platforms', 'server'], ['/delivery', 'Delivery settings', 'shield'], ['/connections', 'Integrations', 'plug']];
export const isEditor = (path: string) => path.startsWith('/editor/');
const under = (path: string, h: string) => path === h || path.startsWith(`${h}/`);
export const isHere = (path: string, h: string) => (h === '/app' ? path === '/app' : h === '/campaigns' ? SENDING.some(([s]) => under(path, s)) : under(path, h));
/** Pages that only the sample workspace fills. */
export const SAMPLE = [['/audience', 'Contacts'], ['/campaigns', 'Campaigns'], ['/report', 'Report'], ['/earnings', 'Earnings']] as const;
