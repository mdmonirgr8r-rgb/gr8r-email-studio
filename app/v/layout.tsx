import { THEME_SCRIPT } from '@/lib/theme-script';
export default function Layout({ children }: { children: React.ReactNode }) { return <><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />{children}</>; }
