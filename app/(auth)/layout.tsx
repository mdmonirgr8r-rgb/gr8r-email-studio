import { AuthFrame } from '@/components/auth/page';
import { THEME_SCRIPT } from '@/lib/theme-script';
import '@/components/site/site.css';
export const metadata = { title: { default: 'Sign in | Gr8r Email Studio', template: '%s | Gr8r Email Studio' }, robots: { index: false } };
export const viewport = { themeColor: '#0c0c0c' };
export default function Layout({ children }: { children: React.ReactNode }) { return <><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /><AuthFrame>{children}</AuthFrame></>; }
