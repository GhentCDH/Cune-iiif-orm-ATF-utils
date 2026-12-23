

//the external structures



export interface ATFItemSign {
   partName: string
   lineNumber: number
   signNumber: number
   wordNumber: number
   text: string
   /** Column number (1-based) when the surface is divided with `@column`. */
   columnNumber?: number
   /** Reading of the qualified grapheme this sign is a constituent of, e.g. `PA3` for `IGI` in `PA3(|IGI.RU|)`. */
   reading?: string
}

/**
 * Options for the ATF tokenizer.
 */
export type ATFTokenizerOptions = {
    /** Count a `[...]` or `…` gap as one sign position. Default: true. */
    gapsAsSigns?: boolean;
};

export type ATFItem = {
    type: string;//'sign' | 'word' | 'line' | 'part';
    content: string;
    signs: Array<ATFItemSign>;
};


export type ATFNamedEntity = {
    atf_form: string;
    type: string;
    name: string;
};


//the internal structures

/**
 * Represents an ATF (Akkadian Text Format) element.
 */
export type ATFElement = {
    type: string;
    /**
     * The character position of the start of the element in the original ATF text.
     */
    characterPosition: number;
    /**
     * The text content of the element.
     */
    text: string;
};

export type ATFSelector = {
    /**
     * The text content of the element.
     */
    text: string;
};


export type ATFSign = ATFElement & {
    signNumber: number,
    partName: string,
    lineNumber: number,
    wordNumber: number,
    columnNumber?: number,
    prefix?: string;
    suffix?: string;
    /** Reading of the qualified grapheme this sign is a constituent of, e.g. `PA3` for `IGI` in `PA3(|IGI.RU|)`. */
    reading?: string;
};

export type ATFWord = ATFElement &  {
    wordNumber: number;
    partName: string,
    lineNumber: number;
    columnNumber?: number;
    signs: ATFSign[];
};

export type ATFLine = ATFElement &  {
    lineNumber: number;
    partName: string,
    columnNumber?: number;
    /** The line label as written in the ATF, e.g. `1'` or `11’`. */
    label?: string;
    words: ATFWord[];
};

export type ATFPart = ATFElement & {
    partNumber: number;    
    lines: ATFLine[];
};

export type ATFTablet = ATFElement & {
    parts: ATFPart[];
};
