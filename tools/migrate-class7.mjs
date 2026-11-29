// One-time/reproducible migration of the original French bank. The authored
// English locale is an input, not an automatic or machine-translated output.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const destination = join(root, 'data/packs/class7-core');
const legacy = JSON.parse(await readFile(join(root, 'questions.json'), 'utf8'));
const english = JSON.parse(await readFile(join(destination, 'locales/en.json'), 'utf8'));
const optionIds = ['a', 'b', 'c', 'd'];
const idFor = id => `class7-core/q${String(id).padStart(3, '0')}`;
const detailedRules = new Set([4, 13, 23, 28, 30, 38, 53, 56, 58, 70, 73, 74, 95, 97, 101, 102, 105]);
// Keys are shared by concept, not by wording or locale. Original duplicate
// groups resolve through original.concept to the same descriptive rule slug.
const concepts = {
  1: 'default-rural-provincial-speed', 2: 'backing-left-shoulder-check',
  3: 'green-right-arrow-with-red-light', 4: 'fully-licensed-demerit-suspension',
  5: 'passing-large-truck-return-gap', 6: 'right-turn-on-red-stop-and-yield',
  7: 'sign-dangerous-goods-route', 8: 'solid-white-line-no-lane-change',
  9: 'leaving-parking-lane-check-and-yield', 10: 'shoulder-check-blind-spot',
  11: 'sign-uneven-pavement', 12: 'lane-control-red-x',
  13: 'withdrawal-of-parental-licence-consent', 14: 'sign-railway-crossbuck',
  15: 'downhill-parking-wheel-direction', 16: 'being-passed-keep-right',
  17: 'smooth-normal-braking', 18: 'straight-backing-observation',
  19: 'freeway-weaving-zone', 20: 'dual-turns-authorized-markings',
  21: 'yield-sign-priority', 22: 'overdriving-headlights',
  23: 'gdl-excess-passengers-demerits', 24: 'two-second-following-rule',
  25: 'sign-right-curve', 26: 'flashing-red-light-stop',
  27: 'sign-yield-ahead', 28: 'driver-responsibility-under16-restraints',
  29: 'parallel-parking-curb-distance', 30: 'driver-medical-reporting-duty',
  31: 'no-passing-vehicle-stopped-for-pedestrian', 32: 'left-turn-from-one-way-position',
  33: 'stopped-traffic-manoeuvring-gap', 34: 'sign-dual-left-turn-lanes',
  35: 'sign-slow-moving-vehicle', 36: 'turning-logging-truck-load-sweep',
  37: 'sign-winding-road', 38: 'slow-moving-vehicle-speed-threshold',
  39: 'sign-school-bus-stop-ahead', 40: 'funeral-procession-no-cutting-through',
  41: 'urban-lookahead-time', 42: 'speed-limit-applies-while-passing',
  43: 'right-wheels-off-pavement-recovery', 44: 'headlights-reduced-visibility150m',
  45: 'deceleration-lane-purpose', 46: 'sign-school-crossing-ahead',
  47: 'angle-parking-curb-distance', 48: 'skid-driver-actions',
  49: 'stop-sign-stopping-position', 50: 'flashing-yellow-light-caution',
  51: 'parking-distance-stop-yield-sign', 52: 'leaving-right-parallel-space-left-check',
  53: 'emergency-vehicle-following-distance', 54: 'parking-exit-sidewalk-stop',
  55: 'pedestrian-arm-crossing-signal', 56: 'low-beams-following150m',
  57: 'sign-two-way-traffic', 58: 'gdl-demerit-suspension',
  59: 'posted-speed-ideal-conditions', 60: 'uncontrolled-intersection-definition',
  61: 'merging-acceleration-gap', 62: 'low-beams-fog-smoke-snow',
  63: 'sign-merging-traffic', 64: 'uncontrolled-t-intersection-yield-right',
  66: 'construction-speed-limit-always', 67: 'sign-reserved-lane',
  68: 'head-restraint-height', 69: 'acceleration-lane-purpose',
  70: 'urban-u-turn-signalized-intersection', 71: 'sign-road-narrows-left',
  72: 'sign-road-bump', 73: 'class5-probation-duration',
  74: 'collision-property-damage-reporting-threshold2026', 75: 'tailgater-gradual-speed-adjustment',
  76: 'left-turn-steady-green-yield', 77: 'road-test-vehicle-mechanical-safety',
  78: 'sign-school-area-pentagon', 80: 'nonabs-threshold-braking',
  81: 'emergency-siren-two-way-pull-right-stop', 82: 'seatbelt-proper-use',
  83: 'sign-no-passing', 84: 'roundabout-entry-yield',
  85: 'left-turn-into-one-way-lane', 86: 'uphill-curb-right-parking-wheels-left',
  87: 'sign-dead-end', 89: 'sign-divided-highway-begins',
  91: 'steady-yellow-stop-if-safe', 92: 'solid-broken-yellow-passing-side',
  93: 'rural-school-zone-active-speed', 94: 'two-lane-road-pass-left',
  95: 'accessible-parking-authorization', 96: 'sign-hospital-services',
  97: 'fire-hydrant-parking-distance', 98: 'sign-road-workers',
  99: 'help-freeway-merging-traffic', 100: 'school-bus-amber-prepare-stop',
  101: 'school-zone-default-hours', 102: 'playground-zone-default-hours',
  104: 'sign-right-lane-ends', 105: 'class7-midnight-driving-restriction',
  107: 'sign-pedestrian-crossing', 108: 'skid-steer-intended-path',
  109: 'school-bus-red-stop-behind', 110: 'sign-t-intersection',
  111: 'hillcrest-keep-right-no-passing'
};
const canonical = { schemaVersion: 1, packId: 'class7-core', questions: [] };
const french = { locale: 'fr', packId: 'class7-core', questions: {} };

