# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A small TypeScript + Vue 3 package for working with **ATF** (the transliteration markup used by CDLI/ORACC for cuneiform tablets). It tokenizes an ATF string into a part → line → word → sign tree and renders it with an interactive Vue component (`ATFTokenizer.vue`) that emits hover/click events at a chosen level and highlights selections.

It is packaged for npm as `@ghentcdh/cune-iiif-orm-atf-utils` (published by `publish.yml` on `v*` tags): a Vite library build (`dist/cune-iiif-orm-atf-utils.js`, `dist/style.css`, `.d.ts` files) from `src/index.ts`. The root exports the component as `ATFTokenizer` and the tokenizer class as `ATFTextTokenizer` (it is the default export of `src/lib/ATFTokenizer.ts`; renamed at the root because the names clash). `vue` is a peer dependency; `vue` and `tokenizr` stay external in the build.

Its main consumer, [Cune-iiif-orm-viewer](https://github.com/GhentCDH/Cune-iiif-orm-viewer), still installs this repo from GitHub (dependency key `cune-iiif-orm-atf-utils`, pinned by its lockfile) and **deep-imports raw sources**: `src/components/ATFTokenizer.vue`, `src/lib/ATFSignSelector`, `src/types` and `src`. The package keeps these working on purpose: `src/` ships in the package, and `exports` maps exactly these paths (exports don't resolve extensionless or directory paths on their own). Until the viewer moves to the package root:
- Don't move or rename those files, and keep the legacy `exports` entries in package.json.
- Any file under `src/` is compiled and type-checked by the viewer's toolchain, with the viewer's path aliases. Use `import type` for types and type every parameter.
- **Never use the `@/` alias in library code.** The consumer resolves `@` to its own `src/`. Use relative imports.
- Keep types in `.ts` files, not hand-written `.d.ts` files: the declaration build doesn't copy `.d.ts` inputs, so re-exports from them would be missing in `dist/`.

## Commands

The package manager is pnpm (`packageManager` in package.json). Node `^22.18` or `>=24.12`; CI uses 22.

```sh
pnpm install
pnpm dev                 # demo app (demo/, own config demo/vite.config.ts)
pnpm build               # type-check + build-only, run in parallel
pnpm type-check          # vue-tsc --build (project refs: tsconfig.app/node/vitest)
pnpm build-only          # library build to dist/ (build-demo builds the demo)
pnpm lint                # eslint . (lint:fix to autofix)
pnpm test:unit           # vitest, watch mode, jsdom environment
pnpm test:unit --run                                # single run (what CI does)
pnpm exec vitest run path/to/x.spec.ts -t "name"    # single file / single test
```

CI (`.github/workflows/ci.yml`) runs `type-check`, `lint`, `test:unit --run` and `build-only` on pull requests. Specs live in `src/**/__tests__/`. Pushing a `vX.Y.Z` tag runs `publish.yml`, which tests, builds and publishes to npm (needs the `NPM_TOKEN` secret; bump `version` first).

To check what consumers get, `pnpm pack` and install the tarball into a scratch project (with `skipLibCheck: false`), or into a copy of the viewer under the dependency key `cune-iiif-orm-atf-utils`. `build-only` must never copy `public/` (it holds the protected `tablets.json`): `copyPublicDir` is off for that reason.

The tooling follows the create-vue scaffold and matches the viewer: TypeScript 6, Vite 8, Vitest 5, ESLint 10 with `@vue/eslint-config-typescript`. If you regenerate configs, keep the deliberate deviations from the scaffold. They are commented in the config files: no `@` alias, no oxlint, no `noUncheckedIndexedAccess`, Node 22 tsconfig, and `_prev/**` ignored by ESLint and Vitest.

`type-check` now uses the same compiler and `@vue/tsconfig` as the viewer, which is the main consumer. A change that affects how the viewer resolves imports can still be checked against the viewer's own config: run `../Cune-iiif-orm-viewer/node_modules/.bin/vue-tsc -p <cfg> --noEmit` from the viewer directory. `<cfg>` is a throwaway tsconfig that `extends` the viewer's `tsconfig.app.json`, sets `include` to this repo's `src/`, sets `"composite": false` and `"noEmit": true`, and maps `paths."@/*"` to the viewer's `src/*`.

## Architecture

- **`src/lib/ATFTokenizer.ts`** (default export class). Built on the `tokenizr` lexer.
  - `setupRules()` registers regex rules. **Their order matters**: tokenizr tries them in order. Rules cover `@tablet` (ignored), `@part` names, `$` lines, `&` identifiers, `#` comments, line numbers (`1.`, `1'.`, followed by spaces or tabs), signs (`{det}`, `1(u)`, a trailing `#`), `[...]`/`[…]` gaps (ignored), and word and sign separators.
  - `tokenize(atf)` walks the token stream and builds an `ATFTablet` tree, mutating "the last part/line/word". It assumes a part (`@obverse`, …) comes before any line and a line number comes before any sign. Input that breaks this crashes on `undefined`.
  - Line and word numbers are 1-based. They are positional (the array index + 1), not the line number written in the ATF. `signNumber` resets per line, not per word.
  - A sign's `prefix` is the raw text between it and the previous sign in the same word, so separators round-trip. `word.text` is rebuilt from the signs afterwards.
  - The static `flatten*` helpers turn tree elements into `ATFItem { type, content, signs: ATFItemSign[] }`, a flat, serializable form that is emitted to consumers.
- **`src/lib/ATFSignSelector.ts`** (named export). This is how the host app addresses an element: `(partName, lineNumber?, signNumber?, wordNumber?)`. The undefined fields mark the level: part = only `partName`; line = +`lineNumber`; word = +`lineNumber`, `wordNumber`; sign = +`lineNumber`, `signNumber`.
- **`src/components/ATFTokenizer.vue`**. Props: `atf`, `level` (`sign|word|line|part`), `activeSignSelectors`, `hoveredSignSelectors`, `entities` (named entities keyed by `atf_form`). It re-tokenizes in a `computed`, emits `tokenized` with the flattened items, and emits `click`/`mouseenter`/`mouseleave` with an `ATFItem` only for elements at the current `level`. It **does not own selection state**: the host turns emitted items into selectors and passes them back as props (see `demo/App.vue`'s `itemToSelector`). Highlighting is done with the CSS classes `atf_<type>`, `atf_active`, `atf_hovered` and `atf_named_entity`, which consumers may override.
- **`src/types/`**. `CuniformTypes.ts` has the internal tree types (`ATFElement` and its subtypes, each with `characterPosition` into the source string) and the external types (`ATFItem`, `ATFItemSign`, `ATFNamedEntity`). They are re-exported by `src/types/index.ts`.
- **`demo/`** is a dev harness only, not shipped. It imports the library from `../src` (the public entry). It fetches `public/data/tablets.json` (gitignored "protected data": an array of tablets with `id` and `transliteration_atf`) and `public/data/named_entities.json`. `demo/data/O_219.atf` is a sample tablet.

The README has notes on ATF conventions the tokenizer has to respect (determinatives `{d}`, compound signs `PA3(|IGI.RU|)`, `<x>`/`<<x>>`, flags `# ! ?`, `[...]` breaks, `/` alternatives). Read it before changing the tokenizer rules.

## Repo notes

- `_prev/` (untracked) holds parked experiments: a Chevrotain-based parser, `ATFParser.ts`, `ATFTokenIndexer.ts`, an older `App.vue`, and their specs. It is not part of the package. Don't import from it.
- `TODO` (in Dutch) lists design intentions for the component API.
- Open work is tracked in GitHub issues. The user asked to set #1 (a tablet producing an item with an empty sign list) aside for now.
