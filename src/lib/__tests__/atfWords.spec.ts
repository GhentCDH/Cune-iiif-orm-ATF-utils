import { describe, it, expect } from 'vitest'
import { splitWords } from '../atf/words'

describe('splitWords', () => {
  it.each([
    ['a-na {d}EN.ZU', ['a-na', '{d}EN.ZU']],
    ['ga-mi#-[li]- ia#', ['ga-mi#-[li]- ia#']],
    ['zu2?- lum?#-ta?', ['zu2?- lum?#-ta?']],
    ['IGI ar;-na-bu-um', ['IGI', 'ar;-na-bu-um']],
    ['im-ma-ia; DUMU', ['im-ma-ia;', 'DUMU']],
    ['a\t b ', ['a', 'b']],
    ['%akk a-na & b &2 c', ['a-na', 'b', 'c']],
  ])('%j splits into %j', (text, words) => {
    expect(splitWords(text, 0).map((w) => w.text)).toEqual(words)
  })

  it('reports absolute start offsets', () => {
    expect(splitWords('a-na {d}EN.ZU', 10).map((w) => w.start)).toEqual([10, 15])
  })

  it('keeps every word a substring of the text at its offset', () => {
    const text = ' ga-mi#-[li]- ia#  %sux b'
    for (const word of splitWords(text, 0)) {
      expect(text.slice(word.start, word.start + word.text.length)).toBe(word.text)
    }
  })
})
