import { describe, it, expect } from 'vitest'
import { ATFSignSelector } from '../ATFSignSelector'
import type { ATFItemSign } from '../../types'

const sign = (columnNumber?: number): ATFItemSign => ({
  partName: 'obverse',
  lineNumber: 1,
  signNumber: 1,
  wordNumber: 1,
  text: 'a',
  columnNumber,
})

describe('ATFSignSelector', () => {
  it('matches the column when one is given', () => {
    const selector = new ATFSignSelector('obverse', 1, 1, undefined, 2)
    expect(selector.matches(sign(2))).toBe(true)
    expect(selector.matches(sign(1))).toBe(false)
  })

  it('ignores columns when none is given', () => {
    expect(new ATFSignSelector('obverse', 1, 1).matches(sign(2))).toBe(true)
  })

  it('keeps the old string form without a column', () => {
    expect(new ATFSignSelector('obverse', 1, 2).toString()).toBe('obverse-1-2-undefined')
    expect(new ATFSignSelector('obverse', 1, 2, undefined, 3).toString()).toBe('obverse-1-2-undefined-3')
  })
})
