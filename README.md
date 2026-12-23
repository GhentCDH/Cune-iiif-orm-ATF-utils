# atf-cuniform-utilities

This contains TypeScript functions which help when working with [ATF](http://oracc.museum.upenn.edu/doc/help/editinginatf/), a semi-standardized text markup format used by the [Cuneiform Digital Library Initiative](https://cdli.ucla.edu) as a way to transcribe the contents of [cuniform](https://en.wikipedia.org/wiki/Cuneiform) tablets.

More specifically it contains a tokenizer to split ATF contents into separate characters. See [here](https://gitlab.com/fcgl/annotator-showcase/-/blame/main/js/annotatorfunctions.js?page=2#L1098) and [here](https://github.com/ElectronicBabylonianLiterature/ebl-frontend/tree/4644dee9118484aa675cd37c3b6230e015760d86/src/transliteration/domain) for similar projects. https://github.com/cdli-gh

https://cdli.mpiwg-berlin.mpg.de/search?f[provenience][]=Sippar-Amnanum%20(mod.%20Tell%20ed-Der)

![Screenshot of the atf viewer](./media/atf.png)


## ATF files

The [Cuniform Digital Library Initiative](https://cdli.mpiwg-berlin.mpg.de/) is a great resource and has a collection of ATF files. To export the ATF data into a single file call the following using the [CDLI API client](https://github.com/cdli-gh/framework-api-client):

````bash
npm install -g https://github.com/cdli-gh/framework-api-client
npx cdli export \
  --host https://cdli.mpiwg-berlin.mpg.de/ \
  --entities inscriptions \
  --format atf \
  --output-file artifacts.atf
````

## Installation

```sh
pnpm add @ghentcdh/cune-iiif-orm-atf-utils
```

`vue` (^3.5) is a peer dependency.

## Usage

```ts
import { ATFTokenizer, ATFTextTokenizer, ATFSignSelector } from '@ghentcdh/cune-iiif-orm-atf-utils'
import type { ATFItem, ATFTablet } from '@ghentcdh/cune-iiif-orm-atf-utils'
import '@ghentcdh/cune-iiif-orm-atf-utils/style.css'
```

- `ATFTokenizer` is the Vue component. Props: `atf`, `level` (`sign`, `word`, `line` or `part`), `activeSignSelectors`, `hoveredSignSelectors`, `entities` and `options` (tokenizer options, see below). It emits `click`, `mouseenter` and `mouseleave` with an `ATFItem` for elements at the current `level`, and `tokenized` with all items. It doesn't keep track of selection itself: turn the emitted items into `ATFSignSelector`s and pass them back as props. Override the `atf_*` CSS classes (`atf_hovered`, `atf_active`, `atf_named_entity`, …) to restyle it.
- `ATFTextTokenizer` is the tokenizer class: `new ATFTextTokenizer(options?).tokenize(atf)` returns an `ATFTablet` (part → line → word → sign), and `ATFTextTokenizer.flatten(tablet)` returns `ATFItem`s.
- `ATFSignSelector` addresses a part, line, word or sign: `new ATFSignSelector(partName, lineNumber?, signNumber?, wordNumber?, columnNumber?)`. Without a `columnNumber` it matches any column.

Options (`ATFTokenizerOptions`):

| Option | Default | Meaning |
|---|---|---|
| `gapsAsSigns` | `true` | Count a gap `[...]` or `…` as one sign position. |

Signs, words and lines carry an optional `columnNumber` when the surface has `@column` lines. Lines carry `label`, the line number as written in the ATF (`1'`, `11’`). A sign that is a constituent of a compound qualifier carries the `reading` it belongs to (`PA3` for `IGI` in `PA3(|IGI.RU|)`).

**Changed after 0.0.3:** `lineNumber` is taken from the ATF label instead of counting lines, and sign and word numbers follow the counting rules below: gaps count by default, compounds are split into their constituents, and `;` and `/` no longer split words. `ATFItemSign.text` and the `content` of sign items are the bare sign, without separators. Part names are lowercased and trimmed. `@translation` blocks are skipped. The `tokenizr` dependency is gone.

Importing from `src/` (for example `…/src/components/ATFTokenizer.vue` or `…/src/lib/ATFSignSelector`) still works for existing consumers, but is deprecated: those files are compiled with the consumer's own TypeScript settings. Use the package root instead.

## Development

```sh
pnpm install
pnpm dev                # demo app (demo/), loads public/data/tablets.json
pnpm test:unit          # vitest
pnpm type-check
pnpm lint
pnpm build              # type-check + library build to dist/
```

`public/data/tablets.json` is not in the repository; the demo needs a local copy.

To check the tokenizer against all live sign annotations:

```sh
node scripts/fetch-annotations.mjs              # writes public/data/annotations/ (gitignored)
ATF_DATA_DIR=public/data/annotations pnpm exec vitest run src/lib/__tests__/annotations.data.spec.ts --silent=false
```

It prints a table per tablet and fails below 90% matched positions. Set `ATF_TABLETS_JSON=public/data/tablets_new.json` to test the ATF of a data export instead. `node scripts/extract-annotated-lines.mjs public/data/annotations` lists difficult lines with their annotations, as candidates for `src/lib/__tests__/annotatedLines.fixture.ts`.

## Releasing

Bump `version` in `package.json`, then push a matching `vX.Y.Z` tag. The `Publish to npm` workflow tests, builds and publishes the package. It needs an `NPM_TOKEN` repository secret.

## How positions are counted

The tokenizer is not an ATF parser or validator. It finds the surfaces, lines, words and signs of a CDLI/ORACC ATF text, and is lenient with what it does not know: an unknown character becomes part of the current sign, an unclosed bracket ends at the end of the word, and nothing throws. The positions follow the way the Cune-IIIF-orm annotators counted the signs on the tablet.

**Surfaces.** `@obverse`, `@reverse`, `@top`, `@bottom`, `@left`, `@right`, `@edge`, `@face …`, `@surface …` and `@seal N` start a part. The name is lowercased and trimmed (`@reverse ` → `reverse`, `@seal 1` → `seal 1`). Objects (`@tablet`, `@envelope`, …), headings, `$` state lines, `#` comments, `&` identifiers and `>>`, `//`, `==` lines are skipped. Text before any surface goes to `obverse`.

**Columns.** `@column N` (arabic or roman) sets `columnNumber` on the following lines and restarts the line numbers.

**Line numbers.** `lineNumber` is the number in the ATF label (`3.`, `3'.`, `3’.` → 3), because the annotators used the ATF's numbering. When a label has no number (`a+1.`) or is not higher than the previous line of the same surface or column, the line gets the previous number plus one. Numbering restarts per surface and per column. A line label without a period (`1 [...]`) is accepted.

**Words** are separated by spaces. A word that ends with a hyphen continues in the next one (`ga-mi#-[li]- ia#` is one word). `%akk`-style language switches and `&` cell markers are not words. Word numbers count the words of a line, from 1.

**Signs.** Sign numbers count the signs of a line (not of a word), from 1.

| ATF | Signs | Rule |
|---|---|---|
| `a-na`, `EN.ZU` | 2 | `-` `.` `+` `:` and `;` separate signs |
| `mu:un`, `ZIMBIR(\|UD:KIB.NUN\|)` | 2, 3 | a pair joined by `:` is written in the other order on the tablet, so their numbers are swapped (un = 1, mu = 2) |
| `{d}EN.ZU` | 3 | a determinative is a sign |
| `{pn,d}MAR.TU` | 4 | each member of a determinative list is a sign |
| `PA3(\|IGI.RU\|)`, `\|UD.DU\|` | 2 | a compound gives one sign per constituent of `.` and `:` |
| `\|AN&AN\|`, `\|GA2×AN\|` | 1 | other compound operators (`× & % @ +`) make one sign |
| `AM3!(A.<AN>)` | 2 | a correction counts the signs in its parentheses |
| `usz!(is)`, `3(u)!(4(u))`, `NE!` | 1 | |
| `szu(KU)`, `1(u)`, `1/2(disz)` | 1 | a qualified sign or number is one sign |
| `ni/ir`, `ZU/LIL2`, `5(disz)/ia2` | 1 | alternatives are one sign |
| `s,i2-ir`, `t,u3` | 2, 1 | `s,` and `t,` are letters; any other comma separates signs |
| `{d}DA.GAN;-ma-lik` | 5 | `;` (a line break inside a word) separates signs |
| `<BI>`, `<<HI>>`, `[a]-na`, `x` | 1, 1, 2, 1 | brackets do not change the count |
| `[...]`, `…` | 1 | one position, unless `gapsAsSigns` is `false` |
| `:` (on its own) | 1 | a word divider is a sign |
| `\|` (on its own) | 0 | a bare pipe is not a sign |

`[object=…]…[/object]` tags are ignored. Flags (`# ? ! *`) stay with their sign. Both ASCII (`sz`, `s,`, `h`) and Unicode (`š`, `ṣ`, `ḫ`, subscript digits) transliterations work.

Some ATF writes a sign in a way that hides how many signs are on the tablet. The tokenizer cannot know, so write it explicitly:

- a sign name for several signs: `BURANUN` → `BURANUN(|UD.KIB.NUN|)`, `MARDUK` → `AMAR.UTU`,
- a bare reading for a compound: `PA3` → `PA3(|IGI.RU|)`,
- an alternative of several signs: `e-e/ia-ia` → `e/ia-e/ia` (`/` applies to one grapheme),
- an editorial note written as signs: `(la2-x?)` → move it to a `#` comment line,
- a surface written as a comment: `#reverse` → `@reverse`.

## Examples of special ATF instances 

1.	 example of character divider: `na-bi-{d}EN.ZU`, the combination of -{ is only one character divider.
2.	example of compound verbs: `PA3(|IGI.RU|)` or `E3(|UD.DU|)` - note the pipes within parentheses. We have to annotate both because the annotations need a goal and we still need to refer to the correct reading of a sign.
3.	example of missing or too many signs: we use `<x>` to indicate sign(s) we think is/are missing or `<<x>>` to indicate sign(s) that we think is/are wrongly put in, the missing signs will not be annotated but they still typically have an index, whereas the ones that are wrongly there will be annotated and also still have an index.
4.	example of word mixing: the rule is that hyphens split syllables or words within Proper nouns, whereas dots split different signs part of a word in logographic writing. Syllables are written with lower case letters, logograms with upper case letters. One typical confusion is that in Proper nouns two words written with logographic writing can be split by hyphens if they each refer to two individual words, e.g. `{d}EN.ZU` for the god Sîn, but `{d}EN.ZU-ZI` for the personal name Sîn-napišti (`ZI` = `napišti`).
5.	example of ambiguity for upper case: most upper case written signs are logograms, but some are uncertain readings for a sign, i.e. we can see what sign it is, but we don’t know how to understand it.

## Important ATF flags

* `#` = partial breakage, all signs after each other that are followed by a # will be parsed in classical publications to start and end with upper-half square brackets, e.g. ITI NE#.NE#.GAR# U4.5(disz).KAM parses to ITI ⸢NE.NE.GAR⸣ U4.5(disz).KAM. Most often these signs will also be annotated but sometimes they won't, depends on how bad the breakage is.
* `!` = corrected reading, is often followed by a parentheses with the original wrong reading, e.g. na!(u4), the value we read is 'na' but on the tablet we see 'u4'.
* `?` = uncertain identification of a sign
* `[]` = complete broken of section, can contain signs, e.g. [IGI {d}]EN.ZU-ZI DUB.SAR, the signs within square brackets are never annotated. Can also just be [...] to indicate that the break contains things we can't estimate, sometimes they also contain a number of x's indicating a number of signs we assume to be there, e.g. [IGI x-x-x-x] DUB.SAR.
* `<>` = signs that should be added, see above
* `<<>>` = signs that should be removed, see above
* `/` = we don't know which of the following signs to read, but it should be one of these.



## Credits

Development by [GhentCDH - Ghent University](https://www.ghentcdh.ugent.be/).

Funded by the [GhentCDH research projects](https://www.ghentcdh.ugent.be/projects).