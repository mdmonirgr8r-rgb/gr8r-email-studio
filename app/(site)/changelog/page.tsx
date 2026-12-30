import { Log } from '@/components/site/parts/learn';
import { posts } from '@/lib/server/content';
import { LEARN } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...LEARN.log, image: 'whats-new' });
export default async function Page() { return <Log posts={await posts('changelog')} />; }
