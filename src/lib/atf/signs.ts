import type { ATFTokenizerOptions } from '../../types/CuniformTypes';

// Splits one ATF word into the signs that are physically written on the tablet.
// The scanner never fails: characters it does not know become part of the current sign,
// and unclosed brackets end at the end of the word.
//
// Rules (see README, "How positions are counted"):
// - graphemes are separated by - . + : ; and by a comma that does not follow s, S, t or T (s, t, are letters),
// - a determinative {d} is its own sign; {pn,d} holds two,
// - a compound |A.B| or a qualified grapheme X(|A.B|) / X!(A.B) gives one sign per constituent of the
//   top-level . and : operators; other operators (× & % @ +) keep one sign,
// - X(Y) with a single Y (szu(KU), 1(u), usz!(is)) is one sign, and so is an alternative a/b,
// - brackets [ ] < > ⸢ ⸣ and [object=…] tags are decoration, not signs,
// - a gap [...] or … is one sign when options.gapsAsSigns is set,
// - a pair joined by : is written on the tablet in the other order (ORACC GDL "reordering"), so its
//   positions are swapped; the signs stay in source order, `order` gives their position on the tablet.

/** `order` is the 0-based position of the sign within the word, in the order it is written on the tablet. */
export type ATFRawSign = { text: string; start: number; prefix: string; suffix: string; order: number; reading?: string };

type Unit = { from: number; to: number; reading?: string };

