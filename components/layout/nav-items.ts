/** One name and one original Gr8r icon for every place. The sidebar and the drawer on a phone both read this list. */
export type Place = readonly [href: string, label: string, icon: string];
export const MAIN: readonly Place[] = [['/app', 'Home', 'home'], ['/emails', 'Emails', 'mail'], ['/app/templates', 'Templates', 'template'], ['/campaigns', 'Campaigns', 'send']];
/** Only for accounts that have them. */
export const SELL: Place = ['/creator', 'Sell templates', 'store'], TEAM: Place = ['/team', 'Team', 'users'];
export const BRAND: readonly Place[] = [['/brand', 'Brand kit', 'palette'], ['/blocks', 'Saved blocks', 'bookmark'], ['/assets', 'Assets', 'image']];
export const MANAGE: readonly Place[] = [['/audience', 'Audience', 'user'], ['/reports', 'Reports', 'bar-chart'], ['/connections', 'Integrations', 'plug']];
export const END: readonly Place[] = [['/support', 'Help', 'info'], ['/account', 'Settings', 'settings']];
/** Everything that Letterplate is connected to, as tabs of one page. */
export const PLUGS: readonly Place[] = [['/connections', 'Integrations', 'plug'], ['/sending', 'Sending platforms', 'server'], ['/delivery', 'Delivery settings', 'shield']];
/** Everything about the account, as tabs of one page. */
export const SETTINGS: readonly Place[] = [['/account', 'Account', 'settings'], ['/billing', 'Billing', 'crown'], ['/notifications', 'Notifications', 'mail'], ['/usage', 'AI usage', 'ai-sparkle']];
export const isEditor = (path: string) => path.startsWith('/editor/');
const under = (path: string, h: string) => path === h || path.startsWith(`${h}/`);
export const isHere = (path: string, h: string) => (h === '/app' ? path === '/app' : h === '/connections' ? PLUGS.some(([s]) => under(path, s)) : h === '/account' ? SETTINGS.some(([s]) => under(path, s)) : under(path, h));
/** Pages that only the sample workspace fills. */
export const SAMPLE = [['/audience', 'Contacts'], ['/campaigns', 'Campaigns'], ['/reports', 'Report'], ['/creator?tab=earnings', 'Earnings']] as const;
