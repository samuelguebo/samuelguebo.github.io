import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = async path => JSON.parse(await readFile(resolve(root,path),'utf8'));
const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

export async function buildIndex() {
  const manifest = await read('data/manifest.json');
  const questions = [];
  for (const entry of manifest.packs) {
    if (!/^packs\/[a-z0-9-]+$/.test(entry.path)) throw new Error('Unsafe pack path');
    const base=`data/${entry.path}`;
    const [pack,fr,en]=await Promise.all([read(`${base}/questions.json`),read(`${base}/locales/fr.json`),read(`${base}/locales/en.json`)]);
    for (const q of pack.questions) questions.push({id:q.id,packId:pack.packId,concept:q.concept,classes:q.classes,topic:q.topic,status:q.review.status,question:{fr:normalize(fr.questions[q.id].question),en:normalize(en.questions[q.id].question)},sources:q.references.map(ref=>({url:ref.url,section:ref.section}))});
  }
  return {schemaVersion:1,generatedFrom:'data/manifest.json and pack files; do not edit manually',questions:questions.sort((a,b)=>a.id.localeCompare(b.id))};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const index=await buildIndex();
  await writeFile(resolve(root,'data/index.json'),JSON.stringify(index,null,2)+'\n');
  console.log(`Indexed ${index.questions.length} questions in data/index.json`);
}
