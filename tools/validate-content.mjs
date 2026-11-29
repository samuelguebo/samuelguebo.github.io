import {readFile, access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {validatePack} from '../content.js';
import {buildIndex} from './content-index.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const json = async path => JSON.parse(await readFile(resolve(root, path), 'utf8'));
const manifest = await json('data/manifest.json');
if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.packs)) throw new Error('Invalid manifest');
const knownIds = new Set(), packs = new Set(), legacyIds = new Set(), concepts = new Map();
let total = 0, reviewed = 0;
for (const entry of manifest.packs) {
  if (packs.has(entry.id)) throw new Error(`Duplicate pack ${entry.id}`);
  packs.add(entry.id);
  if (!/^packs\/[a-z0-9-]+$/.test(entry.path)) throw new Error('Unsafe pack path');
  const base = `data/${entry.path}`;
  const [pack, fr, en] = await Promise.all([json(`${base}/questions.json`), json(`${base}/locales/fr.json`), json(`${base}/locales/en.json`)]);
  if (pack.packId !== entry.id) throw new Error('Manifest/pack mismatch');
  validatePack(pack, {fr, en}, {knownIds});
  for (const q of pack.questions) {
    knownIds.add(q.id); total++;
    if (q.review.status === 'reviewed') reviewed++;
    if (q.legacyId !== undefined) {
      if (legacyIds.has(q.legacyId)) throw new Error(`Duplicate legacyId ${q.legacyId}`);
      legacyIds.add(q.legacyId);
    }
    if (q.image) await access(resolve(root, q.image));
    if (q.diagram) await access(resolve(root, `assets/${q.diagram}.svg`));
    const key = q.concept;
    const group = concepts.get(key) || [];
    group.push(q.id); concepts.set(key, group);
  }
  console.log(`${pack.packId}: ${pack.questions.length} bilingual questions validated`);
}
const duplicates = [...concepts.values()].filter(ids => ids.length > 1);
console.log(`${total} questions; ${reviewed} reviewed; ${total - reviewed} draft. ${duplicates.length} shared-concept groups (excluded from the same session).`);
let storedIndex;
try {storedIndex=await json('data/index.json');} catch {throw new Error('Missing content index. Run npm run content:index.');}
if (JSON.stringify(storedIndex)!==JSON.stringify(await buildIndex())) throw new Error('Stale content index. Run npm run content:index and review the changes.');
