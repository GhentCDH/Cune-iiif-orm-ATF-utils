import { describe, it, expect } from 'vitest'
import { classifyLine } from '../atf/lines'

describe('classifyLine', () => {
  it.each([
    ['@obverse', 'obverse'],
    ['@reverse ', 'reverse'],
    ['@Reverse', 'reverse'],
    ['@reverse?', 'reverse'],
    ['@obverse!*', 'obverse'],
    [' @reverse', 'reverse'],
    ['@seal 1', 'seal 1'],
    ['@left', 'left'],
    ['@edge a', 'edge a'],
    ['@surface x', 'surface x'],
  ])('%j is surface %j', (line, name) => {
    expect(classifyLine(line)).toEqual({ kind: 'surface', name })
  })

  it.each([
    ['@column 1', 1],
    ['@column II', 2],
    ["@column 3'", 3],
    ['@column iv', 4],
  ])('%j is column %i', (line, columnNumber) => {
    expect(classifyLine(line)).toEqual({ kind: 'column', columnNumber })
  })

  it.each([
    '@tablet', '@object', '@envelope', '@prism', '@bulla', '@fragment a', '@h1', '@colophon', '@date',
    '@witnesses', '@catchline', '@signature', '@summary', '@m=division paragraph', '@div x', '@end x',
    '$ ruling', '$ 2 lines broken', '# note', '#tr.en: x', '&P387804 = O.2191', '>>Q000001', '// x',
    '== x', '', 'illegible',
  ])('%j is ignored', (line) => {
    expect(classifyLine(line)).toEqual({ kind: 'ignored' })
  })

  it.each([
    ['1. a-na', '1', 1, 3],
    ["1'. a", "1'", 1, 4],
    ['11’. sza', '11’', 11, 5],
    ['4‘. x', '4‘', 4, 4],
    ['1.\t [a-na', '1', 1, 4],
    ['1 [...] x# szi?', '1', 1, 2],
    ['a+1. x', 'a+1', undefined, 5],
    ['1-2. x', '1-2', 1, 5],
    [' 1. a', '1', 1, 4],
  ])('%j is text with label %j', (line, label, labelNumber, textOffset) => {
    expect(classifyLine(line)).toEqual({ kind: 'text', label, labelNumber, textOffset })
  })
})
