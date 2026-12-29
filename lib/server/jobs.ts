import { ownCampaign, refresh } from './campaigns';
import { q } from './db';
import { log, reason } from './log';
import { sweep } from './rate';
import { work } from './sending';
import { syncAll } from './team-plan';
/** Housekeeping, once a day. Each part stands alone, so one that fails does not stop the others. Running it twice does no harm. */
export async function daily() {
  const out: Record<string, number | string> = {}, part = async (name: string, fn: () => Promise<number>) => { try { out[name] = await fn(); } catch (e) { out[name] = 'failed'; log('error', 'job_failed', { job: name, ...reason(e) }); } }, count = async (sql: string) => (await q(`${sql} returning 1 as x`)).length;
  await part('trash', () => count(`delete from email_designs where deleted_at < now() - interval '30 days'`));
  await part('sessions', () => count('delete from sessions where expires_at < now()'));
  await part('codes', async () => (await count('delete from email_codes where expires_at < now()')) + (await count('delete from oauth_codes where expires_at < now()')) + (await count('delete from oauth_tokens where expires_at < now()')));
  await part('approvals', () => count(`delete from ai_approvals where created_at < now() - interval '1 day'`));
  await part('counters', async () => { await sweep(); return 0; });
  /* Asks the platforms how campaigns of the last two weeks went. Reads only, nothing is sent from here. */
  await part('campaigns', async () => { let n = 0; for (const c of await q<{ id: string; user_id: string }>(`select id, user_id from email_campaigns where remote_id is not null and connection_id is not null and (status in ('sending', 'scheduled') or (status = 'sent' and approved_at > now() - interval '14 days')) order by updated_at limit 100`)) { try { await refresh({ id: c.user_id }, await ownCampaign({ id: c.user_id }, c.id)); n++; } catch (e) { log('warn', 'campaign_status', { campaign: c.id, ...reason(e) }); } } return n; });
  await part('signups', () => count(`delete from contacts where status = 'waiting' and updated_at < now() - interval '30 days'`)); await part('messages', () => count(`delete from send_events where created_at < now() - interval '30 days'`)); await part('mail', async () => (await work(60_000)).parts);
  await part('seats', syncAll);
  log('info', 'daily_job', out); return out;
}
