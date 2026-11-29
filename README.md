# Samuel Guebo · GitHub Pages

This repository publishes the existing homepage, Barcode and Clavier Wiki Kouman tools, and En route. Their existing URLs remain unchanged.

## En route · Alberta

A mobile-first driving-practice companion with AICSA branding, in French and English. Buildless HTML, CSS and JavaScript, published at **https://samuelguebo.github.io/drivers-test/**.

- 111 existing Class 7 questions and 40 Class 5 preparation scenarios, with bilingual explanations and official Alberta sources.
- Four bottom tabs: Home, Learn, Progress and Profile. Profile controls first name, language, licence class, three themes and Amen Quiz tap sounds.
- Ten-question daily practice, topic sessions, mistake review and bookmarks.
- Thirty-question mock exams, with corrections held until completion and a 25/30 target.
- Randomized question/answer ordering. Repeated source concepts are excluded from the same mock exam.
- Browser-local progress and resumable sessions; no account, analytics or backend.
- Twenty-four original sign images and teaching diagrams; tinted mountain headers and subtle Alberta motifs.

Class 5 questions are preparation for practical driving and responsibilities;
their scores are learning feedback, not an official road-test assessment.

## Content and code organization

- `data/packs/<packId>/questions.json` owns shared IDs, class/topic, answer keys, media, official references and review status.
- `data/packs/<packId>/locales/{fr,en}.json` owns question wording, choices and explanations. No UI code edits are needed for ordinary content changes.
- `data/manifest.json` enables packs; `data/index.json` indexes rule coverage to help future agents avoid duplicates.
- `content.js` validates and joins the catalogue; `engine.js` owns sessions, scoring and recovery; `app.js` owns page flows; `ui-copy.js` owns interface translations; `audio.js` owns short sound effects.
- See the [content contract](docs/content-contract.md), [authoring guide](docs/content-authoring.md) and [Class 5 adversarial review](docs/class5-review.md).

After content edits, run `npm run content:index`, then `npm run content:validate`.
Draft content is excluded from public sessions. Validation checks structure and
translation coverage; it does not replace factual or bilingual editorial review.

## Run and check

```sh
npm start
npm test
npm run check
npm run build
```

Open http://127.0.0.1:4177/drivers-test/. No package installation is required; the build only stages static files. Tests use the built-in Node test runner.

## Publish

GitHub Pages uses the Actions workflow on `master`. `build.mjs` preserves the homepage and both existing tool directories, then stages En route at `_site/drivers-test/`. `_site/` is ignored and exists only as deployment output. The driving-app source stays at the repository root: `drivers-test.html`, `app.js`, `engine.js`, `styles.css`, `questions.json`, and the shared asset/document/test directories. There is no `drivers-test/` source folder.

Push to `master` to run the checks, build and deploy. When adding another existing static tool, include its path in `build.mjs`. The build test verifies that the existing files are preserved byte-for-byte. The initial En route commit is retained as a merge parent so its development history remains available here.

## Content and attribution

The initial bank of 111 questions and 24 road-sign images comes from [Miracle Daniel’s original project](https://github.com/miracledaniel81/drivers-test). This adaptation was commissioned by Samuel Guebo. The original repository did not declare a license at the time of adaptation; no new blanket license is applied to its content or images. Preserve attribution and confirm reuse rights before further redistribution.

The existing bank's factual review remains dated November 28, 2026; its French text and answer keys are preserved through migration and English translation. Class 5 content was researched against the current Alberta Driver’s Guide and government pages on November 29, 2026, with item-level adversarial notes. See [content review](docs/content-review.md), the [correction record](docs/content-changes.json), and [Class 5 review](docs/class5-review.md). This is an independent study aid, not an official question bank or a guarantee of exam success.

Illustrations `hero-road.svg`, `blind-spot.svg`, `following-distance.svg`, `hill-parking.svg`, and the favicon were created for this project. Manrope is bundled under its [SIL Open Font License](assets/manrope-OFL.txt).

## Data and accessibility

Answers, history, bookmarks and optional profile preferences use localStorage under `en-route-alberta:v1`. Original numeric question IDs migrate to stable pack IDs without discarding saved progress or valid active sessions. Storage errors show a visible warning; malformed state falls back to an empty session. Clearing site data removes progress. There is no cross-device sync. GitHub controls hosting logs and infrastructure.

The interface includes native radio groups, visible focus, an initial skip link, semantic headings, reduced-motion support, textual feedback in addition to colour, and descriptive alt text for teaching diagrams. Sign question alt text intentionally describes the task rather than disclosing the answer.
