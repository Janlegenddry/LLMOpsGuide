import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { mergeRecords } from '../src/lib/radar-store.mjs';

// Manual cross-links are source edits too; validate the full collection with
// the same dedup and schema rules as the importer before an expensive build.
const path = process.argv[2] ? resolve(process.argv[2]) :
  fileURLToPath(new URL('../src/content/radar.json', import.meta.url));
const raw = JSON.parse(await readFile(path, 'utf8'));
const { records } = mergeRecords(raw, []);
console.log(JSON.stringify({ radarSource: 'valid', records: records.length }));
