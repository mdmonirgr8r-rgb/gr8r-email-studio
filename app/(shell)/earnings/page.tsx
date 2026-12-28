import { redirect } from 'next/navigation';
/** Earnings are a tab of the creator page now. */
export default function Page() { redirect('/creator?tab=earnings'); }
