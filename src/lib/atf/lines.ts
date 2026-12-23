// Classifies one ATF line. See the ORACC and CDLI ATF documentation:
// - structure lines start with `@` (objects, surfaces, columns, headings, ...),
// - `$` lines describe the state of the object, `#` lines are comments, `&` lines identify the text,
// - text lines start with a label: "a series of non-spaces followed by a period followed by a space".

export type ATFLineInfo =
    | { kind: 'surface'; name: string }
    | { kind: 'column'; columnNumber: number }
    | { kind: 'text'; label: string; labelNumber: number | undefined; textOffset: number }
    | { kind: 'ignored' };

// @-lines that are not surfaces: objects (containers), headings, discourse and division markers.
const NON_SURFACE_DIRECTIVES = new Set([
    'tablet', 'object', 'envelope', 'prism', 'bulla', 'fragment', 'composite',
    'colophon', 'date', 'witnesses', 'catchline', 'signature', 'signatures', 'summary',
    'div', 'end', 'translation', 'transliteration', 'label', 'include', 'link',
]);

const IGNORED_PREFIXES = ['$', '#', '&', '>>', '//', '=='];

// ORACC label: non-spaces, a period, whitespace.
const LABEL_REGEX = /^(\S+?)\.(\s+|$)/u;
// Lenient label without the period, e.g. `1 [...]`: digits with optional primes, then whitespace.
const BARE_LABEL_REGEX = /^(\d+['’′‘]*)\s+/u;

const ROMAN_VALUES: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };

function romanToNumber(roman: string): number | undefined {
    let total = 0;
    for (let i = 0; i < roman.length; i++) {
        const value = ROMAN_VALUES[roman[i]];
        if (value === undefined) return undefined;
        const next = ROMAN_VALUES[roman[i + 1]] ?? 0;
        total += value < next ? -value : value;
    }
    return total > 0 ? total : undefined;
}

function parseColumnNumber(text: string): number | undefined {
    const value = text.trim().replace(/['’′‘]+$/u, '').toLowerCase();
    if (/^\d+$/.test(value)) return parseInt(value, 10);
    return romanToNumber(value);
}

function classifyDirective(directive: string): ATFLineInfo {
    const name = directive.trim().replace(/[?!*'’]+$/u, '').trim().toLowerCase();
    const firstWord = name.split(/\s+/)[0];

    if (firstWord === 'column') {
        const columnNumber = parseColumnNumber(name.slice('column'.length));
        return columnNumber === undefined ? { kind: 'ignored' } : { kind: 'column', columnNumber };
    }
    if (name === '' || NON_SURFACE_DIRECTIVES.has(firstWord) || /^h\d/.test(firstWord)
        || firstWord.startsWith('m=') || firstWord.startsWith('(')) {
        return { kind: 'ignored' };
    }
    return { kind: 'surface', name };
}

/**
 * Classifies a single ATF line (without its line terminator).
 * `textOffset` is relative to the line as given, including any indentation.
 */
export function classifyLine(line: string): ATFLineInfo {
    const indent = line.length - line.trimStart().length;
    const content = line.slice(indent);

    if (content.startsWith('@')) return classifyDirective(content.slice(1));
    if (IGNORED_PREFIXES.some((prefix) => content.startsWith(prefix))) return { kind: 'ignored' };

    const match = LABEL_REGEX.exec(content) ?? BARE_LABEL_REGEX.exec(content);
    if (!match) return { kind: 'ignored' };

    const label = match[1];
    const digits = /^\d+/.exec(label);
    return {
        kind: 'text',
        label,
        labelNumber: digits ? parseInt(digits[0], 10) : undefined,
        textOffset: indent + match[0].length,
    };
}
