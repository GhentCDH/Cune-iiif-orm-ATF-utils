/**
 * Normalizes a sign text, from the tokenizer or from a sign annotation, so the two can be compared.
 * Annotators do not always copy flags, brackets, determinative braces or every alternative reading.
 * - lowercase,
 * - drop the flags # ? * ! and the brackets [ ] < >,
 * - drop the outer braces of a single determinative: {d} → d,
 * - keep the first alternative: ZU/LIL2 → zu, but 1/2(disz) stays (a fraction, not an alternative).
 */
export function normalizeSignText(text: string): string {
    return text
        .toLowerCase()
        .replace(/[#?*!\[\]<>]/g, '')
        .replace(/^\{([^{}]*)\}$/, '$1')
        .replace(/(?<!\d)\/.*$/, '');
}
