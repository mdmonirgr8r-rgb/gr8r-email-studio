# Changelog

## Unreleased

* The whole website follows the home page now. Every page is made of the same parts (`components/site/bands.tsx`): bands on the eight squares, two rails, square corners, two sizes of paragraph, two kinds of button. Each page has its own order, its own words and its own pictures of the real product.
* A page for each part of the product, under `/features`: editor, brand kit, preview and checks, AI assistant, MCP server, export, integrations, campaigns, teams, and Figma and Framer. The page of the MCP server lists all 28 tools, says what an app may do and how to connect it. Four pages say what the product does for agencies, online shops, software teams and newsletters, under `/for`.
* The templates have an order. `/templates` shows one row for each of the ten kinds, with a search, filters and a chip for each kind. The page of a kind says when to send this email, what goes in and which first lines work, and the page of a template shows it on a desktop, a phone, in dark mode and in other mail apps.
* New pages: security, press kit with files of the logo, mail app support, and the rules for creators. The blog has guides, and the help center has ten more answers and a search. Short addresses such as `/mcp`, `/figma`, `/guides`, `/logo` and `/agencies` lead to them.
* The menu opens three panels: Product, Templates and Resources. The footer leads to every page. Both come from one list, `lib/site/map.ts`, and so does the sitemap: a new page is added there once.
* The logo is one letter on a plate, two shapes and one color. It is the same in the menu, the tab, the app, the share pictures and the files of the press kit. The sign above the title of the first screen is gone.
* Onboarding at `/welcome`, in the look of the website. Five short steps ask who somebody is, what they send first, where they send from and how their brand looks. The email beside the questions changes with every answer. Each step is saved, can be left out, and goes on where somebody stopped. The answers choose the first designs, the tab of the templates on Home and the platform of an export, and the account page changes them. Migration `0015_about` adds one column to `users` and changes nothing that exists.
* The way into an account has one question on each screen: six cells for a code, forgot password in three steps with a last page that says it worked, and the invitation to a team and the consent for an AI app in the same frame. Signing out leads to a page that says so. A page that fails shows a way on. "Start free" on the website leads to a new account, and common addresses such as `/register`, `/dashboard` and `/onboarding` lead to the right page.
* Four sample accounts on a test site, one for each right in a team: owner, admin, editor and reviewer. The sign in page lists them with their password, and a click fills the form. Every sign in opens a new workspace that only this visitor sees. Their codes show on the page, because nobody has their mailbox. On a production deployment they do not exist.
* Full drafts of all six legal texts, now with the template license and the creator agreement, a list of contents and the other texts one click away. They are not in force. What only the owner knows stays marked, and suggested numbers are listed under `PROPOSED` in `lib/site/legal-drafts.ts`.
* The product is called Letterplate now, after the slot in a door that every letter goes through. The name, the sign, the icon of the tab, the share pictures, the Figma plugin and all texts changed together, and "Powered by Gr8r Studio" stands on the website, on the account pages, in the app and under shared emails. Addresses, cookies and stored data keep their old technical names, so nobody loses a draft or a session.
* The first screen of the website has its warm squares back.
* One kind of first button and one kind of second button on the whole website, with one height, and one size for every paragraph. The three plans have their buttons on one line. While Pro is not on sale, its button leads to a question instead of being gray.
* Each part of the product tour says four things. Gmail, Apple Mail and Outlook on Windows have a tab each, with its own window, its own email and a list of what the app keeps, taken from the simulation. The four steps have new pictures, and the services show their real signs.
* A new public website, dark and drawn like a drawing board. Two lines run down every page, and each section starts at them with a square. Frames, buttons and fields have square corners, frames have a handle on each corner, and a light walks along their line. The first screen warms up where the pointer goes, and a film under it shows the editor at work. Below come the four steps, six designs on the grid, a glass that shows the same email in Outlook or Gmail, the check that repairs mistakes, the tools on a layer, a canvas with every part of the product, all eight exports with their real code, a globe with the services an email can go to, a first sentence for the assistant, the way from another AI app, and a library with search. The code on the page is part of a real export, and tests compare it, the numbers, the menu and the tool names with the product. Everything also works without WebGL, with the keyboard, and with less motion. The 404 page and the share pictures have the same look. The app keeps its own light or dark look.
* Pages for the whole way into an account, in the look of the website: sign in, sign up at `/signup`, forgot password at `/forgot`, and a new password at `/reset`. Beside the form lie four of the designs on the drawing board. A new password shows its rules and ticks them off, and the server checks the same rules: eight characters, not the own name or address, and not one of the common ones. Passwords that exist keep working.
* Forgot password. An email brings a code and a link, which work once, for ten minutes and five tries. The new password ends every open login and is confirmed by email. An address without an account gets the same answer on the page. It needs `MAIL_KEY` and `MAIL_FROM`, and without them the page says so and points to the contact form. Migration `0014_password_reset` allows the new purpose of a code and changes no row.
* The first sentence for the assistant can be typed on the website. It stays in the tab and waits in AI Studio, also after signing in.
* Tooltips stay on the screen, show their shortcut without a bracket, and name the icons of the closed menu. The keys of the canvas work right after a click on the dark mode button. A click on the picture of a template does what its button does.
* No page scrolls sideways at 320, 360 and 375 px. Names on Home and in Assets use two lines. The filters of Emails stay on one line from 1280 px up. The app keeps the look that somebody chose on the way over the website and back.
* One main address. In production, pages on every other host lead to `APP_URL` with a 308. The API, pictures and links inside sent emails answer on every host. Without `APP_URL` the main address is gr8r-email-studio.vercel.app.
* First drafts of the terms, the privacy policy, the refund policy and the cookie policy. They describe what the software does, mark every decision of the owner, and are not in force. A text with an open decision cannot be made final.
* With codes by email or Google switched on, nobody can sign up with a password any more. People who have one still sign in with it. Deleting an account also deletes the files of its pictures, and the counters of tries are cleared every day.

