const TOPICS = new Set(['signs', 'priorities', 'manoeuvres', 'safety', 'sharing', 'licence']);
const LOCALES = ['fr', 'en'];
const safePath = path => typeof path === 'string' && /^[a-zA-Z0-9_./-]+$/.test(path) && !path.split('/').includes('..') && !path.startsWith('/');
const filled = text => typeof text === 'string' && text.trim().length > 0;
const date = text => typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(Date.parse(text));

/** Shared by the browser loader and the editorial validator. Throws on unsafe content. */
export function validatePack(pack, locales, {knownIds = new Set()} = {}) {
  const errors = [];
  const fail = message => errors.push(message);
  if (pack?.schemaVersion !== 1 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(pack?.packId || '') || !Array.isArray(pack?.questions)) throw new Error('Invalid pack header');
  const localIds = new Set();
  for (const locale of LOCALES) {
    const file = locales?.[locale];
    if (file?.locale !== locale || file?.packId !== pack.packId || !file?.questions || typeof file.questions !== 'object') fail(`${locale}: invalid locale header`);
  }
  for (const q of pack.questions) {
    const prefix = q?.id || '<missing id>';
    const check = (condition, message) => { if (!condition) fail(`${prefix}: ${message}`); };
    check(typeof q.id === 'string' && q.id.startsWith(`${pack.packId}/`) && /^[a-z0-9-]+\/[a-z0-9-]+$/.test(q.id), 'invalid global ID');
    check(!localIds.has(q.id) && !knownIds.has(q.id), 'duplicate ID'); localIds.add(q.id);
    check(Array.isArray(q.classes) && q.classes.length > 0 && new Set(q.classes).size === q.classes.length && q.classes.every(c => ['7', '5'].includes(c)), 'invalid classes');
    check(TOPICS.has(q.topic), 'unknown topic');
    check(Number.isInteger(q.difficulty) && q.difficulty >= 1 && q.difficulty <= 3, 'invalid difficulty');
    check(filled(q.concept), 'missing concept key');
    const options = q.optionIds;
    check(Array.isArray(options) && options.length === 4 && new Set(options).size === 4 && options.every(id => typeof id === 'string' && /^[a-z0-9-]+$/.test(id)), 'four unique option IDs required');
    check(Array.isArray(options) && options.includes(q.correctOptionId), 'correct option does not exist');
    check(['draft', 'reviewed'].includes(q.review?.status), 'invalid review status');
    if (q.review?.status === 'reviewed') {
      check(date(q.review.reviewedAt), 'missing review date');
      check(filled(q.review.method), 'missing review method');
    }
    check(Array.isArray(q.references) && q.references.length > 0, 'missing source');
    for (const ref of q.references || []) {
      let official = false;
      try { const u = new URL(ref.url); official = u.protocol === 'https:' && (u.hostname === 'alberta.ca' || u.hostname.endsWith('.alberta.ca')); } catch {}
      check(official, 'source must be an official HTTPS Alberta URL');
      check(LOCALES.every(l => filled(ref.label?.[l])) && filled(ref.section) && date(ref.accessedAt), 'incomplete source metadata');
    }
    if (q.image) check(safePath(q.image) && q.image.startsWith('assets/'), 'unsafe image path');
    if (q.imageAlt) check(LOCALES.every(l => filled(q.imageAlt[l])), 'incomplete image alternative');
    if (q.diagram) check(['blind-spot', 'following-distance', 'hill-parking'].includes(q.diagram), 'unknown diagram');
    for (const locale of LOCALES) {
      const text = locales?.[locale]?.questions?.[q.id];
      check(filled(text?.question) && filled(text?.explanation), `${locale}: missing question or explanation`);
      check(text?.options && Array.isArray(options) && Object.keys(text.options).length === options.length && options.every(id => filled(text.options[id])), `${locale}: option IDs/text do not match`);
      if (text?.options) check(new Set(Object.values(text.options).map(v => String(v).trim().toLocaleLowerCase())).size === 4, `${locale}: duplicate answer text`);
    }
  }
  for (const locale of LOCALES) for (const id of Object.keys(locales?.[locale]?.questions || {})) if (!localIds.has(id)) fail(`${locale}: orphan translation ${id}`);
  if (errors.length) throw new Error(errors.join('\n'));
  return true;
}

export function joinPack(pack, locales, {language = 'fr', licenceClass} = {}) {
  validatePack(pack, locales);
  const locale = LOCALES.includes(language) ? language : 'fr';
  return pack.questions.filter(q => q.review.status === 'reviewed' && (!licenceClass || q.classes.includes(licenceClass))).map(q => {
    const translations = Object.fromEntries(LOCALES.map(l => [l, locales[l].questions[q.id]]));
    const text = translations[locale];
    return {...q, translations, question: text.question, answers: q.optionIds.map(id => ({id, text: text.options[id], correct: id === q.correctOptionId})), explanation: text.explanation, imageAlts: q.imageAlt, imageAlt: typeof q.imageAlt === 'object' ? q.imageAlt[locale] : q.imageAlt, source: q.references[0].url, sourceLabel: q.references[0].label[locale]};
  });
}

let cataloguePromise;
export async function loadContent({language = 'fr', licenceClass} = {}) {
  if (!cataloguePromise) cataloguePromise = (async () => {
    const get = async path => {
      const response = await fetch(path, {cache: 'no-cache'});
      if (!response.ok) throw new Error(`Unable to load ${path} (${response.status})`);
      return response.json();
    };
    const [manifest, topics] = await Promise.all([get('data/manifest.json'), get('data/topics.json')]);
    if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.packs)) throw new Error('Invalid content catalogue');
    const ids = new Set();
    const enabled = manifest.packs.filter(p => p.enabled);
    if (new Set(enabled.map(p => p.id)).size !== enabled.length) throw new Error('Duplicate content pack');
    const packs = await Promise.all(enabled.map(async entry => {
      if (!safePath(entry.path) || !entry.path.startsWith('packs/')) throw new Error('Unsafe pack path');
      const base = `data/${entry.path}`;
      const [pack, fr, en] = await Promise.all([get(`${base}/questions.json`), get(`${base}/locales/fr.json`), get(`${base}/locales/en.json`)]);
      if (entry.id !== pack.packId) throw new Error('Pack ID mismatch');
      validatePack(pack, {fr, en});
      return {pack, locales: {fr, en}};
    }));
    for (const {pack} of packs) for (const q of pack.questions) { if (ids.has(q.id)) throw new Error(`Duplicate ID ${q.id}`); ids.add(q.id); }
    return {packs, topics};
  })().catch(error => { cataloguePromise = undefined; throw error; });
  const {packs, topics} = await cataloguePromise;
  return {questions: packs.flatMap(({pack, locales}) => joinPack(pack, locales, {language, licenceClass})), topics};
}
