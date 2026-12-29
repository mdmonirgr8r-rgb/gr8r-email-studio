import { AuthFrame } from '@/components/auth/page';
import { THEME_SCRIPT } from '@/lib/theme-script';
export const metadata = { title: 'Sign in', robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) { return <><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /><AuthFrame>{children}</AuthFrame></>; }