* A new email with AI appears section by section. A small model plans it, the sections are written at the same time, and each one is on the canvas as soon as it is ready. Stop keeps what is finished. One section can be written again without touching the rest. AI Studio takes pasted material and uses it for facts only.
* Six more tools for AI apps (28 in all): search the marketplace, create from a template, run the checks, prepare a submission, and ask the person to submit a template or a new version. An app cannot submit by itself.
* A marketplace for creators, under Templates. Creators join by invitation until "Open submissions" is switched on. A template goes through nine automatic checks, then a person approves it or sends it back with a reason. Its page shows it on a desktop, a phone, in dark mode and in the visitor's own brand, with license, version, changes and ratings from people who have it. A new version never changes an email that exists: its owner compares and takes all of it, some sections or nothing. Admins can go back to an older version. A retired template stays with the people who have it. Paid templates cannot be bought until a payment provider is chosen. Migration `0006_marketplace` only adds.

* Teams. A Pro account starts one at `/team` and invites people by link: owner, admin, editor, approver, reviewer. The server checks the role on every request, and whatever a role does not name is closed. Comments have answers and mentions, and the people named are told in the app, and by email when mail is set up. An approver approves or asks for changes, for exactly one version, and a team can only send an approved version. Whoever is in a section holds it, and work of two people on different sections is put together when it is saved. Migration `0005_teams` only adds.

* An admin area at `/admin`, with four roles: super admin, reviewer, finance and support. It asks for a code from an authenticator app, and the server checks the role on every request. Pages: Overview, People, Templates, System, Admins and an audit log that not even the database lets anyone change. For everyone else the address does not exist. Migration `0004_admin` adds two columns and five tables.

* "Load demo data" opens a sample workspace beside the real one: eight emails, 250 contacts at example.com, three campaigns, a report and a page of creator earnings. Every page says that it is sample data. The server refuses to send, connect, upload or share from it. One click removes all of it. Migration `0003_sample` adds a column and a table, and changes nothing that exists.

* A new account starts with two questions: what will you send, and your website. The site gives name, logo, colors and fonts, and three free templates show in that look. Both can be skipped, and Getting started on Home leads back to them.
* Four hints in the editor for the first email: write, add a block, look at the phone version, open Preview. Each one goes when its thing is done, and all of them can be skipped.

* The countdown has four designs, a time zone, words or nothing when the time is up, colors of its own in dark mode, and a deadline for each reader from a field of the mailing list. Nothing about the reader is stored. Emails that are already out get exactly the same clock as before.
* Customer reviews stand one to three across, with stars from one to five, a photo, a name and a link to the source. An email with the sample words, the sample portrait or the sample link cannot be sent.
* Four animations: slideshow, product spin, marquee and words one by one. They play on the canvas and become a GIF whose first picture says everything, because old Outlook shows only that one. The recipe stays on the image and can be changed.
* Discount code and coupon are two designs of one block. Emails from before keep what they have and can switch too.
* "Animate" on a picture starts with the whole picture, also with "Fade in".

* A new frame for the editor, off until a person turns it on under More actions, or with `?editor=new` in the address. Desktop and phone stand side by side and both can be edited. A bar at the bottom holds undo, screen size, dark mode, the hand and zoom. The right panel starts with five settings or fewer, says what Gmail, Apple Mail and Outlook do with a layer, and keeps every other setting under Advanced. Layouts show a small picture, and the last blocks used stand on top. "Back to the classic editor" is in the same menu. Emails and their HTML are the same in both.

