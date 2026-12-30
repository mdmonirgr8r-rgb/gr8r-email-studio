import { StartFrame } from '@/components/auth/start';
import { THEME_SCRIPT } from '@/lib/theme-script';
import '@/components/site/site.css';
export const metadata = { title: 'Welcome', robots: { index: false } };
export const viewport = { themeColor: '#0c0c0c' };
export default function Layout({ children }: { children: React.ReactNode }) { return <><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /><StartFrame>{children}</StartFrame></>; }
