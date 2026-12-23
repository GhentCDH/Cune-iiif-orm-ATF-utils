import { describe, it, expect } from 'vitest'
import { splitSigns } from '../atf/signs'

const texts = (word: string, gapsAsSigns = true): string[] =>
  splitSigns(word, 0, { gapsAsSigns }).map((s) => s.text)

const CASES: Array<[string, string[]]> = [
  ['a-na', ['a', 'na']],
  // qualified compounds: one sign per constituent of the "beside" (.) and reordering (:) operators
  ['IN.PA3(|IGI.RU|).DE3.ESZ', ['IN', 'IGI', 'RU', 'DE3', 'ESZ']],
  ['E3#(|UD#.[DU]|)', ['UD#', 'DU']],
  ['SIPA(|PA.LU|)', ['PA', 'LU']],
  ['{ID2(|A.ENGUR|)}IM{d}MUSZ', ['A', 'ENGUR', 'IM', '{d}', 'MUSZ']],
  ['ZIMBIR(|UD:KIB.NUN|)#{ki#}', ['UD', 'KIB', 'NUN', '{ki#}']],
  ['|UD.DU|', ['UD', 'DU']],
  // other compound operators make one sign
  ['|AN&AN|-sze-me-a', ['|AN&AN|', 'sze', 'me', 'a']],
  ['|GA2×AN|', ['|GA2×AN|']],
  ['|DU&DU|', ['|DU&DU|']],
  ['|GI%GI|', ['|GI%GI|']],
  ['|LU2@LU2|', ['|LU2@LU2|']],
  ['|3×AN|', ['|3×AN|']],
  ['|GA2×(ME.EN)|', ['|GA2×(ME.EN)|']],
  ['|LAGAB+LAGAB|', ['|LAGAB+LAGAB|']],
  // corrections: count the signs in the parentheses
  ['AM3!(A.<AN>)', ['A', 'AN']],
  ['ESZ!(man)', ['ESZ!(man)']],
  ['usz!(is)-me', ['usz!(is)', 'me']],
  ['NE!', ['NE!']],
  // qualified signs, numbers and alternatives are one sign
  ['szu(KU)', ['szu(KU)']],
  ['1(u)', ['1(u)']],
  ['1/2(disz)', ['1/2(disz)']],
  ['5/6(disz)', ['5/6(disz)']],
  ['n(disz)', ['n(disz)']],
  ['a/2(disz)', ['a/2(disz)']],
  ['ni/ir', ['ni/ir']],
  ['dul/ku4/tu', ['dul/ku4/tu']],
  ['ZU/LIL2-GAL?.ZU?', ['ZU/LIL2', 'GAL?', 'ZU?']],
  // ; is an in-word line break
  ['{d}DA.GAN;-ma-lik', ['{d}', 'DA', 'GAN', 'ma', 'lik']],
  ['ni;', ['ni']],
  // determinatives
  ['{pn,d}MAR.TU', ['pn', 'd', 'MAR', 'TU']],
  ['{I#?}x#-a', ['{I#?}', 'x#', 'a']],
  // ASCII s, t, and the eBL comma joiner
  ['s,i2-ir', ['s,i2', 'ir']],
  ['at,-t,a-al', ['at,', 't,a', 'al']],
  ['ka,na', ['ka', 'na']],
  // Unicode
  ['ḫa-at', ['ḫa', 'at']],
  ['šu₂-a', ['šu₂', 'a']],
  ['5(diš)', ['5(diš)']],
  ['h\u032Ea-at', ['h\u032Ea', 'at']],
  // brackets are decoration
  ['[a-na', ['a', 'na']],
  ['na]-s,i2-ir', ['na', 's,i2', 'ir']],
  ['SAG.<BI>.1(disz).KAM', ['SAG', 'BI', '1(disz)', 'KAM']],
  ['{tug2}GU2.E3(|UD.DU|).<<HI>>.A', ['{tug2}', 'GU2', 'UD', 'DU', 'HI', 'A']],
  ['[object=1400_2500593_1]la-la-ti-ia[/object]', ['la', 'la', 'ti', 'ia']],
  // unknown characters stay in the sign, dividers are signs
  ['dingir§', ['dingir§']],
  [':', [':']],
  // unbalanced input never loses the tail
  ['PA3(|IGI.RU', ['IGI', 'RU']],
  // found in the live annotations
  ['U4.3(u)!(4(u)).KAM', ['U4', '3(u)!(4(u))', 'KAM']],
  ['5(disz)/ia2-a-im?', ['5(disz)/ia2', 'a', 'im?']],
  ['szu?–[...?]', ['szu?', '...?']],
  ['x#-[...?]', ['x#', '...?']],
  // flags after a split compound or a determinative stay out of the next sign
  ['|SZU.HA|#-a', ['SZU', 'HA', 'a']],
  ['|A.B|?', ['A', 'B']],
  ['{d}#-EN', ['{d}#', 'EN']],
  ['{pn,d}#', ['pn', 'd']],
  ['{d}#EN#.ZU#', ['{d}#', 'EN#', 'ZU#']],
]

describe('splitSigns', () => {
  it.each(CASES)('%j gives %j', (word, expected) => {
    expect(texts(word)).toEqual(expected)
  })

  it('counts a gap as one sign unless disabled', () => {
    expect(texts('{d}NIN.[...];-RE')).toEqual(['{d}', 'NIN', '...', 'RE'])
    expect(texts('{d}NIN.[...];-RE', false)).toEqual(['{d}', 'NIN', 'RE'])
    expect(texts('[…]')).toEqual(['…'])
    expect(texts('[…]', false)).toEqual([])
    expect(texts('x#-[...?]', false)).toEqual(['x#'])
  })

  it('numbers a pair joined by : in the order it is written on the tablet', () => {
    const options = { gapsAsSigns: true }
    const zimbir = splitSigns('ZIMBIR(|UD:KIB.NUN|)', 0, options)
    expect(zimbir.map((s) => s.text)).toEqual(['UD', 'KIB', 'NUN'])
    expect(zimbir.map((s) => s.order)).toEqual([1, 0, 2])
    expect(splitSigns('mu:un-du3', 0, options).map((s) => s.order)).toEqual([1, 0, 2])
    expect(splitSigns('a-na', 0, options).map((s) => s.order)).toEqual([0, 1])
  })

  it('does not count a bare pipe as a sign', () => {
    expect(texts('|')).toEqual([])
    expect(texts('||')).toEqual([])
  })

  it('records the reading of qualified constituents', () => {
    const options = { gapsAsSigns: true }
    expect(splitSigns('IN.PA3(|IGI.RU|).DE3', 0, options).map((s) => s.reading)).toEqual([
      undefined, 'PA3', 'PA3', undefined,
    ])
    expect(splitSigns('AM3!(A.<AN>)', 0, options).map((s) => s.reading)).toEqual(['AM3!', 'AM3!'])
  })

  it.each(CASES.map(([word]) => word))('round-trips %j and points every sign into it', (word) => {
    const start = 7
    const signs = splitSigns(word, start, { gapsAsSigns: true })
    expect(signs.map((s) => s.prefix + s.text + s.suffix).join('')).toBe(word)
    for (const s of signs) {
      expect(word.slice(s.start - start, s.start - start + s.text.length)).toBe(s.text)
    }
  })
})
