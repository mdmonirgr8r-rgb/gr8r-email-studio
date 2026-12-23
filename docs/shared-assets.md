# Shared assets

Icons and illustrations are drawn in Gr8r Elements. Email Studio has a copy in `packages/gr8r-assets` with a record of where it came from. Nothing is loaded from Elements while Email Studio runs, so neither product can break the other.

## Why a copy and not a package from a registry

A copy needs no registry, no token and no network during a build, and a review shows exactly what changes. The folder already has the shape of an npm package. Once both products update it often, publish it from Elements as `@gr8rstudio/assets` and replace the folder with a pinned version. The imports stay the same, because the code only uses `@gr8rstudio/core` and `@gr8rstudio/illustrations`.

## Bring in a new version

You need a local copy of the Gr8r Elements repository. It is only read.

1. See what would change.

```bash
npm run assets:update -- --from ../gr8r-elements --ref main
```

2. Take it over on a branch.

```bash
npm run assets:update -- --from ../gr8r-elements --ref main --apply
```

3. Run the tests, look at the editor, and open a pull request.

The tool draws every icon of both versions and compares the pictures. It lists what was added, removed and redrawn, and which redrawn icons are visible in Email Studio (`redrawnInUse`). It refuses an update that drops an icon, a style, an illustration or a function that Email Studio uses. To go back, revert the commit.

## Rules

1. Never edit `packages/gr8r-assets` by hand. The tests and every build on Vercel compare each file with the record.
2. An icon id is forever. In Elements, add a new one instead of renaming.
3. Use tags for versions in Elements, for example `assets-v1.1.0`, raise the version in `packages/core/package.json`, and pass the tag to `--ref`.
4. Emails that people made keep their pictures. An icon in an email is an image from the moment it is placed.

## Interface parts

Buttons, dialogs and fields (`components/ui.tsx`) were copied once and belong to this repository now. Sharing them would tie the two products together again. Design tokens are shared, in `tokens.css`.
