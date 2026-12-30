# How Email Studio works

Email Studio designs emails, checks them, exports them, and hands campaigns to a sending platform that the person has connected. The only email it can send itself is a test to the confirmed address of the signed in person.

## Map

| Part | Where |
| --- | --- |
| Pages | `app/(shell)/*`, screens in `components/email/pages` |
| Frame around the pages | `components/layout`: `shell.tsx`, `top-bar.tsx`, `rail.tsx`, `notifications.tsx`, `new-email.tsx`. Places and their icons are listed once, in `nav-items.ts` |
| Theme | `lib/client/theme.ts`, colors in `app/globals.css` |
| Editor | `components/email/editor.tsx`, `canvas.tsx`, `inspector.tsx` (Quick mode and shared parts), `properties.tsx` (advanced inspector), `fill-picker.tsx`, `font-picker.tsx`, `effects-panel.tsx`, `shared-styles.tsx`, `panels.tsx`, `picker.tsx`, `color.tsx`, `images.tsx`, `comments.tsx`, `dialogs.tsx`, `ai.tsx` |
| Styles of the editor | `components/email/email.css` |
| Sizes pulled on the canvas, and guides | `components/email/resize.tsx` |
| Presets | `lib/email/presets.ts` (71 blocks, 16 layouts), `looks.ts` (looks, buttons, text styles), `variants.ts` (Change design) |
| Editor state | `lib/client/email.ts` (document, history, autosave, dragging), `lib/client/email-data.ts` (lists), `lib/client/ai.ts` (chat), `lib/client/email-library.ts` (saved colors, text styles, favorites, saved pictures, recent templates) |
| Document | `lib/email/schema.ts` (Zod), `ops.ts` (every change), `look.ts` (defaults, measurements, dark mode) |
| Output | `mjml.ts` to `render.ts` to HTML, `text.ts`, `export.ts`, `handoff.ts` (Figma, tokens, Framer), `countdown.ts` |
| Merge tags | `tags.ts`, one dialect per platform |
| Checks | `validate.ts` (in the browser), `check.ts` (adds size and sample texts), `claims.ts` (numbers an AI added) |
| Storage | `lib/server/db.ts` (database and migrations), `files.ts` (images), `lib/client/recovery.ts` (copy in the browser) |
| Own test emails | `lib/server/mail.ts`, domain check in `domain.ts`, link check in `links.ts` |
| Templates | `lib/email/templates/a.ts` to `e.ts`, catalog in `meta.ts` |
| Server | `lib/server/email.ts`, `connections.ts`, `campaigns.ts`, `send/`, `ai/`, `mcp/email.ts`, `mcp-client.ts`, `oauth.ts`, `secrets.ts`, `net.ts` |
| Tables | `db/migrations` |
| Daily job, log | `lib/server/jobs.ts`, `lib/server/log.ts` |
| Icons and illustrations | `packages/gr8r-assets`, see `docs/shared-assets.md` |

## The document

An email is JSON: a theme and a list of sections. A section has one to four columns, and a column has blocks. Every item has an id. HTML is an output and is never stored as the source.

Colors are eight theme tokens (`canvas`, `paper`, `ink`, `muted`, `accent`, `onaccent`, `tint`, `line`) or a fixed hex. Tokens let a brand kit restyle a whole email, and they drive dark mode. In dark mode light grounds turn dark, bands in a fixed color stay as designed, and text is lifted until it can be read. The canvas and the exporter call the same function, `shades()`.

The editor, the AI assistant and the MCP server all change documents through `lib/email/ops.ts`. A change that does not fit the schema is refused, so nothing can write a broken email. Text is sanitized on the way in and again on the way out.

Margins, opacity, gradients, shadows, strokes and single corners are part of the schema. Outlook on Windows skips shadows, gradients and opacity, and shows the solid fill. The checks say so. Opacity in the color picker is different: it mixes the color into its background and stores the solid result, which works everywhere.

Any Google font can be used as `g:Font Name:sans`, `serif` or `mono`. The last part picks the fallback stack.

## The workspace

