import type { ATFItemSign } from "../types/CuniformTypes"


export class ATFSignSelector {
  partName: string
  lineNumber?: number
  signNumber?: number
  wordNumber?: number
  columnNumber?: number

  constructor(partName: string, lineNumber?: number, signNumber?: number, wordNumber?: number, columnNumber?: number) {
    this.partName = partName
    this.lineNumber = lineNumber
    this.signNumber = signNumber
    this.wordNumber = wordNumber
    this.columnNumber = columnNumber
  }

  toString(): string {
    const base = `${this.partName}-${this.lineNumber}-${this.signNumber}-${this.wordNumber}`
    return this.columnNumber === undefined ? base : `${base}-${this.columnNumber}`
  }

  isEqual(other: ATFSignSelector): boolean {
    return this.toString() === other.toString()
  }

  matches(sign: ATFItemSign): boolean {
    return (
      (this.partName ? this.partName == sign.partName : true) &&
      (this.lineNumber ? this.lineNumber == sign.lineNumber : true) &&
      (this.signNumber ? this.signNumber == sign.signNumber : true) &&
      (this.wordNumber ? this.wordNumber == sign.wordNumber : true) &&
      (this.columnNumber ? this.columnNumber == sign.columnNumber : true)
    )
  }
}
