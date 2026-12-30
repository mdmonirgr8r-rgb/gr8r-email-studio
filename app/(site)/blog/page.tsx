import { Blog } from '@/components/site/parts/learn';
import { posts } from '@/lib/server/content';
import { LEARN } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
export const metadata = meta({ ...LEARN.blog, image: 'blog' });
export default async function Page() { return <Blog posts={await posts('blog')} />; }