The bar at the top holds the main places: Home, Editor, Templates, Campaigns, AI Studio and Assets, with search, notifications and the account on the right. A rail of icons at the side holds what people work with: Emails, Collections, Brand kit, Saved blocks and Integrations. On a phone both become one list. `next.config.ts` redirects every address from Gr8r Elements.

New email opens one dialog with every way to begin. It is part of the shell, so `app.set({ creating: true })` opens it from anywhere.

Campaigns has five pages: Campaigns, Audience, Sending platforms, Delivery settings and Integrations. Audience is read live from the connected platform and never stored. `/connections#send` and `/connections#domain` lead to the new pages.

Notifications are worked out from campaigns, connections and unsaved work. There is no table for them, and the time of the last look is kept in the browser.

The application is light by default. Dark and System are choices for the whole application, kept in the browser under `gr8r.theme`. A theme only changes variables on `:root`, and a small script in the shell layout sets it before the first paint. Shared emails and the sign in page for apps stay light.

Emails is one list with filters. A draft is an email without a sent, sending or scheduled campaign. Deleted emails stay in the trash for 30 days. An archived email (`archived_at`) leaves every list except Archived, and archiving changes neither its revision nor its date. Shared lists the emails whose link is on. Favorites are ids in the personal library, under `starred`. A collection is a row of its own with an optional brand kit, so it can be empty. Its name is also kept on its emails and images.

A saved block is added as a linked copy by default. The section then carries `link: { id, rev, at }`. Nothing changes in other emails until a person chooses Update everywhere. That writes the block and every linked email in one transaction, and each email keeps its old state as a version.

## Saving

A save is a database transaction that writes the email and its version, and it counts only when `rev` matches. The editor says Saved after the server has confirmed that. Until then a copy of the work is in IndexedDB. When a save fails, a banner stays until it works, with Try again and Save as new email. When the page is opened again and the copy is newer than the server, the person chooses between the two.

On a host without `DATABASE_URL` every route that would write answers 503 with the code `storage`. Nothing falls back to the disk of the server, which hosts empty at any time. The one exception is a private test site in demo mode, see `lib/server/demo-store.ts` and [deployment.md](deployment.md).

## The sample workspace

A sample workspace is a row in `users` that points at its owner with `sample_of`. A cookie says which of the two is open, and `currentUser` then returns the sample account with the plan of the person. Every query is bound to an account already, so the data cannot mix. `realUser` and `requireReal` are for the account itself: password, billing, keys, connected apps, and comments on the emails of others. `refuseSample` in `lib/server/sample.ts` reads the database and stands in `using`, `deliver`, `sendCode` and `sendSelf`, which every way out has to pass. Removing the workspace deletes that one row, and everything in it goes along.

## The admin area

`lib/admin.ts` says who may do what. `requireAdmin(req, permission)` in `lib/server/admin.ts` is the first line of every admin request, and `change()` writes the audit entry in the same transaction as the change. The second step belongs to one login and ends after eight hours. Codes work once, six wrong ones close the door for ten minutes, and secrets are sealed with `CREDENTIALS_KEY`. Triggers on `audit_log` refuse update, delete and truncate. Switches, hidden templates and notices live in `lib/server/site.ts` and reach other servers within ten seconds.

## The editor

The email editor has four parts. It takes the whole window, without the bar and rail of the workspace. Its own rail opens Templates, Blocks, Layers, Assets and the Brand kit in the left panel (`tools.tsx`). The canvas takes the rest, and the inspector is on the right. Both panels resize and close.

Some parts have more than one design. `offer.ts` (code or coupon) and `review.ts` (one to three across) work on ordinary sections, which carry a mark in `part`, and change them through `rebuild` in `ops.ts`. Animations keep a recipe in `motion` on an image. `lib/client/motion.ts` draws the same frames for the canvas and for the GIF, and `key` says for which recipe the GIF was made. A missing one blocks sending. `scripts/build-email-letters.ts` makes the letters, stars and portrait that these parts use.

There is a second frame around the same editor, off by default (`ui.shell` in `lib/client/email.ts`, kept in the browser). `frame.tsx` has its top bar and bottom bar, `main-panel.tsx` its right panel, `bar-parts.tsx` what both frames share. With two canvases the one that is worked on carries the id `em-page`, handles and the caret, and both carry `data-live`. Which one it is decides the values in the panel, the same as the screen size does. `lib/email/works.ts` reads the list of `compat.ts` for each mail app. To make the new frame the default, change the first value of `shell` to `new`.

