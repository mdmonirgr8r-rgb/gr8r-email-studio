/** Pages for the readers of somebody's emails. They are always light and carry no menu, because these people have no account here. */
export const metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export default function Layout({ children }: { children: React.ReactNode }) { return <main className="grid min-h-dvh place-items-center bg-raised px-5 py-12">{children}</main>; }
