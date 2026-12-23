# Changelog

## Unreleased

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
