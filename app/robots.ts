import type { MetadataRoute } from 'next';
import { PUBLIC_URL } from '@/lib/server/origin';
export const dynamic = 'force-dynamic';
/** Only the real site may be found. Test sites stay out of search. */
export default function robots(): MetadataRoute.Robots { const live = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production'; return live ? { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/app', '/editor', '/account', '/usage', '/e/', '/signin', '/signup', '/forgot', '/reset', '/admin', '/emails', '/campaigns', '/audience', '/reports', '/u/', '/f/', '/c/', '/m/', '/v/'] }, sitemap: `${PUBLIC_URL || 'http://localhost:3000'}/sitemap.xml` } : { rules: { userAgent: '*', disallow: '/' } }; }