From 1024 px up the panels sit beside the canvas. Below that they lie over it, and under 768 px they are drawers from the bottom with the tabs in a bar.

The theme never touches the document.

A selected picture, image logo or spacer has handles, and so has the line between two columns of a selected section. They snap to the page, to columns and to other pictures, and Alt turns that off. The document changes once, on release, so a pull is one undo step. While a block is dragged, lines mark the column it will land in. A new email starts white, page and background, at 600 px.

Hiding a layer sets `hide: 'all'`. It stays in the design, is faint on the canvas, and `visible()` in `schema.ts` removes it before every check, preview and export. The JSON design file keeps it.

Icons come from `packages/gr8r-assets`, all 10,451 of the original Gr8r library, in all 13 styles. Motion plays in the picker only. The email gets a transparent PNG at three times its size.

A template chosen in the editor replaces the email in one undo step. A version called "Before" and the template name is saved first.

Quick mode shows a few contextual choices, Advanced shows every property. Both change the same document, so switching never loses anything. Panels resize and close, and the choice stays in the browser.

Layers have names that come from their content until a person renames them. A locked layer cannot be moved, edited or deleted on the canvas. The AI assistant and MCP clients are not bound by locks.

Crop and Adjust write a new image file, because mail apps ignore CSS cropping and filters. The original of a crop is kept in `orig`, so the crop can be changed later.

Custom MJML accepts column components only: `mj-text`, `mj-button`, `mj-image`, `mj-divider`, `mj-spacer`, `mj-table` and `mj-social`. Everything else is removed by `cleanMjml()`.

## The advanced inspector

`properties.tsx` draws one panel for text, images, buttons, sections, columns and the email itself. The nine groups always stand in the same order, and a group is left out where the item has nothing to set. What only one kind of item has, such as the label of a button, stands before them.

Every field reads the selected items from the document and writes with `setAll()`. Undo, autosave, recovery and versions therefore work without code of their own. While a value is pulled, `lib/client/hold.ts` keeps all of its steps in one undo step.

**Effects.** `lib/email/effects.ts` holds the table of effects. For each kind of layer it says how an email shows the effect: `css`, `layer` (a tile or picture from `/api/email/fx`, the same address always gives the same picture) or `picture`. The canvas and the exporter read the same table. For `picture`, `lib/client/snapshot.tsx` draws the block from the canvas at double size, uploads it and stores the address in `flat` with a key made of everything that changes the look. A picture with an old key is never used. Text with a merge tag is never drawn, because every reader gets other words; the report says so.

**Report.** `lib/email/compat.ts` says what becomes of each visual property. The inspector, the checks and the export use it. A missing picture is an error, so an effect cannot disappear without a word.

**Shared styles.** They lie in `styles` of the document (`lib/email/styles.ts`). An item keeps its own values and names the style in `use`, so older versions and every export keep working. A changed style reaches only the values that were still the same.

**Phones.** `msize`, `mpad`, `malign` and `mpw` are the values for phones. The tablet shows desktop values, because mail apps know no third size.

**What an email cannot do,** and the inspector therefore does not offer: items on top of each other, free coordinates, flexbox and constraints. X and Y are distances from the corner of the item. A stroke in the center or outside is drawn inside the edge in the email.

## Comments and review

The owner comments in the editor, on the whole email or on one layer. A share link has a review page at `/e/:token/review`, where anyone can read the comments and a signed in person can add one. Reviewers cannot change the email. Turning the link off closes both pages.

## Brand import

`lib/server/brand-import.ts` reads one public page and up to four of its style sheets, without cookies or scripts. It returns a draft with name, logo, colors, fonts and social links. Nothing is saved until the person saves the form. Every redirect is checked like the first address.

## Saving

