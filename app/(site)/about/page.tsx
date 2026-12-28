import { Closing, Head } from '@/components/site/pages';
import { Prose } from '@/components/site/text';
import { wrap } from '@/components/site/frame';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ title: 'About', path: '/about', description: 'Gr8r Email Studio is made by Gr8r Studio. Why we made an email editor, and what we promise.' });
const TEXT = `An email is the only page on the internet that you cannot fix after it is out. It lands in dozens of programs, and one of them draws it with the engine of a word processor.

Most tools hide that. You design something, it looks right on your screen, and a client sends you a photo of it falling apart in Outlook.

We made the editor that we wanted: it shows where a setting stops working while you choose it, and it lets you look at the result in several mail apps before anyone gets it.

## What we hold on to

- **No invented numbers.** A report shows what was measured. When something cannot be measured, it says so.
- **Your work leaves with you.** The HTML works without us.
- **A person presses Send.** No assistant and no second click can do it for you.

Gr8r Email Studio is a product of [Gr8r Studio](https://gr8rstudio.com).`;
export default function Page() { return <><Head title="Emails deserve better tools" /><div className={wrap}><Prose text={TEXT} className="text-lg" /></div><Closing /></>; }
