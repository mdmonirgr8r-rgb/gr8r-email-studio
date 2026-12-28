import { FLAGS, type Flag } from '@/lib/admin';
import { q } from './db';
/** Switches, hidden templates and notices of the site. Read on many pages, so each server keeps them for a few seconds. */
export interface Site { flags: Record<Flag, boolean>; hidden: string[]; notices: { id: string; body: string; tone: 'info' | 'warn' }[] }
let kept: { at: number; v: Site } | null = null;
export const forgetSite = () => { kept = null; };
export async function site(): Promise<Site> {
  if (kept && Date.now() - kept.at < 10e3) return kept.v; const [rows, notices] = await Promise.all([q<{ key: string; value: unknown }>('select key, value from site_settings'), q<Site['notices'][number]>('select id, body, tone from site_notices where ends_at is null or ends_at > now() order by created_at desc limit 3')]), m = new Map(rows.map((r) => [r.key, r.value]));
  const v: Site = { flags: Object.fromEntries((Object.keys(FLAGS) as Flag[]).map((k) => [k, m.has(`flag.${k}`) ? m.get(`flag.${k}`) === true : FLAGS[k].on])) as Site['flags'], hidden: Array.isArray(m.get('templates.hidden')) ? (m.get('templates.hidden') as string[]) : [], notices }; kept = { at: Date.now(), v }; return v;
}
export const put = async (key: string, value: unknown, t = q) => { await t('insert into site_settings (key, value) values ($1,$2::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()', [key, JSON.stringify(value)]); };