// '–' (en dash) is accepted as a typo for '-'.
const SEPARATORS = new Set(['-', '–', '.', '+', ':', ';']);
const DECORATION = new Set(['[', ']', '<', '>', '⸢', '⸣', '(', ')']);
const FLAGS = /[#?!*°]/u;
const OBJECT_TAG = /^\[\/?object[^\]]*\]/u;
const STANDALONE_DIVIDER = /^[:;/*•][:'".?]*$/u;

function isLetterComma(word: string, i: number): boolean {
    return word[i] === ',' && i > 0 && /[sStT]/u.test(word[i - 1]);
}

function isSeparator(word: string, i: number): boolean {
    return SEPARATORS.has(word[i]) || (word[i] === ',' && !isLetterComma(word, i));
}

function gapLength(word: string, i: number): number {
    if (word.startsWith('...', i)) return 3;
    if (word[i] === '…') return 1;
    return 0;
}

/** Index of the character closing the group opened at `open`, or word.length if unclosed. */
function findClose(word: string, open: number, end: number, opener: string, closer: string): number {
    let depth = 0;
    for (let i = open; i < end; i++) {
        if (word[i] === opener) depth++;
        else if (word[i] === closer && --depth === 0) return i;
    }
    return end;
}

function findPipeClose(word: string, open: number, end: number): number {
    const close = word.indexOf('|', open + 1);
    return close === -1 || close >= end ? end : close;
}

/** Splits word[from, to) at top-level (outside parentheses) . and : operators. */
function splitTopLevel(word: string, from: number, to: number): Array<[number, number]> {
    const parts: Array<[number, number]> = [];
    let depth = 0;
    let partStart = from;
    for (let i = from; i < to; i++) {
        const c = word[i];
        if (c === '(') depth++;
        else if (c === ')') depth = Math.max(0, depth - 1);
        else if (depth === 0 && (c === '.' || c === ':')) {
            parts.push([partStart, i]);
            partStart = i + 1;
        }
    }
    parts.push([partStart, to]);
    return parts;
}

/** Units for the constituents of a compound, without their surrounding brackets. */
function constituents(word: string, from: number, to: number, reading?: string): Unit[] {
    const units: Unit[] = [];
    for (let [a, b] of splitTopLevel(word, from, to)) {
        while (a < b && (DECORATION.has(word[a]) || word[a] === '|')) a++;
        while (b > a && (DECORATION.has(word[b - 1]) || word[b - 1] === '|')) b--;
        if (a < b) units.push({ from: a, to: b, reading });
    }
    return units;
}

function skipFlags(word: string, i: number, end: number): number {
    while (i < end && FLAGS.test(word[i])) i++;
    return i;
}

function scanUnits(word: string, from: number, to: number, options: Required<ATFTokenizerOptions>): Unit[] {
    const units: Unit[] = [];
    let i = from;

    while (i < to) {
        const c = word[i];

        const tag = OBJECT_TAG.exec(word.slice(i, to));
        if (tag) { i += tag[0].length; continue; }

        const gap = gapLength(word, i);
        if (gap) {
            const end = skipFlags(word, i + gap, to);
            if (options.gapsAsSigns) units.push({ from: i, to: end });
            i = end;
            continue;
        }

        if (isSeparator(word, i) || DECORATION.has(c) || /\s/u.test(c)) { i++; continue; }

        if (c === '{') {
            const close = findClose(word, i, to, '{', '}');
            const members = scanBraceMembers(word, i + 1, close, options);
            const single = members.length === 1 && members[0].reading === undefined && !word.slice(i + 1, close).includes(',');
            // flags after the braces belong to the determinative, not to the next sign
            const end = skipFlags(word, Math.min(close + 1, to), to);
            if (single) units.push({ from: i, to: end });
            else units.push(...members);
            i = end;
            continue;
        }

        if (c === '|') {
            const close = findPipeClose(word, i, to);
            // a bare | or || is not a sign
            if (word.slice(i + 1, close).trim() === '') { i = close + 1; continue; }
            const parts = splitTopLevel(word, i + 1, close);
            if (parts.length > 1) {
                units.push(...constituents(word, i + 1, close));
                i = skipFlags(word, Math.min(close + 1, to), to);
            } else {
                const end = skipFlags(word, Math.min(close + 1, to), to);
                units.push({ from: i, to: end });
                i = end;
            }
            continue;
        }

        // a grapheme, possibly qualified or corrected: X, X(Y), X!(Y), 3(u)!(4(u)), 5(disz)/ia2,
        // or a compound qualifier X(|A.B|) / X!(A.B), which gives its constituents
        let end = i;
        let compound: Unit[] | undefined;
        while (end < to && !compound) {
            const d = word[end];
            if (d === '(') {
                const close = findClose(word, end, to, '(', ')');
                let innerFrom = end + 1;
                let innerTo = close;
                if (word[innerFrom] === '|') innerFrom++;
                if (innerTo > innerFrom && word[innerTo - 1] === '|') innerTo--;
                const afterClose = skipFlags(word, Math.min(close + 1, to), to);
                if (splitTopLevel(word, innerFrom, innerTo).length > 1) {
                    compound = constituents(word, innerFrom, innerTo, word.slice(i, end));
                }
                end = afterClose;
            } else if (isSeparator(word, end) || DECORATION.has(d) || d === '{' || d === '|'
                || /\s/u.test(d) || gapLength(word, end)) {
                break;
            } else {
                end++;
            }
        }
        if (compound) units.push(...compound);
        else units.push({ from: i, to: end });
        i = end;
    }
    return units;
}

function scanBraceMembers(word: string, from: number, to: number, options: Required<ATFTokenizerOptions>): Unit[] {
    const units: Unit[] = [];
    let memberStart = from;
    for (let i = from; i <= to; i++) {
        if (i === to || word[i] === ',') {
            units.push(...scanUnits(word, memberStart, i, options));
            memberStart = i + 1;
        }
    }
    return units;
}

/**
 * Positions on the tablet: units joined by a colon are written in reverse order.
 * A run a:b:c is reversed as a whole (ORACC only allows pairs).
 */
function tabletOrder(word: string, units: Unit[]): number[] {
    const order = units.map((_, index) => index);
    const joinedToPrevious = (index: number): boolean =>
        index > 0 && /^[[\]<>⸢⸣|]*:[[\]<>⸢⸣|]*$/u.test(word.slice(units[index - 1].to, units[index].from));
    let runStart = 0;
    for (let index = 1; index <= units.length; index++) {
        if (index < units.length && joinedToPrevious(index)) continue;
        for (let k = runStart; k < index; k++) order[k] = runStart + (index - 1 - k);
        runStart = index;
    }
    return order;
}

/**
 * Splits an ATF word into signs. `start` is the absolute offset of the word in the source.
 * The prefix and suffix of the signs hold everything between them (separators, brackets), so
 * that concatenating prefix + text + suffix of all signs gives back the word.
 */
export function splitSigns(word: string, start: number, options: Required<ATFTokenizerOptions>): ATFRawSign[] {
    let units = scanUnits(word, 0, word.length, options);
    if (units.length === 0 && STANDALONE_DIVIDER.test(word)) units = [{ from: 0, to: word.length }];

    const order = tabletOrder(word, units);
    return units.map((unit, index) => {
        const previousEnd = index === 0 ? 0 : units[index - 1].to;
        const sign: ATFRawSign = {
            text: word.slice(unit.from, unit.to),
            start: start + unit.from,
            prefix: word.slice(previousEnd, unit.from),
            suffix: index === units.length - 1 ? word.slice(unit.to) : '',
            order: order[index],
        };
        if (unit.reading !== undefined) sign.reading = unit.reading;
        return sign;
    });
}
