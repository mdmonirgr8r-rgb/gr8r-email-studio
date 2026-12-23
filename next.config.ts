import type { NextConfig } from 'next';
const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];
export default {
  transpilePackages: ['@gr8rstudio/core', '@gr8rstudio/illustrations'], serverExternalPackages: ['@electric-sql/pglite', 'pg'], outputFileTracingIncludes: { '/**': ['./db/migrations/**', './node_modules/@electric-sql/pglite/dist/*.{js,cjs,wasm,data}'], '/api/**': ['./db/migrations/**'], '/api/email/**': ['./public/email/**', './db/migrations/**'], '/api/mcp/email': ['./public/email/**', './db/migrations/**'] }, poweredByHeader: false, agentRules: false, devIndicators: false,
  /** Every address that Email Studio had inside Gr8r Elements still leads to the same page here. */
  redirects: async () => ([['/marketing/designs', '/emails'], ['/marketing/recent', '/emails'], ['/marketing/drafts', '/emails?show=draft'], ['/marketing/setup', '/connections'], ['/marketing/integrations', '/connections'], ['/marketing', '/'], ['/marketing/:path*', '/:path*']] as const).map(([source, destination]) => ({ source, destination, permanent: false })),
  headers: async () => [{ source: '/:path*', headers }],
} satisfies NextConfig;
