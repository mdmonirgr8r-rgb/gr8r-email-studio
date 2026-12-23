/** Public address: set by hand, or what Vercel gives this deployment. A preview answers on its own address, not on the production one. */
export const PUBLIC_URL = process.env.APP_URL || (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
