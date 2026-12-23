# Gr8r Email Studio

Design emails in a visual editor, keep them on brand, check them, export them, and send them through your own platform. A product of Gr8r Studio, independent of Gr8r Elements.

| Part | What it does |
| --- | --- |
| Editor | Drag and drop, layers, inline text, dark mode, phone view, autosave, versions, comments |
| Templates | 50 originals, 30 free and 20 with Pro |
| Brand kits, saved blocks, assets | Colors, type and logo in one place. Linked blocks change in every email at once |
| AI Studio | Your own Gemini, Claude, OpenAI or compatible key, a local model with Ollama, or Claude in Chrome |
| Campaigns | Review, approve, schedule and send through nine platforms |
| Export | HTML, text, JSON, MJML, ZIP, Figma, design tokens, Framer |
| MCP server | Lets AI apps work on your emails |

## Start

Node 22 or newer. Nothing else: without `DATABASE_URL` it runs on an embedded PostgreSQL in `.data`.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. Pro features for testing: `npm run setup:testing -- you@example.com`, or Test as Pro on the account page.

## Check

```bash
npm run typecheck && npm test && npm run build
```

```bash
npm run test:e2e
```

The browser tests need the build and Playwright with Chromium. The storage tests need PostgreSQL on the computer and are skipped without it.

## Where things are

```
app/                    Pages and API routes
components/email        Editor and pages
lib/email               The document, templates, rendering, export, checks
lib/server              Database, accounts, sending, AI, jobs, log
packages/gr8r-assets    Original Gr8r icons, illustrations and tokens. Never edited here
db/migrations           The database, one numbered file for each change
plugins/figma-email     Figma plugin that builds an exported email with live layers
tests                   Unit and browser tests
```

## Documents

| | |
| --- | --- |
| `docs/architecture.md` | How it works |
| `docs/deployment.md` | Vercel, database, storage, settings, backup |
| `docs/shared-assets.md` | How a new icon version gets in without breaking anything |
| `docs/user-migration.md` | Moving people and their emails from Gr8r Elements |
| `docs/free-ai-and-claude.md` | AI without costs |
| `CONTRIBUTING.md` | Branches, reviews, releases |
| `SEPARATION_PLAN.md` | What was taken from Gr8r Elements, and why |

## License

Not open source. No license terms have been chosen, so all rights are reserved. See `LICENSE.md`.
