# Separation plan

Gr8r Email Studio leaves Gr8r Elements and becomes a product of its own. This is an extraction, not a rewrite. Source: Gr8r Elements, commit `7f39e5b`. That repository, its deployments and its data are read and never changed.

## What the audit found

Starting from every Email Studio page and route and following each import, the product consists of 236 files. They fall into three groups.

| Group | Where in Elements | What happens |
| --- | --- | --- |
| Email Studio itself | `components/email`, `lib/email`, `app/(shell)/marketing`, `app/api/email`, `app/api/mcp/email`, `app/e`, `app/oauth`, `lib/server/*` without the icon routes, `public/email`, `plugins/figma-email` | Moved as it is |
| Original artwork | `packages/core` (icons, 13 styles, motion, renderer), `lib/content/illustrations.ts`, the logo, the design tokens | Becomes the versioned package `packages/gr8r-assets` |
| Shared by both products | shell, sidebar, account pages, client state, database start | Trimmed copy, see below |

Everything else stays in Elements: icon library pages, icon studio, avatars, 3D, components, Framer, Webflow, icon API, sounds.

## The five shared files that had to be cut

| File | Contained | Now |
| --- | --- | --- |
| `lib/server/db.ts` | Loads 10,451 icons into the database at start | No icons in the database |
| `lib/client/app.ts` | Saved icons, icon collections, presets, tracking | Account, notices, API calls |
| `components/pages/account.tsx` | Icon downloads and icon history | Email Studio plan and usage |
| `components/layout/*` | Navigation of Elements | Navigation of Email Studio |
| `components/ui.tsx` | Plays interface sounds | Silent |

## Decisions

1. **Addresses.** `/marketing/emails` is `/emails`. Every old path redirects.
2. **Interface sounds stay in Elements.** They are off by default there, they belong to the icon product, and none of them has passed the listening review that production requires.
3. **One clean first migration.** The new database starts with the final tables and without those of the icon product.
4. **A database of Elements is refused.** The app recognises it by its tables and does not start on it.
5. **Accounts are separate.** Users can be copied with their password hashes. Sessions are not copied, so everyone signs in again.
6. **Own encryption key.** Saved provider keys are opened with the old key and sealed with the new one during the copy. Neither key is stored.

## Order

1. Extract and make it run on its own.
2. Versioned asset package with checks and an update tool.
3. Migration tool, proven on two real PostgreSQL servers.
4. The complete test suite of Email Studio on the new code.
5. New repository, new Vercel project, new storage and database.
6. Copy user data, then point people to the new address. Elements keeps working through all of it.

## Way back

Nothing is removed from Elements. If the new product has to stop, people continue in Elements with the data they had there.
