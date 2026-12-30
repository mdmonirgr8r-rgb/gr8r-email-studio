import type { NextConfig } from 'next';
import { oneAddress } from './lib/server/origin';
const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];
export default {
  transpilePackages: ['@gr8rstudio/core', '@gr8rstudio/illustrations'], serverExternalPackages: ['@electric-sql/pglite', 'pg'], outputFileTracingIncludes: { '/**': ['./db/migrations/**', './node_modules/@electric-sql/pglite/dist/*.{js,cjs,wasm,data}'], '/api/**': ['./db/migrations/**'], '/api/email/**': ['./public/email/**', './db/migrations/**'], '/api/mcp/email': ['./public/email/**', './db/migrations/**'] }, poweredByHeader: false, agentRules: false, devIndicators: false,
  /** Every address that Letterplate had inside Gr8r Elements still leads to the same page here. */
  redirects: async () => [...oneAddress(process.env), ...([['/marketing/designs', '/emails'], ['/marketing/recent', '/emails'], ['/marketing/drafts', '/emails?show=draft'], ['/marketing/setup', '/connections'], ['/marketing/integrations', '/connections'], ['/marketing', '/app'], ['/marketing/templates', '/app/templates'], ['/marketing/:path*', '/:path*'], ['/editor', '/app'], ['/report', '/reports']] as const).map(([source, destination]) => ({ source, destination, permanent: false })).concat([
    /* Someone who is signed in wants the app, not the page that sells it. The logo of the website adds ?site, so it can still be seen. */
    { source: '/', has: [{ type: 'cookie', key: 'gr8r_in', value: '1' }], missing: [{ type: 'query', key: 'site' }], destination: '/app', permanent: false },
    { source: '/collections', has: [{ type: 'query', key: 'name', value: '(?<name>.+)' }], destination: '/emails?folder=:name', permanent: false }, { source: '/collections', destination: '/emails', permanent: false },
    ...['tab', 'view', 'open', 'use'].map((key) => ({ source: '/templates', has: [{ type: 'query', key }], destination: '/app/templates', permanent: false })),
    ...([['/pro', '/pricing'], ['/login', '/signin'], ['/log-in', '/signin'], ['/sign-in', '/signin'], ['/register', '/signup'], ['/sign-up', '/signup'], ['/forgot-password', '/forgot'], ['/reset-password', '/reset'], ['/verify', '/signin'], ['/otp', '/signin'], ['/onboarding', '/welcome'], ['/start', '/welcome'], ['/dashboard', '/app'], ['/terms-and-conditions', '/terms'], ['/legal', '/terms'], ['/privacy-policy', '/privacy'], ['/cookie-policy', '/cookies'], ['/refund', '/refunds'], ['/refund-policy', '/refunds'], ['/mcp', '/features/mcp'], ['/mjml', '/features/export'], ['/figma', '/features/figma'], ['/plans', '/pricing'], ['/guides', '/blog'], ['/whats-new', '/changelog'], ['/support-center', '/help'], ['/logo', '/press'], ['/brand-assets', '/press'], ['/for', '/features'], ['/agencies', '/for/agencies'], ['/shops', '/for/shops']] as const).map(([source, destination]) => ({ source, destination, permanent: true })),
  ] as never)],
  headers: async () => [{ source: '/:path*', headers }],
} satisfies NextConfig;
