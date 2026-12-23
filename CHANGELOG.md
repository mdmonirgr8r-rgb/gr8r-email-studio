# Changelog

## Unreleased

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
