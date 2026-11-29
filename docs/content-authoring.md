# Editing En route content

The [content contract](content-contract.md) defines the machine-readable format.
The pattern follows Amen Quiz: small topic packs, shared question records,
separate locale files and validation before a pack enters the catalogue.

## What to edit

- `data/packs/<packId>/questions.json`: IDs, class applicability, topic,
  concept key, answer key, sources, media and review provenance.
- `data/packs/<packId>/locales/fr.json`: French stems, four choices and explanations.
- `data/packs/<packId>/locales/en.json`: equivalent English text under the same IDs.
- `data/packs/<packId>/brief.json`: scope, exclusions and the coverage you intend.
- `data/manifest.json`: enabled packs; the integrating agent owns this file.

The migrated `class7-core` pack retains all 111 original numeric IDs as
`legacyId`. The root `questions.json` is the legacy migration source, not a
second live authoring format. Edit the pack files for future content changes.
The migration tool deliberately rebuilds the French/canonical pack from that
legacy snapshot; do not rerun it after editorial changes without reviewing the diff.

## Assign work to an agent

Give the agent one pack directory, a topic brief, the content contract and this
guide. Have it read the catalogue and existing concept keys before drafting.
Ask it to return valid JSON, its source/review record and any unresolved items.
Different agents can author separate packs. One integrator updates the catalogue
and checks across all packs; agents should not independently edit shared schemas.

Pack size follows useful coverage. There is no requirement to pad a topic to
100 questions or to repeat a rule just to meet a quota. Several questions may
share one illustration when it accurately supports each task.

## Stable identities

Use a globally unique ID such as `class5-road-readiness/q001`. Never reuse a
retired ID for different content. This keeps progress, bookmarks and sessions
meaningful when wording improves or language changes.

Use stable option IDs (`a`, `b`, `c`, `d`) with a single `correctOptionId` in the
canonical record. The locale files translate each option in place. Never
independently reorder choices in a translation; display order is shuffled by
the application. Replacing an option must include a review of the answer key.

The `concept` key identifies the tested rule or scenario, independently of
language and wording. Search all packs before assigning it. If two entries
test the same thing, reuse the key or replace the duplicate; different wording
does not make a new concept. Class 7 retains original duplicate groups under
descriptive rule slugs, with the original duplicate groups preserved. Search
`data/index.json` to see existing rule coverage across packs.

## Draft and challenge

1. Write the scope and check for existing coverage before generating questions.
2. Use official Alberta government guides and pages as the factual references.
   Record the exact URL, relevant section/page and date actually consulted.
3. Draft the canonical record and both language entries. Mark it `draft`.
4. Conduct an adversarial pass: try to disprove the keyed answer and make each
   distractor correct. Check exceptions, scenario assumptions, class applicability,
   distances, dates and local-sign qualifications. Rewrite ambiguity rather than
   defending an intended answer that the stem does not establish.
5. Check both languages together. Preserve negation, units, timing, conditions,
   lane direction and whether a statement is mandatory or recommended.
6. Record the review method and date. Only set `reviewed` when factual and
   bilingual review passes. Leave unsupported items in draft with a clear note.
7. Add or reuse teaching media after content settles. Road signs must be faithful;
   decorative art must not alter a rule or reveal an answer through its alt text.
8. Run the repository's content validation, then review the changed JSON and a
   rendered question in both languages before integration.

After editing a pack, regenerate its catalogue index, then validate:

```sh
npm run content:index
npm run content:validate
npm test
```

Review the generated index diff with the pack changes. The index is derived
from canonical records and both locales; do not edit it by hand. Validation
checks that it is current. Run `npm start` for a local rendered review at
`http://127.0.0.1:4177/drivers-test/`.

Review metadata is evidence, not a guarantee. Cite the pages actually checked;
do not claim a new official-source review merely because an older pack cites
the source. Class 7's inherited factual review remains dated 2026-11-28 and its
migration/bilingual review is described separately in `review.method`.

## Release checks

- Canonical IDs are unique globally and belong to the pack.
- Both locale files contain exactly the canonical IDs and option IDs.
- Every question has exactly four nonempty, distinct choices and one correct ID.
- References are specific and official; review dates are real.
- Class 5 scenarios are preparation material, not an official road-test score.
- Drafts are excluded from public sessions.
- Every referenced asset exists and any alt text preserves the learning task.
- No repeated concept appears within the same session.
- No HTML or executable content is needed in question wording.

## Migration verification

`node tools/migrate-class7.mjs` reproduces the migration using the authored
English locale as input. It preserves French text byte-for-byte at the string
level, original answer ordering/correctness, all legacy IDs, source URLs and
dates, concept equivalence groups, 24 sign images and the existing teaching
diagram references. English is authored content, not generated by this script.
