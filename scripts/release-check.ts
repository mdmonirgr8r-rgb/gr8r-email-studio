/** Runs before every build on Vercel. A production site that could lose work, or that ships changed artwork, is not built. */
import { check } from './assets';
const e = process.env, stage = e.VERCEL_ENV, bad = await check();
if (bad.length) { console.error(`Release stopped. The asset package does not match its record:\n${bad.join('\n')}`); process.exit(1); }
const need = [!e.DATABASE_URL && 'DATABASE_URL', !e.CREDENTIALS_KEY && 'CREDENTIALS_KEY'].filter(Boolean);
if (stage === 'production') { if (e.GR8R_STAGE) need.push('GR8R_STAGE has to be removed'); if (need.length) { console.error(`Release stopped. Set for Production first: ${need.join(', ')}.`); process.exit(1); } for (const k of ['CRON_SECRET', 'APP_URL']) if (!e[k]) console.warn(`WARNING: ${k} is not set for Production.`); if (!e.BLOB_READ_WRITE_TOKEN && !e.BLOB_STORE_ID && !e.S3_BUCKET) console.warn('WARNING: no file storage is connected. Images are kept in the database.'); }
else if (need.length) console.warn(`WARNING: ${need.join(' and ')} not set. ${!e.DATABASE_URL ? 'Accounts and saving will be off on this deployment.' : 'Connections will be off.'}`);
console.log('Release check passed.');
