import Link from 'next/link';
import type { ReactNode } from 'react';
import { DemoButton } from './demo';
import { Empty } from './ui';
/** The one way in which a page asks for an account. The button opens the sign in dialog, and the person comes back to the same place. With `next` it stands for the whole page, so its title is the main heading. */
export const SignIn = ({ title = 'Sign in to see this page', icon = 'lock', next, children }: { title?: string; icon?: string; next?: string; children?: ReactNode }) => <Empty icon={icon} title={title} as={next ? 'h1' : 'p'}>{children}<div className="mt-4 flex flex-wrap justify-center gap-2"><Link className="btn btn-dark btn-sm" href={next ? `/signin?next=${encodeURIComponent(next)}` : '/signin'}>Sign in</Link><DemoButton className="btn btn-line btn-sm" /></div></Empty>;
