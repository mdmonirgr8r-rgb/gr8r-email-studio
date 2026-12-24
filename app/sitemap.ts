import type { MetadataRoute } from 'next';
import { PUBLIC_URL } from '@/lib/server/origin';
export const dynamic = 'force-dynamic';
/** The legal pages join when they hold real text. */
export default function sitemap(): MetadataRoute.Sitemap { const base = PUBLIC_URL || 'http://localhost:3000'; return ['/', '/templates', '/pricing', '/help'].map((p) => ({ url: base + p, changeFrequency: 'weekly' as const, priority: p === '/' ? 1 : .7 })); }
