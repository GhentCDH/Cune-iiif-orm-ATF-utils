import { describe, it, expect } from 'vitest'
import ATFTokenizer from '../ATFTokenizer'
import type { ATFItemSign, ATFTokenizerOptions } from '../../types'

type Row = [part: string, column: number | undefined, line: number, word: number, sign: number, text: string]

const signItems = (atf: string, options?: ATFTokenizerOptions): ATFItemSign[] =>
  ATFTokenizer.flatten(new ATFTokenizer(options).tokenize(atf))
    .filter((item) => item.type === 'sign')
    .map((item) => item.signs[0])

const rows = (atf: string, options?: ATFTokenizerOptions): Row[] =>
  signItems(atf, options).map((s) => [s.partName, s.columnNumber, s.lineNumber, s.wordNumber, s.signNumber, s.text])

const lineNumbers = (atf: string): number[] =>
  new ATFTokenizer().tokenize(atf).parts.flatMap((p) => p.lines.map((l) => l.lineNumber))

const S_I2_LINE = '@obverse\n1.\t [a-na na]-s,i2-ir na-pi2-isz-tim ga-mi#-[li]- ia#'

describe('ATFTokenizer line numbers', () => {
  it('follows the ATF label across broken lines', () => {
    expect(lineNumbers('@obverse\n7. a\n$ 2 lines broken\n10. b')).toEqual([7, 10])
  })

  it('reads primed labels and keeps the label text', () => {
    const atf = "@obverse\n1'. a\n2'. b"
    expect(lineNumbers(atf)).toEqual([1, 2])
    expect(new ATFTokenizer().tokenize(atf).parts[0].lines[0].label).toBe("1'")
  })

  it('continues from the previous line when a label restarts', () => {
    expect(lineNumbers('@obverse\n5. a\n1. b')).toEqual([5, 6])
  })

  it('numbers a line without a numeric label after the previous one', () => {
    expect(lineNumbers('@obverse\na+1. a')).toEqual([1])
  })

  it('keeps labels that continue across surfaces', () => {
    expect(lineNumbers('@obverse\n1. a\n@bottom\n16. b')).toEqual([1, 16])
  })
})

describe('ATFTokenizer structure', () => {
  it('skips the text identifier line', () => {
    expect(rows('&P387804 = O.2191\n@tablet\n@obverse\n1. a')).toEqual([['obverse', undefined, 1, 1, 1, 'a']])
  })

  it('puts lines before any surface on the obverse', () => {
    expect(rows('1. a-na').map((r) => r[0])).toEqual(['obverse', 'obverse'])
  })

  it('trims surface names', () => {
    expect(rows('@reverse \n1. a')[0][0]).toBe('reverse')
  })

  it('treats seals as surfaces', () => {
    expect(rows('@seal 1\n1. ur-{gisz}GIGIR')).toEqual([
      ['seal 1', undefined, 1, 1, 1, 'ur'],
      ['seal 1', undefined, 1, 1, 2, '{gisz}'],
      ['seal 1', undefined, 1, 1, 3, 'GIGIR'],
    ])
  })

  it('ignores $ lines', () => {
    expect(rows('@obverse\n1. a\n$ ruling\n2. b').map((r) => r[2])).toEqual([1, 2])
  })

  it('returns an empty tablet for empty input or a header only', () => {
    expect(new ATFTokenizer().tokenize('').parts).toEqual([])
    expect(new ATFTokenizer().tokenize('&P1 = X').parts).toEqual([])
  })

  it('ignores translations', () => {
    const atf = '@obverse\n1. a-na\n@translation parallel en project\n@obverse\n1. To\n@reverse\n1. b'
    expect(rows(atf)).toEqual([
      ['obverse', undefined, 1, 1, 1, 'a'],
      ['obverse', undefined, 1, 1, 2, 'na'],
    ])
  })

  it('reads text again after a translation when a new object starts', () => {
    const atf = '@obverse\n1. a\n@translation labeled en project\n@(1) To\n@tablet\n@reverse\n1. b'
    expect(rows(atf).map((r) => r[5])).toEqual(['a', 'b'])
  })

  it('numbers lines per column', () => {
    expect(rows('@obverse\n@column I\n1. a\n2. b\n@column II\n1. c\n@reverse\n1. d')).toEqual([
      ['obverse', 1, 1, 1, 1, 'a'],
      ['obverse', 1, 2, 1, 1, 'b'],
      ['obverse', 2, 1, 1, 1, 'c'],
      ['reverse', undefined, 1, 1, 1, 'd'],
    ])
  })
})

