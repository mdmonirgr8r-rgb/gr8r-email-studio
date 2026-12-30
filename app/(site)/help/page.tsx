import { Help } from '@/components/site/parts/learn';
import { content } from '@/lib/server/content';
import { LEARN } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...LEARN.help, image: 'help' });
export default async function Page() { return <Help help={(await content()).help} />; }
