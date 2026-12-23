// Compares the tokenizer with all live sign annotations. Skipped unless ATF_DATA_DIR is set:
//
//   node scripts/fetch-annotations.mjs
//   ATF_DATA_DIR=public/data/annotations pnpm exec vitest run src/lib/__tests__/annotations.data.spec.ts --silent=false
//
// Set ATF_TABLETS_JSON to a data export (an array of { id, transliteration_atf }) to test the ATF
// of that export against the live annotations instead of the live ATF.
import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ATFTokenizer from '../ATFTokenizer'
import { normalizeSignText } from './annotationText'

type SignPosition = { type: string; side: string; lineIndex: number; charIndex: number }
type Body = { type: string; purpose?: string; value?: string } & Partial<SignPosition>
type AnnotationPage = { items: { body: Body[] }[] }

const dataDir = process.env.ATF_DATA_DIR
const tabletsJson = process.env.ATF_TABLETS_JSON
const MIN_RATIO = 0.9

const key = (part: string, line: number, sign: number, text: string): string =>
  [part, line, sign, normalizeSignText(text)].join('|')

function exportedAtf(): Map<string, string> {
  if (!tabletsJson) return new Map()
  const tablets = JSON.parse(readFileSync(tabletsJson, 'utf8')) as { id: string; transliteration_atf?: string }[]
  return new Map(tablets.filter((t) => t.transliteration_atf).map((t) => [t.id, t.transliteration_atf as string]))
}

describe.skipIf(!dataDir)('tokenizer against all sign annotations', () => {
  it(`matches at least ${MIN_RATIO * 100}% of the annotated positions`, () => {
    const dir = dataDir as string
    const fromExport = exportedAtf()
    const rows: { tablet: string; annotations: number; matched: number; ratio: string }[] = []

    for (const file of readdirSync(dir).filter((f) => f.endsWith('.atf')).sort()) {
      const id = file.slice(0, -'.atf'.length)
      const signsFile = join(dir, `${id}-signs.json`)
      if (!existsSync(signsFile)) continue

      const atf = fromExport.get(id) ?? readFileSync(join(dir, file), 'utf8')
      // Annotations do not carry the column yet, so positions in tablets with columns collide.
      if (/^\s*@column/mu.test(atf)) continue

      const tokenized = ATFTokenizer.flatten(new ATFTokenizer().tokenize(atf))
        .filter((item) => item.type === 'sign')
        .map((item) => item.signs[0])
      const found = new Set(tokenized.map((s) => key(s.partName, s.lineNumber, s.signNumber, s.text)))

      const page = JSON.parse(readFileSync(signsFile, 'utf8')) as AnnotationPage
      let annotations = 0
      let matched = 0
      for (const item of page.items) {
        const position = item.body.find((b) => b.type === 'SignPosition')
        const text = item.body.find((b) => b.purpose === 'transliterating')?.value
        if (!position || text === undefined) continue
        annotations++
        if (found.has(key(position.side as string, position.lineIndex as number, position.charIndex as number, text))) matched++
      }
      rows.push({ tablet: id, annotations, matched, ratio: annotations ? (matched / annotations).toFixed(2) : '-' })
    }

    const total = rows.reduce((sum, r) => sum + r.annotations, 0)
    const matched = rows.reduce((sum, r) => sum + r.matched, 0)
    console.table(rows)
    console.log(`matched ${matched}/${total} = ${(matched / total).toFixed(3)}`)

    expect(total).toBeGreaterThan(0)
    expect(matched / total).toBeGreaterThanOrEqual(MIN_RATIO)
  })
})