describe('ATFTokenizer positions (from the live sign annotations)', () => {
  const at = (atf: string, text: string): Row | undefined => rows(atf).find((r) => r[5] === text)

  it('counts the constituents of E3(|UD.DU|)', () => {
    const atf = '@obverse\n1. ITI AB.<BA>.E3(|UD.DU|) 4(disz)?'
    expect(at(atf, 'UD')?.slice(3)).toEqual([2, 4, 'UD'])
    expect(at(atf, 'DU')?.slice(3)).toEqual([2, 5, 'DU'])
    expect(at(atf, '4(disz)?')?.slice(3)).toEqual([3, 6, '4(disz)?'])
  })

  it('counts a qualified determinative', () => {
    const result = rows('@obverse\n1. GU2# {ID2(|A.ENGUR|)}IM{d}MUSZ')
    expect(result.map((r) => r[3])).toEqual([1, 2, 2, 2, 2, 2])
    expect(result.map((r) => r[4])).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('counts SIPA(|PA.LU|) as two signs', () => {
    expect(at('@obverse\n1. DINGIR-SIPA(|PA.LU|) DUMU', 'DUMU')?.slice(3)).toEqual([2, 4, 'DUMU'])
  })

  it('counts the signs of a correction', () => {
    expect(at('@obverse\n1. ITI ZIZ2.AM3!(A.<AN>) MU', 'MU')?.slice(3)).toEqual([3, 5, 'MU'])
  })

  it('numbers a reordered pair in tablet order', () => {
    const atf = "@reverse\n11’. sza i-na ZIMBIR(|UD:KIB.NUN|)#{ki#} a-na E2.GAL "
    expect(at(atf, 'KIB')?.slice(3)).toEqual([3, 4, 'KIB'])
    expect(at(atf, 'UD')?.slice(3)).toEqual([3, 5, 'UD'])
    expect(at(atf, 'NUN')?.slice(3)).toEqual([3, 6, 'NUN'])
  })

  it('skips a bare pipe between words', () => {
    expect(rows('@reverse\n1. KU3?.BABBAR? | ir3-ra').map((r) => [r[4], r[5]])).toEqual([
      [1, 'KU3?'], [2, 'BABBAR?'], [3, 'ir3'], [4, 'ra'],
    ])
  })

  it('keeps the line after a correction', () => {
    const result = rows('@obverse\n1. [IN].PA3(|IGI.RU|).DE3.ESZ!(man)')
    expect(result.map((r) => r[5])).toEqual(['IN', 'IGI', 'RU', 'DE3', 'ESZ!(man)'])
  })

  it('keeps the line after s, and t,', () => {
    const result = rows(S_I2_LINE)
    expect(result.map((r) => r[5])).toEqual(['a', 'na', 'na', 's,i2', 'ir', 'na', 'pi2', 'isz', 'tim', 'ga', 'mi#', 'li', 'ia#'])
    expect(result.map((r) => r[3])).toEqual([1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4])
  })

  it('counts gaps unless disabled', () => {
    const atf = '@obverse\n1. {d}NIN.[...];-RE'
    expect(rows(atf).find((r) => r[5] === 'RE')?.[4]).toBe(4)
    expect(rows(atf, { gapsAsSigns: false }).find((r) => r[5] === 'RE')?.[4]).toBe(3)
  })

  it('passes the reading of constituents to the flattened sign', () => {
    const igi = signItems('@obverse\n1. IN.PA3(|IGI.RU|).DE3').find((s) => s.text === 'IGI')
    expect(igi?.reading).toBe('PA3')
  })
})

describe('ATFTokenizer offsets', () => {
  for (const [name, atf] of [['LF', S_I2_LINE], ['CRLF', S_I2_LINE.replace(/\n/g, '\r\n')]]) {
    it(`points signs and words into the source (${name})`, () => {
      const tablet = new ATFTokenizer().tokenize(atf)
      for (const line of tablet.parts[0].lines) {
        for (const word of line.words) {
          expect(atf.substr(word.characterPosition, word.text.length)).toBe(word.text)
          for (const sign of word.signs) {
            expect(atf.substr(sign.characterPosition, sign.text.length)).toBe(sign.text)
          }
        }
      }
    })
  }

  it('gives the same signs for CRLF and LF', () => {
    expect(rows(S_I2_LINE.replace(/\n/g, '\r\n'))).toEqual(rows(S_I2_LINE))
  })
})
