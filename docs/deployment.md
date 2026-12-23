# Deployment

Email Studio has its own Vercel project, database, storage and keys. **Never copy a value from the project of Gr8r Elements.**

## Settings

| Variable | Preview | Production | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Its own | Its own, another one | PostgreSQL. A production build stops without it |
| `CREDENTIALS_KEY` | Its own | Its own | Seals the keys people save. `openssl rand -base64 32`. If it is lost, everyone connects again |
| `BLOB_STORE_ID` (set by Vercel when a Blob store is connected), `BLOB_READ_WRITE_TOKEN` or `S3_*` | Its own | Its own | Uploaded images. Without either they are kept in the database |
| `CRON_SECRET` | | Yes | Lets Vercel start the daily job. `openssl rand -hex 32` |
| `APP_URL` | | Yes | Public address. Images in sent emails use it |
| `MAIL_PROVIDER`, `MAIL_KEY`, `MAIL_FROM` | Optional | Optional | Test emails to the own address, and address confirmation |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` | Test keys | Live keys | Pro. The webhook is `/api/billing/webhook` with `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted` |
| `ASSET_BASE_URL` | Optional | Optional | Address of the built in images, when a CDN serves them |
| `GR8R_STAGE`, `DEMO_PRO_EMAIL`, `DEMO_PRO_PASSWORD`, `OWNER_EMAIL` | Optional | Never | Pro for testing |

`.env.example` explains each one. After a change, deploy again.

## Demo without an account

With `GR8R_STAGE=staging` a Preview shows **Open demo**. One click opens a Pro account without an email or a password, and each visitor gets their own. It answers 404 in production and wherever live Stripe keys are set.

The same setting lets a Preview run without `DATABASE_URL`. Work is then kept in the memory of the server and shared between servers through Vercel's Runtime Cache for up to a day. Every page says that it can disappear, and nobody can register. Set `DATABASE_URL` and the demo stays, with work that lasts.

## Two safety locks

* A database remembers whether it belongs to Preview or Production and refuses the other.
* A database with the tables of Gr8r Elements is refused before anything is written.

## How a change goes out

A branch or pull request gets a preview. `main` is production. Each build runs `npm run release:check` first: it compares the artwork with its record, and stops a production build without a database or key.

## Background job

`vercel.json` starts `/api/cron/daily` at 03:17 UTC, in production only. It empties the trash after 30 days, removes expired sessions and codes, and asks the platforms for campaign results. It never sends anything.

## Logs and monitoring

Every line is JSON with `event`, `level` and `release`. Search for `request_failed`, `render_failed`, `job_failed`, `campaign_status` and `daily_job`. An internal error shows the person an `id`, and the same id is in the log. Keys, addresses and email texts are not logged.

`/api/health` answers 200 when the database works and 503 when it does not. Set the repository variable `HEALTH_URL` on GitHub to the public address, and `.github/workflows/health.yml` asks every 30 minutes. GitHub emails when a run fails.

## Database

Migrations run by themselves at the first request of a new version, once, under a lock. Never edit a file that ran.

Backup:

```bash
pg_dump --no-owner --no-privileges "$DATABASE_URL" > studio.sql
```

Restore into an empty database:

```bash
psql -v ON_ERROR_STOP=1 "$EMPTY_DATABASE_URL" < studio.sql
```

Images in S3 or Blob are not in the dump.

## Way back

Promote an earlier deployment in Vercel. Migrations only add, so check in the pull request that the earlier version can live with the new tables.
