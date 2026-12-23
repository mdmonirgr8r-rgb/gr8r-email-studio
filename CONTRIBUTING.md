# Working on Email Studio

This repository is on its own. Issues, branches, pull requests and releases of Gr8r Elements do not belong here, and the other way round.

## Branches

* `main` is what is live. No direct pushes, only reviewed pull requests with green checks.
* `feature/...` and `fix/...` start from `main` and stay short.

## Before a pull request

```bash
npm run typecheck && npm test && npm run build && npm run test:e2e
```

* A new database change is a new file in `db/migrations`. A file that ran is never edited.
* Every route checks on the server whose data it touches.
* Nothing sends an email without a person approving it.
* No keys in code, issues or screenshots. `.env.local` is ignored by git.
* Icons come from `packages/gr8r-assets`. No other icon library, and no edits in that folder. A missing icon is drawn in Gr8r Elements first, see `docs/shared-assets.md`.
* Text in the interface is plain and short, in sentence case.

## Releases

1. Move the lines under Unreleased in `CHANGELOG.md` to a new version, and raise `version` in `package.json`.
2. Merge to `main` and tag it: `git tag v1.1.0`.
3. Make a GitHub release from the tag, with the text of the changelog.
