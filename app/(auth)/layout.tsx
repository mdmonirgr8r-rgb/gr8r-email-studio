import { AuthFrame } from '@/components/auth/page';
import { THEME_SCRIPT } from '@/lib/theme-script';
import '@/components/site/site.css';
export const metadata = { title: { default: 'Sign in | Gr8r Email Studio', template: '%s | Gr8r Email Studio' }, robots: { index: false } };
export const viewport = { themeColor: '#151517' };
export default function Layout({ children }: { children: React.ReactNode }) { return <><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /><link rel="preload" href="/fonts/email/archivo.woff2" as="font" type="font/woff2" crossOrigin="" /><AuthFrame>{children}</AuthFrame></>; }
