import type { SendId } from './email/first-use';
import type { Platform } from './email/tags';
/** The questions at the start. Every answer can be left out, and each one changes something: the first designs, the merge tags of an export, the name on a brand kit. */
export const JOBS = [['marketing', 'Marketing'], ['design', 'Design'], ['founder', 'Founder or owner'], ['code', 'Development'], ['agency', 'Agency or freelance'], ['other', 'Something else']] as const;
export const SIZES = [['1', 'Just me'], ['10', '2 to 10'], ['50', '11 to 50'], ['51', 'More than 50']] as const;
export type Job = (typeof JOBS)[number][0]; export type Size = (typeof SIZES)[number][0];
export interface About { job?: Job | null; size?: Size | null; company?: string; sends?: SendId | null; /** The platform the emails go out from. `html` is a system of their own. */ platform?: Platform | null; /** The question they were at last. */ step?: number; /** When they finished or skipped the rest. */ done?: string }
