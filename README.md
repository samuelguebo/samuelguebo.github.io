# Samuel Guebo · GitHub Pages

This repository publishes the existing homepage, Barcode and Clavier Wiki Kouman tools, and En route. Their existing URLs remain unchanged.

## En route · Alberta

A French-language, mobile-friendly Class 7 study companion. Buildless HTML, CSS and JavaScript, published at **https://samuelguebo.github.io/drivers-test/**.

- 111 questions organized into six themes, with explanations and official sources.
- Ten-question daily practice, topic sessions, mistake review and bookmarks.
- Thirty-question mock exams, with corrections held until completion and a 25/30 target.
- Randomized question/answer ordering. Repeated source concepts are excluded from the same mock exam.
- Browser-local progress and resumable sessions; no account, analytics or backend.
- Twenty-four original sign images and four original SVG illustrations.

## Run and check

```sh
npm start
npm test
npm run check
npm run build
```

Open http://127.0.0.1:4177/drivers-test/. No package installation or build is required. Tests use the built-in Node test runner.

## Publish

GitHub Pages uses the Actions workflow on `master`. `build.mjs` preserves the homepage and both existing tool directories, then stages En route at `_site/drivers-test/`. `_site/` is ignored and exists only as deployment output. The driving-app source stays at the repository root: `drivers-test.html`, `app.js`, `engine.js`, `styles.css`, `questions.json`, and the shared asset/document/test directories. There is no `drivers-test/` source folder.

Push to `master` to run the checks, build and deploy. When adding another existing static tool, include its path in `build.mjs`. The build test verifies that the existing files are preserved byte-for-byte. The initial En route commit is retained as a merge parent so its development history remains available here.

## Content and attribution

The initial bank of 111 questions and 24 road-sign images comes from [Miracle Daniel’s original project](https://github.com/miracledaniel81/drivers-test). This adaptation was commissioned by Samuel Guebo. The original repository did not declare a license at the time of adaptation; no new blanket license is applied to its content or images. Preserve attribution and confirm reuse rights before further redistribution.

Explanations and the documented corrections were reviewed against the Alberta Driver’s Guide, 2026 edition, and current Alberta government pages on November 28, 2026. See [content review](docs/content-review.md) and the [correction record](docs/content-changes.json). This is an independent study aid, not an official question bank or a guarantee of exam success.

Illustrations `hero-road.svg`, `blind-spot.svg`, `following-distance.svg`, `hill-parking.svg`, and the favicon were created for this project. Manrope is bundled under its [SIL Open Font License](assets/manrope-OFL.txt).

## Data and accessibility

Answers, history and bookmarks use localStorage under `en-route-alberta:v1`. Storage errors show a visible warning; malformed state falls back to an empty session. Clearing site data removes progress. There is no cross-device sync. GitHub controls hosting logs and infrastructure.

The interface includes native radio groups, visible focus, an initial skip link, semantic headings, reduced-motion support, textual feedback in addition to colour, and descriptive alt text for teaching diagrams. Sign question alt text intentionally describes the task rather than disclosing the answer.
