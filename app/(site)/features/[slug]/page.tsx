import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';
import { Assistant, BrandKit, Editor, Figma } from '@/components/site/parts/make';
import { CampaignsPart, ExportPart, IntegrationsPart, PreviewPart } from '@/components/site/parts/send';
import { Mcp, Teams } from '@/components/site/parts/work';
import { PUBLIC_URL } from '@/lib/server/origin';
import { site } from '@/lib/server/site';
import { PARTS, type PartId } from '@/lib/site/map';
import { meta } from '@/lib/site/meta';
type P = { params: Promise<{ slug: string }> };
const VIEW: Record<PartId, () => Promise<ReactElement> | ReactElement> = { editor: () => <Editor />, 'brand-kit': () => <BrandKit />, 'ai-assistant': async () => <Assistant ours={!!(await site().catch(() => null))?.ai} />, preview: () => <PreviewPart />, export: () => <ExportPart />, integrations: () => <IntegrationsPart />, campaigns: () => <CampaignsPart />, mcp: () => <Mcp url={`${PUBLIC_URL || 'http://localhost:3000'}/api/mcp/email`} />, teams: () => <Teams />, figma: () => <Figma /> };
const at = (s: string) => (Object.hasOwn(PARTS, s) ? (s as PartId) : null);
export async function generateMetadata({ params }: P) { const id = at((await params).slug); if (!id) return {}; const p = PARTS[id]; return meta({ title: p.title, description: p.description, path: p.path, image: `features-${id}` }); }
/** One part of the product. */
export default async function Page({ params }: P) { const id = at((await params).slug); if (!id) notFound(); return VIEW[id](); }
