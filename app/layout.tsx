import { PUBLIC_URL } from '@/lib/server/origin';
import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
export const metadata: Metadata = { metadataBase: new URL(PUBLIC_URL || 'http://localhost:3000'), title: { default: 'Gr8r Email Studio', template: '%s | Gr8r Email Studio' }, applicationName: 'Gr8r Email Studio', creator: 'Gr8r Studio', publisher: 'Gr8r Studio', description: 'Design emails that people open. 50 templates, a visual editor, brand kits, and clean HTML for every platform.', icons: { icon: '/icon.svg' } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}><body>{children}</body></html>; }
