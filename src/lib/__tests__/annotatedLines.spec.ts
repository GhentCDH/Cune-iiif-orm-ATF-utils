import { describe, it, expect } from 'vitest'
import ATFTokenizer from '../ATFTokenizer'
import { ANNOTATED_LINES } from './annotatedLines.fixture'
import { normalizeSignText } from './annotationText'

const key = (part: string, line: number, sign: number, text: string): string =>
  [part, line, sign, normalizeSignText(text)].join('|')

describe('sign positions match the live annotations', () => {
  it.each(ANNOTATED_LINES)('$tablet: $atf', ({ atf, signs }) => {
    const tokenized = ATFTokenizer.flatten(new ATFTokenizer().tokenize(atf))
      .filter((item) => item.type === 'sign')
      .map((item) => item.signs[0])
    const found = new Set(tokenized.map((s) => key(s.partName, s.lineNumber, s.signNumber, s.text)))

    const missing = signs.filter(([part, line, sign, text]) => !found.has(key(part, line, sign, text)))
    expect(missing).toEqual([])
  })
})
