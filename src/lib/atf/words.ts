export type ATFRawWord = { text: string; start: number };

// Tokens that are not words: language shifts (%akk, %sux) and cell separators (&, &2).
const NON_WORD_TOKEN = /^(%\S*|&\d*)$/u;

/**
 * Splits the text of an ATF line into words on whitespace.
 * A word ending in a hyphen continues in the next token (`ga-mi#-[li]- ia#` is one word).
 * `start` is the absolute offset of `text` in the source; the returned starts are absolute too.
 */
export function splitWords(text: string, start: number): ATFRawWord[] {
    const tokens: ATFRawWord[] = [];
    for (const match of text.matchAll(/\S+/gu)) {
        if (!NON_WORD_TOKEN.test(match[0])) tokens.push({ text: match[0], start: match.index });
    }

    const words: ATFRawWord[] = [];
    for (const token of tokens) {
        const previous = words[words.length - 1];
        if (previous && previous.text.endsWith('-')) {
            previous.text = text.slice(previous.start, token.start + token.text.length);
        } else {
            words.push({ ...token });
        }
    }
    return words.map((word) => ({ text: word.text, start: start + word.start }));
}
