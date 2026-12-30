# Deployment

Email Studio has its own Vercel project, database, storage and keys. **Never copy a value from the project of Gr8r Elements.**

## Settings

| Variable | Preview | Production | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Its own | Its own, another one | PostgreSQL. A production build stops without it |
| `CREDENTIALS_KEY` | Its own | Its own | Seals the keys people save. `openssl rand -base64 32`. If it is lost, everyone connects again |
| `BLOB_STORE_ID` (set by Vercel when a Blob store is connected), `BLOB_READ_WRITE_TOKEN` or `S3_*` | Its own | Its own | Uploaded images. Without either they are kept in the database |
| `CRON_SECRET` | | Yes | Lets Vercel start the daily job. `openssl rand -hex 32` |
| `APP_URL` | | Yes | The main address, such as `https://studio.example.com`. Links, sent emails, the sitemap and search engines use it, and the pages of every other production address lead there with a 308. The API, pictures, webhooks and links in sent emails answer on every address. Without it, `https://gr8r-email-studio.vercel.app` is the main address. It is read while building, so deploy again after a change |
| `MAIL_PROVIDER`, `MAIL_KEY`, `MAIL_FROM` | Optional | Optional | Codes for signing in and for a new password, test emails to the own address, and address confirmation. Without them people use passwords, and nobody can get a new one by themselves. With Resend only the key and a sender on a verified domain are needed |
| `SEND_PROVIDER`, `SEND_KEY` | Optional | Optional | Our own sending, to the audience of a workspace. `resend` is the only service so far. The key needs full access, because it also adds domains. Without it, campaigns go out through connected platforms as before. |
| `SEND_WEBHOOK_SECRET` | Optional | Optional | The signing secret of the webhook at Resend, `whsec_...`. Point the webhook to `/api/webhooks/send` with the events delivered, bounced, complained, failed and suppressed. Without it, bounces and spam marks are not counted. |
| `AI_PROVIDER`, `AI_KEY`, `AI_MODEL` | Optional | Optional | The built in assistant. `openai`, `anthropic`, `gemini`, or `compatible` with `AI_URL`. Usage is counted for each account and shown at `/usage` and in the admin area. Set a spending limit at the provider |
| `OWNER_EMAIL` | Optional | Optional | The account that can become the first super admin at `/admin`. It also sees technical hints, such as which of these settings is missing |
| `ADMIN_SETUP_CODE` | Optional | Optional | 16 characters or more. Needed for the first super admin only while mail is not set up and the owner's address cannot be confirmed. Remove it afterwards |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` | Test keys | Live keys | Pro. The webhook is `/api/billing/webhook` with `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted` |
| `STRIPE_YEAR_PRICE_ID` | Optional | Optional | Pro for a whole year, equal to the yearly price at `/admin/plans`. Without it no year is offered |
| `STRIPE_TEAM_PRICE_ID` | Optional | Optional | The Team plan: a monthly price for each person, equal to the price of Team at `/admin/plans`. Without it the page says that Team is not on sale |
| `ASSET_BASE_URL` | Optional | Optional | Address of the built in images, when a CDN serves them |
| `GR8R_STAGE`, `DEMO_PRO_EMAIL`, `DEMO_PRO_PASSWORD` | Optional | Never | Pro for testing |

`.env.example` explains each one. After a change, deploy again.

## Legal texts

`/terms`, `/privacy`, `/refunds`, `/cookies`, `/template-license` and `/creator-agreement` show a full draft from `lib/site/legal-drafts.ts`, with the words "Draft, not in force yet". A super admin edits each one at `/admin/website`, Legal. A text can only be made final when no place marked OWNER TO DECIDE is left, and nothing is sold before Terms, Privacy and Refunds are final. The numbers in them, such as 14 days for a refund, are suggestions. They are listed under `PROPOSED` in the same file, and the owner confirms each one. When the software starts to keep something new, or uses another service, change the drafts too.

## Demo without an account

With `GR8R_STAGE=staging` a Preview shows **Open demo**. One click opens a Pro account without an email or a password, and each visitor gets their own. It answers 404 in production and wherever live Stripe keys are set.

With a database, the sign in page of such a site also lists four sample accounts, one for each right in a team. Their password is printed on the page. They are defined in `lib/server/people.ts`, and each sign in opens a new workspace.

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

`DATABASE_URL` alone decides where work is kept (`lib/server/storage.ts`):

| Server | Without `DATABASE_URL` | With it |
|---|---|---|
| Production | The build stops | PostgreSQL |
| Preview with `GR8R_STAGE=staging` | Demo storage in memory. The editor says "Saved on this device only" | PostgreSQL. The notice disappears by itself |
| Preview | Saving is off | PostgreSQL |
| Your computer | A local file in `.data` | PostgreSQL |

Neon, free plan, through Vercel:

1. Project, Storage, Create Database, Neon. Connect it to **Preview only**, without a prefix, so the variable is called `DATABASE_URL`.
2. Create a second one and connect it to **Production only**. A database that belongs to one of them refuses the other.
3. Leave the option that makes a database branch for each deployment off. Each branch would start with its own copy, and emails would seem to vanish between previews.
4. Deploy again. `/api/health` has to answer `{"ok":true}`.

Going back: remove `DATABASE_URL` from Preview and deploy again. The database itself is not touched.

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