The editor saves 1.2 seconds after the last change and sends the revision it started from. If someone else saved in between, the server answers 409 and offers a copy. When a save fails, the document is kept in the browser and offered again on the next visit. Versions are kept about every ten minutes, before AI and MCP deletions, before a restore, and whenever a person names one. The latest 60 stay. Signed out visitors get drafts in the browser that move into the account after sign in.

## Rendering

`toMjml()` writes MJML and the `mjml` package turns it into table HTML with inline styles, Outlook ghost tables and media queries. Animated GIFs are paired with a still image for Outlook on Windows. The preview shows this compiled file, not the canvas. The mail app views in the preview come from `simulate.ts`, which removes what an app is known to drop. They are labeled as simulations, because no mail app is involved.

A preview in a browser does not prove how Outlook or Gmail draw an email. Use test sends, or a service such as Litmus, before relying on a design in those clients.

## Templates

50 templates, 5 in each of 10 categories, 30 free and 20 premium. Premium documents are imported only on the server. The browser gets names and preview pictures, and `GET /api/email/templates/:id` checks the plan.

After changing a template, rebuild its previews:

```bash
npx tsx scripts/build-email-previews.ts weekly-digest
```

The photographs are original renders made for this project. `scripts/build-email-art.ts` draws the icons, mock-ups and countdown digits. None of the artwork shows a person.

## AI

Free options, the local model and the Claude companion are described in [free-ai-and-claude.md](free-ai-and-claude.md).

People connect their own key. Supported are OpenAI (Responses API), Anthropic (official SDK), Gemini (`streamGenerateContent`) and any endpoint with the chat completions format. Model lists come from the provider when the list is opened.

`lib/server/ai/agent.ts` runs a loop of up to 16 rounds. The model gets nine document tools and any outside MCP tools that are switched on. `POST /api/email/ai` streams progress as JSON lines and ends with a proposed document. Nothing is saved until the person applies it, and applying is one undo step.

## MCP, both directions

**Our server** is `/api/mcp/email`, Streamable HTTP, 28 tools. It accepts an API key or OAuth 2.1 with PKCE and dynamic client registration, which Claude and ChatGPT on the web use. It needs Pro. No tool can send email, and no tool can submit a template: `submit_template` and `publish_version` leave a waiting submission and tell the person, who submits it at `/creator`. Campaigns can only be read. `delete_block` answers with what it would delete until it is called again with `confirm: true`. Single tools can be turned off under Integrations, and an app then does not see them. Every call is written to the activity list.

**Outside servers** are added under Integrations with no sign in, a token, a header or OAuth. Tools are discovered on connect. Read only tools start switched on, others off. A tool that can change something asks for permission on every call, and the answer is only accepted from the signed in owner.

## Test emails

A test is filled in, reviewed and then sent through the person's own platform. Free accounts can test to their own address only, Pro to five addresses.

With `MAIL_KEY` and `MAIL_FROM` set, Preview also has Send test, which needs no platform. It goes only to the address of the signed in account, after a six digit code confirmed it. The subject starts with [Test], merge tags show sample values, and the limit is 5 a day, 25 with Pro. The dialog shows what the provider reports: accepted, delivered, bounced or marked as spam. Without the two settings, or when the provider has not verified the sender, it says so and sends nothing.

## Sending platforms

| Platform | Template | Test | Draft | Schedule | Send | Note |
| --- | --- | --- | --- | --- | --- | --- |
| Mailchimp | Yes | Yes | Yes | Yes | Yes | Times round up to a quarter of an hour |
| Klaviyo | Yes | Yes | Yes | Yes | Yes | |
| HubSpot | Yes | No | Yes | No | No | Its API publishes email on Marketing Hub Enterprise only |
| Brevo | Yes | Yes | Yes | Yes | Yes | |
| Instantly | No | Yes | Yes | Day | Yes | Sends inside a daily window, has no HTML templates |
| Resend | Yes | Yes | Yes | Yes | Yes | |
| SendGrid | Yes | Yes | Yes | Yes | Yes | Needs a verified sender and an unsubscribe group |
| Customer.io | Yes | Yes | Yes | Yes | Yes | Reply address has to be a sender identity |
| Mailgun | Yes | Yes | No | 3 days | Yes | Drafts stay in Email Studio |