* The preview opens as an inbox: sender, address, subject, preheader and date around the finished email, on a desktop and on a phone. What is missing is marked. Images can be switched off, and the email can be read as three sample readers.
* New layouts: mosaic, zigzag, cards 2 by 2, full bleed, inset card, timeline, one quarter and three quarters, icon row, header with menu. New blocks: checklist, callout, signature, star rating and QR code. The QR code is drawn on our own server.
* The statistics block starts with placeholders. Blocks show their pictures in the true proportions.

* Tests to yourself: 20 a day for everyone. When sending is not set up, people read "Test sending is not ready yet. Connect your own platform." Only the owner of the site sees what is missing.
* Pages for pricing, help, terms and privacy, with robots.txt and a sitemap. The legal text is a marked placeholder. The 404 page follows the theme.
* Web fonts are requested in exactly the weights an email uses. For all 50 templates a test compares weight, size and color of every text on the canvas with the finished email.
* A countdown shows on shared pages. The plain text view fills merge tags like the HTML. The export and the checklist read one list.
* Preview starts light, also on a dark computer. Sections with a strong color keep it in dark mode, which can be changed for each section. Filled buttons are never recolored.
* A template opens the editor at once. Home keeps its layout while it loads and shows no number that it does not know.
* New blocks use a darker step of the brand orange, so white labels can be read. The review blocks hold no invented person. Columns of one width are equal.
* Checks of one kind share a row, with the places behind it and a button that repairs all of them where no decision is needed.
* When two tabs change one email, both versions are shown side by side.
* Selection toolbars stay off the text, and the plus shows at the seam between sections. Glass, shader, 3D and blend modes are for pictures only.
* Marketplace shelves are the ten categories, with the same names everywhere. Trending counts people over seven days and waits for enough of them.

* "Saved" now means that a database has the email. A test site without one says "Saved on this device only", keeps a copy in the browser, and offers it on Home and Emails when the server has lost it. Before, that copy was deleted after the save.
* The save state reads "Saving", "Saved", "Saved on this device only" or "Not saved. Retry".
* New advanced inspector. Typography, Alignment, Spacing and distance, Layout, Position, Fill, Stroke, Effects and Export stand in the same order for every item, each group shows only what that item can do, and groups remember whether they are open. Properties can be searched, values can be pulled, and Shift steps by ten.
* Fills can be solid, linear, radial or, on sections, a picture. Gradients have up to eight stops with opacity and an angle. Letters can have a gradient too.
* Ten effects that can be stacked, ordered, hidden, copied and saved: inner shadow, drop shadow, layer blur, background blur, noise, texture, glass, shader, 3D transform and perspective. What mail apps cannot show is drawn as a picture when the email is previewed, exported, tested or shared. The effect stays editable.
* Shared styles for color, text, spacing, corners and effects. Change one, and everything that follows it changes. Values changed on one item stay.
* Font picker with previews, search, recent fonts and Google Fonts by name.
* Copy and paste of a look, one change on several items, and own values for phones.
* The Export group names what each item turns into in an email.
* Fonts added by name now load on the canvas too.

* Open demo: every Pro feature with one click, without an email or a password, also before there is a database. Test sites only.
* New application frame: a bar with the main places, search, notifications and account, and a rail of Gr8r icons. Light by default, with Dark and System for the whole application.
* Home is a workspace: recent emails with search, order and list view, folders, collections and a short row of templates. The banner is gone.
* New email is one dialog with eleven ways to begin.
* Templates is a marketplace with featured, trending, new, free and premium shelves and eleven categories. Trending shows only what has really been used.
* Emails can be archived and marked as favorites, and Shared lists the ones whose link is on. Migration `0002_archive` adds one empty column.
* Audience, Sending platforms, Delivery settings and Integrations are pages of their own. The old addresses still work.
* The editor has its own rail. Pictures, image logos, spacers and columns can be pulled to size on the canvas, with guides.

## 1.0.0

First version as a product of its own, taken from Gr8r Elements at commit `7f39e5b`.

* All nine pages, the editor, AI Studio, accounts and the MCP server, with the behavior they had.
* Own name, navigation, addresses, database, keys and storage. Every old `/marketing` address redirects.
* The original icons and illustrations as a versioned package, with a check and an update tool.
* A tool that moves people and their emails from Gr8r Elements.
* A daily job, structured logs and an error id for support.
* Interface sounds stayed in Gr8r Elements.

### Tested for this version

44 unit tests and 121 browser and API tests passed, among them all 50 templates in the editor and in every export format, 17 addresses at four window sizes signed in and out, accessibility with axe, the user migration, and ten minutes of work on two servers that a new build found again. A fresh clone installed, passed its unit tests and built without any file of Gr8r Elements. Not tested: real accounts at AI providers and sending platforms, and how Gmail, Outlook and Apple Mail draw the emails.
