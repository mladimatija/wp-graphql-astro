# ESLint 10 Migration

Migrated 2026-08-10, from ESLint 9.39.5 to 10.8.1.

`eslint.config.js` required **no changes**. The work was entirely in
`package.json`: two version bumps, one removal, and one peer override.

## What changed

```jsonc
// devDependencies
"eslint":      "^9.39.5"  ->  "^10.8.1"
"@eslint/js":  "^9.39.4"  ->  "^10.0.1"
"eslint-plugin-react": "^7.37.4"  ->  removed

// overrides
"eslint-plugin-import": { "eslint": "^10.0.0" }
```

`typescript-eslint`, `eslint-plugin-astro`, `astro-eslint-parser` and `globals`
were left untouched.

Net lockfile effect was a cleanup: 7 packages upgraded, 4 added, 36 removed.
Dropping `eslint-plugin-react` took `prop-types`, `jsx-ast-utils`,
`es-iterator-helpers` and friends with it; ESLint 10 removing eslintrc support
dropped `@eslint/eslintrc` and its `ajv` / `minimatch` subtree.

## Why each decision

### `eslint-plugin-react` was removed, not upgraded

It was declared in `devDependencies` but never imported by `eslint.config.js`
and referenced nowhere else in the repo. Its peer range caps at `eslint ^9.7`,
so it _looked_ like a hard blocker — but it was dead weight. Deleting it removed
the blocker for free.

If React-specific linting is wanted later, add it back only once it supports
ESLint 10, and actually wire it into `eslint.config.js`.

### `eslint-plugin-import` is overridden, not replaced

Version 2.32.0 is the latest release and still declares:

```
"eslint": "^2 || ^3 || ^4 || ^5 || ^6 || ^7.2.0 || ^8 || ^9"
```

That cap is **stale metadata, not a functional incompatibility**. Verified by
installing it against ESLint 10 and running the project's real config over
`src/**/*.{js,ts}`: clean, exit 0. The `overrides` entry exists purely to stop
npm failing the install with `ERESOLVE`.

**Caveat:** the override silences npm's only warning signal here. If a future
`eslint@10.x` release changes rule APIs, it will surface as a lint crash rather
than an install error. Preferred exit, in order:

1. Upstream ships ESLint 10 support — then drop the override entirely.
2. Migrate to `eslint-plugin-import-x` (see below).

### `eslint-plugin-import-x` was evaluated and deferred

The maintained fork explicitly supports `eslint ^10.0.0`. It is **not** a
drop-in. Migrating it requires:

- Rewriting `settings["import/resolver"]`. The fork's Rust resolver rejects the
  current `node.alias` object shape with
  `Failed to get Array length on NapiResolveOptions.alias`.
- Renaming the rule prefix throughout `eslint.config.js` (`import/*` ->
  `import-x/*`).
- Renaming two inline directives:
  - `src/scripts/process-templates.js:17`
  - `src/scripts/generate-service-worker.js:14`

Worth doing eventually, but it is a separate migration and was not a
prerequisite for ESLint 10.

## `eslint-plugin-astro` 3.x (unpinned 2026-12-06)

`eslint-plugin-astro` and `astro-eslint-parser` were held at 1.x during the
ESLint 10 migration. Both holds are gone: the plugin is on 3.2.3 and the
Dependabot `ignore` entries were removed.

Two things the original pin rationale got wrong, recorded here so they are not
rediscovered:

- **The peer set was never unsatisfiable.** `eslint-plugin-jsx-a11y` still caps
  at `eslint ^9`, but it is an _optional_ peer of `eslint-plugin-astro` (as are
  `eslint-plugin-jsx-a11y-x`, `typescript-eslint` and
  `@typescript-eslint/parser`). Only `eslint >=10` is required. Neither a11y
  package is installed, because this repo does not use the `jsx-a11y-*` configs.
