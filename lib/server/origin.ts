type Env = Record<string, string | undefined>;
/** Where the site lives as long as nobody set APP_URL. */
export const MAIN = 'https://gr8r-email-studio.vercel.app';
/** Public address: APP_URL, or else the main address in production. A preview answers on the address of its branch, which stays the same with every deployment. */
export const publicUrl = (e: Env) => (e.APP_URL || (e.VERCEL_ENV === 'preview' && e.VERCEL_URL ? `https://${e.VERCEL_BRANCH_URL || e.VERCEL_URL}` : e.VERCEL_ENV === 'production' ? MAIN : '')).replace(/\/+$/, '');
export const PUBLIC_URL = publicUrl(process.env);
/** What programs, sent emails and other sites load. These answer on every address: the API with its webhooks, pictures and files, and the links inside emails that are already in somebody's inbox. */
const STAYS = ['api/', 'email/', 'share/', 'site/', 'fonts/', 'downloads/', 'icon\\.svg', 'favicon\\.ico', '_next/', '\\.well-known/', 'e/', 'u/', 'f/', 'c/', 'm/'];
const exact = (host: string) => host.replace(/\./g, '\\.');
/** One address for the whole site: in production the pages of every other host lead to the main one, for good. The address of a single deployment (VERCEL_URL) stays, so an older version can still be opened and compared. */
export function oneAddress(e: Env) {
  const to = publicUrl(e); if (e.VERCEL_ENV !== 'production' || !/^https:\/\/[\w.-]+$/.test(to)) return []; const host = new URL(to).host;
  return [{ source: `/:path((?!${STAYS.join('|')}).*)`, missing: [host, e.VERCEL_URL].filter((h): h is string => !!h).map((h) => ({ type: 'host' as const, value: exact(h) })), destination: `${to}/:path`, permanent: true }];
}
