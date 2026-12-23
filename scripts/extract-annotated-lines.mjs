#!/usr/bin/env node
// Prints ATF lines that are hard to segment, each with its sign annotations, as candidates for the
// hand-checked fixture in src/lib/__tests__/annotatedLines.fixture.ts.
//
// Usage: node scripts/extract-annotated-lines.mjs <dir>
// <dir> holds <id>.atf and <id>-signs.json, as written by scripts/fetch-annotations.mjs.
// Tablets with @column are skipped: their annotations do not carry the column yet.

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) {
    console.error('usage: node scripts/extract-annotated-lines.mjs <dir>');
    process.exit(2);
}

// What makes a line interesting: compounds, corrections, commas, alternatives, in-word breaks,
// gaps, multi-member determinatives, non-ASCII letters and typographic primes.
const INTERESTING = /\(\||!|,|\/|;|\[\.\.\.\]|…|\{[^}]*,[^}]*\}|[^\x00-\x7F’‘]|[’‘]/u;
const SURFACE = /^\s*@(obverse|reverse|top|bottom|left|right|edge|face|surface|seal)\b.*$/iu;
const LABEL = /^\s*(\d+)['’‘]*\.?\s/u;

const files = (await readdir(dir)).filter((f) => f.endsWith('.atf')).sort();
for (const file of files) {
    const id = file.slice(0, -'.atf'.length);
    const atf = await readFile(join(dir, file), 'utf8');
    if (/^\s*@column/mu.test(atf)) continue;

    const page = JSON.parse(await readFile(join(dir, `${id}-signs.json`), 'utf8'));
    const annotations = page.items.map((item) => {
        const text = item.body.find((b) => b.purpose === 'transliterating')?.value;
        const position = item.body.find((b) => b.type === 'SignPosition');
        return position && { part: position.side, line: position.lineIndex, sign: position.charIndex, text };
    }).filter(Boolean);

    let surface = 'obverse';
    for (const rawLine of atf.split(/\r?\n/u)) {
        const surfaceMatch = SURFACE.exec(rawLine);
        if (surfaceMatch) { surface = rawLine.trim().slice(1).toLowerCase(); continue; }
        const label = LABEL.exec(rawLine);
        if (!label || !INTERESTING.test(rawLine.slice(label[0].length))) continue;

        const lineNumber = parseInt(label[1], 10);
        const signs = annotations
            .filter((a) => a.part === surface && a.line === lineNumber)
            .sort((a, b) => a.sign - b.sign)
            .map((a) => [a.part, a.line, a.sign, a.text]);
        if (signs.length === 0) continue;

        console.log(JSON.stringify({ tablet: id, atf: `@${surface}\n${rawLine}`, signs }));
    }
}
