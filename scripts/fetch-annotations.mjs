#!/usr/bin/env node
// Downloads the ATF transliteration and the sign annotations of every tablet in the
// Cune-IIIF-orm collection, for the data check in src/lib/__tests__/annotations.data.spec.ts.
//
// Usage: node scripts/fetch-annotations.mjs [outDir=public/data/annotations]
// Writes <id>.atf and <id>-signs.json per tablet. The output is gitignored.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = 'https://iiif.ghentcdh.ugent.be/data/cune-iiif-orm/sde';
const outDir = process.argv[2] ?? 'public/data/annotations';

async function get(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
    return response.text();
}

const collection = JSON.parse(await get(`${BASE}/collection.json`));
const ids = collection.items.map((item) => item.label?.en?.[0] ?? item.id.split(':').pop());

await mkdir(outDir, { recursive: true });
let failures = 0;
for (const id of ids) {
    try {
        const [atf, signs] = await Promise.all([
            get(`${BASE}/${id}/data/${id}-transliteration-atf.txt`),
            get(`${BASE}/${id}/annotation-page/${id}-signs.json`),
        ]);
        await writeFile(join(outDir, `${id}.atf`), atf);
        await writeFile(join(outDir, `${id}-signs.json`), signs);
        console.log(`ok   ${id}`);
    } catch (error) {
        failures++;
        console.error(`fail ${id}: ${error.message}`);
    }
}
console.log(`${ids.length - failures}/${ids.length} tablets written to ${outDir}`);