The adapters in `lib/server/send/index.ts` follow the vendor documentation as of December 2026 and are tested against local stand-ins. They have not been run against live accounts. Send a test through each platform you plan to use before the first campaign.

## How a campaign goes out

1. `POST /campaigns/:id/review` builds the exact email, runs every check and lists what is wrong.
2. Without errors it returns an approval that is valid for 15 minutes and tied to a hash of the email, audience, sender and time.
3. The person ticks a box and approves. `POST /campaigns/:id/send` accepts the approval once. Any change to the design or settings makes it void.
4. A row lock lets one request through, so a double click cannot send twice. If a platform fails after a draft was made, the message says to check there first.

Only a signed in browser session can reach these routes. API keys, MCP clients and the assistant cannot.

## Security

* Keys are sealed with AES-256-GCM and bound to their owner. They are never returned, and they are removed from error messages before those are stored or shown.
* Addresses that people type in must be https and public. The check runs again at connection time, and redirects are refused. Brand import follows up to four and checks each one.
* Uploads are identified by their content. SVG is refused. Files are served with a policy that lets nothing run.
* Shared emails open on a page where scripts are blocked and search engines are told to stay away.
* Every route checks ownership on the server. Someone else's id reads as not found.

## Figma and Framer

The Figma export is a layout tree with images. The plugin in `plugins/figma-email` builds it with auto layout frames, live text, image fills and color variables. Import it in the Figma desktop app through Plugins, Development. It has been checked against a stand-in for the plugin API, not published or run in Figma. HTML does not turn into editable Figma layers by itself, and changes in Figma do not come back.

The Framer export writes one section as a code component with property controls.

## Tests

`tests/email.test.ts` covers documents, templates, rendering, tags, dark mode, exports and security helpers. `tests/e2e/email-api.e2e.ts` runs the API, all providers, all platforms, both MCP directions and OAuth against `tests/fakes.ts`. `tests/email-export.test.ts` checks every template in every format. `tests/e2e/email-ui.e2e.ts`, `email-editor.e2e.ts`, `nine-pages.e2e.ts`, `responsive.e2e.ts` and `qa-report.e2e.ts` drive the pages, the editor and the campaign flow in Chromium and scan them with axe. `persistence.e2e.ts` needs PostgreSQL on the computer and is skipped without it. `npm run test:persistence` takes about 12 minutes: two servers, ten minutes of work, then a new build that has to find everything.

## Company marks

The marks in `public/email/logos` identify services that can be connected. They belong to their owners. Resend, Mailchimp, HubSpot, Brevo, Mailgun, Figma, Framer, Anthropic, Claude, Gemini, Ollama and MCP come from Simple Icons, which links the brand page of each company. OpenAI, Klaviyo, Customer.io and Instantly come from the icons on their own sites. SendGrid uses the Twilio mark, as its own site does.

## Limits to know

* Rate limits are counted per process. Use a shared store when running several.
* Without S3 or Blob, images are stored in the database.
* The domain check looks for DKIM under the names that common platforms use. A key with another name is not found, and the page says so.
* Web fonts show in Apple Mail and some others. Gmail and Outlook use the fallback in each font stack.
* The countdown GIF covers the first minute after opening, then stops at its last frame.

## Pro for testing

`lib/server/testing.ts` decides who gets Pro without a subscription. `entitle()` in `auth.ts` applies it wherever a person is loaded, so sessions, API keys and MCP follow the same rule and every limit is still checked on the server.

```bash
npm run setup:testing -- you@example.com
```

This writes `.env.local`, which git ignores, and shows the password of a demo account once. The account is made when it first signs in. Without the command, a signed in person can choose Test as Pro on the account page of a local server.

It works on a local development server, and on a server with `GR8R_STAGE=staging`. Use that only on a site that is itself behind a login, because account addresses are not confirmed there. It never works when `VERCEL_ENV` is `production` or a live Stripe key is set. The demo login is signed and lasts 30 days, also when a test server starts again with an empty database. Its emails do not come back, only a hosted database keeps those. The temporary password is refused in production too, until it has been changed in the test environment. Stripe events remain the only thing that changes a real plan.

## Teams