for (const original of legacy) {
  const id = idFor(original.id);
  const correct = original.answers.flatMap((a, i) => a.correct ? [optionIds[i]] : []);
  if (original.answers.length !== 4 || correct.length !== 1) throw new Error(`Invalid original answers: ${id}`);
  const en = english.questions[id];
  if (!en || !en.question || !en.explanation || Object.keys(en.options).join(',') !== optionIds.join(',')) {
    throw new Error(`Incomplete authored English locale: ${id}`);
  }
  const page = original.sourceLabel.match(/p\.\s*(\d+)/)?.[1];
  const pdfPage = original.source.match(/#page=(\d+)/)?.[1];
  canonical.questions.push({
    id,
    legacyId: original.id,
    classes: ['7'],
    topic: original.topic,
    difficulty: detailedRules.has(original.id) ? 3 : original.image ? 1 : 2,
    concept: concepts[original.concept ?? original.id],
    optionIds: [...optionIds],
    correctOptionId: correct[0],
    references: [{
      url: original.source,
      label: { fr: original.sourceLabel, en: original.sourceLabel.replace('Guide Alberta', 'Alberta Driver’s Guide') },
      section: page ? `Printed page ${page}; PDF page ${pdfPage}` : original.sourceLabel,
      accessedAt: original.reviewedAt
    }],
    review: {
      status: 'reviewed',
      reviewedAt: original.reviewedAt,
      method: 'Inherited French factual review (2026-11-28); canonical migration and French/English parity review (2026-11-29). Official sources were not re-opened during migration.'
    },
    ...(original.image ? { image: original.image, imageAlt: { fr: 'Panneau à identifier pour cette question.', en: 'Road sign to identify for this question.' } } : {}),
    ...(original.diagram ? { diagram: original.diagram } : {})
  });
  if (!canonical.questions.at(-1).concept) throw new Error(`Missing concept slug: ${id}`);
  french.questions[id] = {
    question: original.question,
    options: Object.fromEntries(original.answers.map((a, i) => [optionIds[i], a.text])),
    explanation: original.explanation
  };
}
if (Object.keys(english.questions).length !== legacy.length) throw new Error('English has unexpected question IDs.');
await mkdir(join(destination, 'locales'), { recursive: true });
for (const [path, value] of [['questions.json', canonical], ['locales/fr.json', french], ['locales/en.json', english]]) {
  await writeFile(join(destination, path), `${JSON.stringify(value, null, 2)}\n`);
}
console.log(`Migrated ${legacy.length} questions, ${canonical.questions.filter(q => q.image).length} sign images, ${new Set(canonical.questions.map(q => q.concept)).size} concepts; FR/EN complete.`);
