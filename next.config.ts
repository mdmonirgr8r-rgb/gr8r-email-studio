import type { NextConfig } from 'next';
const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];
/** One address for the whole site: in production every other host leads to APP_URL. Addresses that programs and sent emails use stay where they are. */
const home = process.env.VERCEL_ENV === 'production' && /^https:\/\/[\w.-]+$/.test(process.env.APP_URL ?? '') ? new URL(process.env.APP_URL!).host : '';
export default {
  transpilePackages: ['@gr8rstudio/core', '@gr8rstudio/illustrations'], serverExternalPackages: ['@electric-sql/pglite', 'pg'], outputFileTracingIncludes: { '/**': ['./db/migrations/**', './node_modules/@electric-sql/pglite/dist/*.{js,cjs,wasm,data}'], '/api/**': ['./db/migrations/**'], '/api/email/**': ['./public/email/**', './db/migrations/**'], '/api/mcp/email': ['./public/email/**', './db/migrations/**'] }, poweredByHeader: false, agentRules: false, devIndicators: false,
  /** Every address that Email Studio had inside Gr8r Elements still leads to the same page here. */
  redirects: async () => [...(home ? [{ source: '/:path((?!api/|email/|e/|u/|f/|c/|m/|_next/|\\.well-known/).*)', missing: [{ type: 'host' as const, value: home }], destination: `https://${home}/:path`, permanent: true }] : []), ...([['/marketing/designs', '/emails'], ['/marketing/recent', '/emails'], ['/marketing/drafts', '/emails?show=draft'], ['/marketing/setup', '/connections'], ['/marketing/integrations', '/connections'], ['/marketing', '/app'], ['/marketing/templates', '/app/templates'], ['/marketing/:path*', '/:path*'], ['/editor', '/app'], ['/report', '/reports']] as const).map(([source, destination]) => ({ source, destination, permanent: false })).concat([
    /* Someone who is signed in wants the app, not the page that sells it. The logo of the website adds ?site, so it can still be seen. */
    { source: '/', has: [{ type: 'cookie', key: 'gr8r_in', value: '1' }], missing: [{ type: 'query', key: 'site' }], destination: '/app', permanent: false },
    { source: '/collections', has: [{ type: 'query', key: 'name', value: '(?<name>.+)' }], destination: '/emails?folder=:name', permanent: false }, { source: '/collections', destination: '/emails', permanent: false },
    ...['tab', 'view', 'open', 'use'].map((key) => ({ source: '/templates', has: [{ type: 'query', key }], destination: '/app/templates', permanent: false })),
    ...([['/pro', '/pricing'], ['/signup', '/signin'], ['/login', '/signin'], ['/refund', '/refunds'], ['/refund-policy', '/refunds']] as const).map(([source, destination]) => ({ source, destination, permanent: true })),
  ] as never)],
  headers: async () => [{ source: '/:path*', headers }],
} satisfies NextConfig;
