import type { ATFItem, ATFLine, ATFPart, ATFSign, ATFTablet, ATFWord, ATFItemSign, ATFTokenizerOptions } from '../types/CuniformTypes';
import { classifyLine } from './atf/lines';
import { splitWords } from './atf/words';
import { splitSigns } from './atf/signs';

// Splits an ATF transliteration into parts (surfaces) → lines → words → signs.
// This is not a parser or validator: it only identifies the signs, and is lenient with input it does
// not know. See https://oracc.museum.upenn.edu/doc/help/editinginatf/ for the format, and the
// README ("How positions are counted") for the counting rules.

const DEFAULT_OPTIONS: Required<ATFTokenizerOptions> = { gapsAsSigns: true };

// Lines before any surface directive belong to the obverse (ORACC convention).
const IMPLICIT_SURFACE = 'obverse';

// An ORACC `@translation` block runs until the next text (`&`) or object (`@tablet`, ...).
const TRANSLATION_START = /^\s*@translation\b/iu;
const TRANSLATION_END = /^\s*(&|@(tablet|object|envelope|prism|bulla|fragment|composite)\b)/iu;

export default class ATFTokenizer {
    private options: Required<ATFTokenizerOptions>;

    constructor(options: ATFTokenizerOptions = {}) {
        this.options = { ...DEFAULT_OPTIONS, ...options };
    }

    /** Kept for compatibility; the tokenizer no longer logs anything. */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    setVerbose(verbose: boolean) {}

    tokenize(atfString: string): ATFTablet {
        const tablet: ATFTablet = { type: 'tablet', parts: [], characterPosition: 0, text: atfString };

        let part: ATFPart | undefined;
        let columnNumber: number | undefined;
        let previousLineNumber: number | undefined;
        let inTranslation = false;

        let lineStart = 0;
        for (const rawLine of atfString.split('\n')) {
            const lineText = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
            if (TRANSLATION_START.test(lineText)) inTranslation = true;
            else if (TRANSLATION_END.test(lineText)) inTranslation = false;
            const info = inTranslation ? { kind: 'ignored' as const } : classifyLine(lineText);

            if (info.kind === 'surface') {
                part = this.addPart(tablet, info.name, lineStart);
                columnNumber = undefined;
                previousLineNumber = undefined;
            } else if (info.kind === 'column') {
                columnNumber = info.columnNumber;
                previousLineNumber = undefined;
            } else if (info.kind === 'text') {
                if (!part) part = this.addPart(tablet, IMPLICIT_SURFACE, lineStart);

                // The line number follows the label, unless the label has no number or does not increase.
                const lineNumber = info.labelNumber !== undefined
                    && (previousLineNumber === undefined || info.labelNumber > previousLineNumber)
                    ? info.labelNumber
                    : (previousLineNumber ?? 0) + 1;
                previousLineNumber = lineNumber;

                const line: ATFLine = {
                    type: 'line',
                    lineNumber,
                    label: info.label,
                    characterPosition: lineStart,
                    text: lineText,
                    partName: part.text,
                    words: [],
                };
                if (columnNumber !== undefined) line.columnNumber = columnNumber;
                this.addWords(line, lineText.slice(info.textOffset), lineStart + info.textOffset);
                part.lines.push(line);
            }

            lineStart += rawLine.length + 1;
        }

        return tablet;
    }

    private addPart(tablet: ATFTablet, name: string, characterPosition: number): ATFPart {
        const part: ATFPart = { type: 'part', characterPosition, partNumber: tablet.parts.length + 1, text: name, lines: [] };
        tablet.parts.push(part);
        return part;
    }

    private addWords(line: ATFLine, text: string, start: number) {
        let signsBefore = 0;
        for (const rawWord of splitWords(text, start)) {
            const rawSigns = splitSigns(rawWord.text, rawWord.start, this.options);
            if (rawSigns.length === 0) continue;

            const word: ATFWord = {
                type: 'word',
                characterPosition: rawWord.start,
                text: rawWord.text,
                partName: line.partName,
                lineNumber: line.lineNumber,
                wordNumber: line.words.length + 1,
                signs: [],
            };
            if (line.columnNumber !== undefined) word.columnNumber = line.columnNumber;

            for (const rawSign of rawSigns) {
                const sign: ATFSign = {
                    type: 'sign',
                    characterPosition: rawSign.start,
                    text: rawSign.text,
                    prefix: rawSign.prefix,
                    suffix: rawSign.suffix,
                    partName: line.partName,
                    lineNumber: line.lineNumber,
                    wordNumber: word.wordNumber,
                    signNumber: signsBefore + rawSign.order + 1,
                };
                if (line.columnNumber !== undefined) sign.columnNumber = line.columnNumber;
                if (rawSign.reading !== undefined) sign.reading = rawSign.reading;
                word.signs.push(sign);
            }
            signsBefore += rawSigns.length;
            line.words.push(word);
        }
    }

    static flatten(tablet: ATFTablet) : Array<ATFItem> {
        const elements = new Array<ATFItem>();

        // add all elements to the elements array
        for (const part of tablet.parts) {
            elements.push(ATFTokenizer.flattenPart(part));
            for (const line of part.lines) {
                elements.push(ATFTokenizer.flattenLine(line));
                for (const word of line.words) {
                    elements.push(ATFTokenizer.flattenWord(word));
                    for (const sign of word.signs) {
                        elements.push(ATFTokenizer.flattenSign(sign));
                    }
                }
            }
        }

        return elements;
    }

    static flattenPart(part: ATFPart) : ATFItem {
        const partSigns = Array<ATFItemSign>();
        const item = {type: 'part', content: part.text, signs: partSigns}
        for (const line of part.lines) {
            partSigns.push(...ATFTokenizer.flattenLine(line).signs);
        }
        return item;
    }

    static flattenLine(line: ATFLine) : ATFItem {
        const lineSigns = Array<ATFItemSign>();
        const item = {type: 'line', content: line.text, signs: lineSigns}
        for (const word of line.words) {
            lineSigns.push(...ATFTokenizer.flattenWord(word).signs);
        }
        return item;
    }

    static flattenWord(word: ATFWord) : ATFItem {
        const wordSigns = Array<ATFItemSign>();
        const item = {type: 'word', content: word.text, signs: wordSigns}
        for (const sign of word.signs) {
            wordSigns.push(...ATFTokenizer.flattenSign(sign).signs);
        }
        return item;
    }

    static flattenSign(sign: ATFSign) : ATFItem {
        const atfItemSign: ATFItemSign = {
            partName: sign.partName,
            lineNumber: sign.lineNumber,
            signNumber: sign.signNumber,
            wordNumber: sign.wordNumber,
            text: sign.text,
        };
        if (sign.columnNumber !== undefined) atfItemSign.columnNumber = sign.columnNumber;
        if (sign.reading !== undefined) atfItemSign.reading = sign.reading;
        return {type: 'sign', content: atfItemSign.text, signs: [atfItemSign]};
    }
}
