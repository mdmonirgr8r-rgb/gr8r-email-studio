import { Start } from '@/components/auth/start';
/** `?again` comes from the account page, where somebody changes the answers. */
export default async function Page({ searchParams }: { searchParams: Promise<{ again?: string }> }) { return <Start again={(await searchParams).again !== undefined} />; }