- **The `.astro` parse failure was a config bug, not a compiler mismatch.**
  `eslint.config.js` set `parser: astroPlugin.parser`, an export that does not
  exist in 1.x or 3.x, so `.astro` files fell through to the TypeScript parser
  and failed with `1:2 Parsing error: Expression expected`.

What changed in `eslint.config.js`:

- `...astroPlugin.configs.recommended` is spread before the `astro` block. It
  registers the plugin, sets the parser for `**/*.astro`, resolves the
  TypeScript parser from `typescript-eslint`, and adds the processor that lints
  client-side `<script>` blocks as virtual `*.astro/*.ts` files.
- The manual `plugins`, `parser` and `parserOptions` entries were removed, along
  with the two `astro/*` rules that `recommended` already enables.
- `astro/valid-compile` was removed — deprecated in 3.0 in favour of
  `astro check`.
- `astro-eslint-parser` is no longer a direct dependency; the plugin brings it
  in (3.2.0, on the Rust `@astrojs/compiler-rs`).

Version 3.x requires Node `^22.22.3 || ^24.16.0 || >=26.3.0`, which excludes the
Node 25 line. CI and `.nvmrc` moved to Node 26 for this reason.

## Known limitation: `.astro` files are parsed but not yet linted in CI

All `.astro` files now parse, and `npx eslint "src/**/*.astro"` works. The
`lint:js` glob and `.lintstagedrc.json` still exclude `.astro`, because turning
it on surfaces four existing errors that need source changes first:

| Location                                    | Rule                                 |
| ------------------------------------------- | ------------------------------------ |
| `src/components/PostCard.astro:20`          | `@typescript-eslint/no-explicit-any` |
| `src/components/templates/Single.astro:45`  | `@typescript-eslint/no-explicit-any` |
| `src/components/templates/Single.astro:157` | `@typescript-eslint/no-unused-vars`  |
| `src/components/templates/Single.astro:158` | `@typescript-eslint/no-unused-vars`  |

The last two are in the Disqus client script: `message` and `disqus_config` are
assigned and never read. Once these are fixed, add `astro` to the `lint:js`
glob and an `eslint --fix` step for `*.astro` in `.lintstagedrc.json`.

CSS inside `.astro` files is linted by Stylelint via `lint:css`.

## Watch list

| Signal                                         | Unblocks                       |
| ---------------------------------------------- | ------------------------------ |
| `eslint-plugin-import` ships ESLint 10 support | Removing the `overrides` entry |

## ESLint 10 breaking changes relevant to this repo

Compliance was verified before migrating:

- **Node**: requires `^20.19.0 || ^22.13.0 || >=24`. `package.json` declares
  `>=24` and CI runs 25.x. Satisfied.
- **eslintrc removed**: no `.eslintrc*` files exist; already on flat config.
- **`eslint-env` comments now error**: none present in the codebase.
- **Three rules added to `eslint:recommended`** — `no-unassigned-vars`,
  `no-useless-assignment`, `preserve-caught-error`. Currently zero violations.
  New code can trip them; `preserve-caught-error` in particular wants
  `{ cause }` when rethrowing inside a `catch`.
- **Config lookup changed** to resolve upward from each linted file's directory.
  This matters because `lint-staged` passes absolute paths — verified working
  via the `.husky/pre-commit` path with `--fix`.
- Not applicable here, but removed in v10: `FlatESLint` / `LegacyESLint`
  classes, `context.getCwd()` / `getFilename()`, several `SourceCode` methods.

## Verification performed

- `npm install` resolves with no `ERESOLVE` and no peer warnings.
- `npm ls eslint` shows every consumer deduped onto a single `eslint@10.8.1`,
  with no stray v9 in the tree.
- `npm run lint` passes (`lint:css` and `lint:js`), exit 0.
- `npm test` — 60/60 passing.
- `lint-staged`'s absolute-path `eslint --fix` invocation passes and produces no
  source changes.
