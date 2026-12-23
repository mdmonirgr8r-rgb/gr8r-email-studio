# Moving people from Gr8r Elements

`npm run migrate:users` copies accounts and everything they made in Email Studio. Gr8r Elements is opened for reading only and stays as it is.

## What moves

| Moves | Stays behind |
| --- | --- |
| Accounts with their password and plan | Sessions: everyone signs in once |
| Emails, versions, comments, templates of their own, trash | OAuth logins of AI apps: connect them once more |
| Brand kits, collections, saved blocks, images | Icon collections, presets, saved icons |
| Connections, with keys sealed again for the new product | Payment events of Stripe |
| Campaigns, results, chats, API keys | Drafts that were never saved to an account. They are in the browser, under the old address |

Only people who used Email Studio are copied. Add `--all` for everyone. Demo accounts are left out.

## Before

1. Back up both databases, see `docs/deployment.md`.
2. Announce a time. Work saved in Elements after the copy is not in the new product.
3. Have both database addresses and both `CREDENTIALS_KEY` values at hand. They are read from the environment of this one command and stored nowhere. Without the old key, people enter their provider keys again.

## Run

Look first. This reads everything and copies nothing. It only creates the empty tables in the new database.

```bash
SOURCE_DATABASE_URL='...' SOURCE_CREDENTIALS_KEY='...' DATABASE_URL='...' CREDENTIALS_KEY='...' npm run migrate:users
```

Then copy.

```bash
SOURCE_DATABASE_URL='...' SOURCE_CREDENTIALS_KEY='...' DATABASE_URL='...' CREDENTIALS_KEY='...' npm run migrate:users -- --apply
```

Set the storage variables of the new product too (`BLOB_READ_WRITE_TOKEN` or `S3_*`), so the images go to the right place. When Elements keeps images in a private S3 bucket, add `SOURCE_S3_BUCKET`, `SOURCE_S3_REGION`, `SOURCE_S3_ENDPOINT`, `SOURCE_S3_ACCESS_KEY_ID` and `SOURCE_S3_SECRET_ACCESS_KEY`.

## How it is safe

* Every row is read back from the new database and compared with the source.
* Everything is one transaction. If one row differs, nothing is kept.
* A row that already exists is never overwritten, so a second run only adds what is missing.
* An address that already has an account in the new product is left out and reported.
* The report holds counts and ids, no addresses and no content.

## After

1. Sign in with an old account and open an email, an image and a campaign.
2. Existing Pro subscriptions are copied as they are. Changes to them only arrive when the Stripe webhook of the new product is set up with the same Stripe account.
3. Images in emails that were already sent point to the old address. Keep Elements running, or keep its `/api/email/assets` route, as long as those emails should show their pictures.

## Status

There is nothing to move today: the hosted Gr8r Elements preview has never had a database, so no accounts are stored there. The tool was proven on a real Gr8r Elements build of commit `7f39e5b` with its own PostgreSQL: four accounts and one of nearly everything, compared row by row, then signed in with an old password.