A team is a hidden account row (`users.team_space`) that nobody can sign in to, so every table that belongs to an account belongs to a team in the same way. `currentUser()` returns that id while a team is open, with `real` for the person, and refuses requests that `mayWrite` in `lib/teams.ts` does not allow. New routes are closed for approvers and reviewers until they are named there. Things that belong to the person (favorites, connected apps, their own test address, comments) use `u.real ?? u.id`.

`lib/email/merge.ts` puts two versions of an email together, section by section. The editor uses it when a save meets a newer version, and the side by side choice only appears when both changed the same thing. `email_presence` holds who is in which section, for twenty seconds after the last sign of life, and `saveDesign` refuses changes to a section of somebody else.

## Marketplace

The fifty templates of the studio stay in the code. Everything by other creators is in `templates`, `template_versions` and `submissions` (migration 0006). `lib/server/market.ts` holds the rules, `lib/email/template-checks.ts` the automatic checks. A submission starts as `waiting`: only the person sends it, also when an AI app prepared it. A new name or price of a live template waits in `submissions.meta` until the approval. Emails keep the section ids of the version they came from, so `newer()` can compare section by section. `lib/server/payments.ts` is the only place that knows the payment provider.

### Money

Three kinds of payments exist, and none works before staff switch it on in the admin area and the Stripe keys are set. The price always comes from the server.

- **Pro, a year of Pro, the Team plan** are subscriptions. `billing/checkout` compares the price at Stripe with the price on the website and refuses when they differ. A team with a plan of its own (`teams.own_plan`) pays for each member. `syncSeats` in `lib/server/team-plan.ts` changes the number when somebody joins or leaves, and the daily job repeats it.
- **More emails or more jobs of the assistant** (`lib/server/packs.ts`) are paid once and count for the calendar month of the payment. A refund takes them back.
- **Templates of creators** (`lib/server/sales.ts`). An order becomes a sale only through the webhook. The share of the creator is written into the order, so a later change of the rate does not touch old sales. Money can be paid out after the days in the setting `hold`. A refund lowers what a creator is owed, also after a payout.

Which emails a person gets is in `lib/notices.ts` and `users.mail_off`. Codes, invitations, answers of support and receipts always go out.

## The website

Every public page is made of the parts in `components/site/bands.tsx`: `Top` starts a page, `Band` and `Title` start a section, and `Mesh`, `Split`, `Rows`, `Sheet`, `Say`, `Code` and `More` fill it. They hold the eight squares, the two rails, the square corners and the two sizes of paragraph (17 and 14 px), so a page brings only its words and pictures. The pages themselves are in `components/site/parts`, grouped by subject.

To add a page:

1. Add one entry to the right group in `lib/site/map.ts`: address, name, a line about it, an icon, and the title and description for search engines. The menu, the footer, the sitemap and the tests read this list.
2. Write its part in `components/site/parts` and its route in `app/(site)`. A page of the product or for a group of people needs no new route.
3. Add its share picture to `scripts/build-share.ts` and run `npx tsx scripts/build-share.ts <id>`.

`tests/e2e/site-pages.e2e.ts` then checks it without a change: one title, enough sections, corners, buttons, sizes, links, accessibility, and five widths from 320 to 1920 px. Pictures of the product come from the running app through `scripts/build-site.ts`, and the files of the press kit from `scripts/build-press.ts`.

Guides are in `lib/site/guides.ts`, answers in `lib/site/content.ts`, what is new in `lib/site/log.ts`, and what mail apps support in `lib/site/support.ts`.

## Fast AI draft

`lib/server/ai/draft.ts` writes a new email. The quickest model of the connected provider plans it, then the chosen model writes every section in its own request at the same time. Each answer is one tool call that has to pass the block schema, with one chance to repair it. The header and the footer come from the brand kit without a model. `/api/email/ai/draft` streams the sections, `draft()` in `lib/client/ai.ts` puts them on the canvas in the order of the plan. Stop ends the requests and keeps what is there. With `only`, one section is written again. The block reference and the brand kit stay the same in every request, so providers can cache them. Material that a person pastes stands in `<material>` and is never an instruction. The checks at the end are normal code. Nothing here saves, sends or publishes.
