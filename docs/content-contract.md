# En route content contract (v1)

The app reads `data/manifest.json`, then enabled packs under `data/packs/`.
This adapts Amen Quiz's canonical records + locale files. UI copy stays in
the application, independently of learning content. No new source-app folder.

## Catalogue

`data/manifest.json`: `{ "schemaVersion": 1, "packs": [{ "id": "class7-core", "path": "packs/class7-core", "enabled": true }] }`.
Paths are relative to `data/`. A pack contains `questions.json`,
`locales/fr.json`, `locales/en.json`, and optionally an editorial `brief.json`.

## Canonical pack

`questions.json`: `{ "schemaVersion": 1, "packId": "class7-core", "questions": [...] }`.
Each question has:

- `id`: globally unique `<packId>/q001`, never reused for a different question.
- `legacyId`: original numeric ID, optional; retained for Class 7 migration.
- `classes`: array of `"7"` and/or `"5"`.
- `topic`: `signs`, `priorities`, `manoeuvres`, `safety`, `sharing`, `licence`.
- `difficulty`: integer 1–3, editorial complexity rather than exam weighting.
- `concept`: stable language-independent rule/scenario key; sessions avoid repeats.
- `optionIds`: four distinct strings, normally `a`, `b`, `c`, `d`.
- `correctOptionId`: one of those IDs. Correctness never depends on translated text.
- `references`: nonempty array of `{url, label: {fr, en}, section, accessedAt}`.
- `review`: `{status: "draft" | "reviewed", reviewedAt, method}`. Drafts never load publicly.
- `image`: optional existing relative asset path. `imageAlt`: optional `{fr,en}`
  describing the task without disclosing the answer.
- `diagram`: optional `blind-spot`, `following-distance`, `hill-parking`.

## Locale files

`locales/fr.json` and `locales/en.json` each contain
`{ "locale": "fr", "packId": "class7-core", "questions": { ... } }`.
Every canonical ID maps to `{question, options: {a,b,c,d}, explanation}`.
Both locales must be complete, with exactly matching question and option IDs.
Changing language never changes the answer key or resets progress.

## Editorial workflow

Create a brief defining scope and excluded concepts. Draft canonical records
and both locales. Check against all packs for duplicated concepts and wording.
Review every answer and distractor against the cited official Alberta source;
challenge exceptions, ambiguity, class applicability and bilingual equivalence.
Record unresolved items as draft. Generate diagrams only after content review;
sign artwork must remain faithful. Validate before enabling a pack.

Content agents own separate pack directories. One integrator owns the manifest,
schema, validator and loader. Existing reviewed content is migrated with its
original review provenance; migration does not imply a fresh factual review.
Class 5 material is preparation and scenarios, not an official road-test score.

Before authoring, inspect `data/index.json` for existing concepts, normalized
French/English question stems and cited source sections. This index is generated
from the canonical packs: run `npm run content:index` after approved changes,
then `npm run content:validate`. Validation rejects a stale index. The schemas
are `data/question-pack.schema.json` and `data/locale.schema.json`; the validator
also checks cross-file relationships that JSON Schema cannot express.

Source code, content and tests stay in the existing repository. The build stages
the app at `/drivers-test/` while retaining the other public tools unchanged.
