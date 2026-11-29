# Verification · November 28, 2026

## Functional checks

- All 12 Node tests pass: bank integrity, scope filtering, answer permutations, unseen-question priority, mock sampling without repeated concepts, 25/30 threshold, skipped answers, repeated scoring, answer index zero, recovery and critical source-key corrections.
- JavaScript syntax checks pass for the application and engine.
- Completed a 10-question practice session through the browser and inspected its score, errors and explanations.
- Saved a bookmark, reloaded, and confirmed that the bookmark, checked answer and active question survived.
- Completed a 30-question mock exam through the browser. Changed an earlier answer, reloaded midway, deferred a question, cancelled completion, returned to it using the question index, and finished. The UI displayed a result of 9/30 for this arbitrary-answer test run.
- Confirmed that mock-exam corrections stay hidden during the session and appear in results.
- Confirmed that the skip link focuses the main content without changing the application route.
- Inspected the road-sign library, saved-question review and progress/history screens.
- No browser console warnings or errors were observed in the checked flow.

## Rendered review

- Reviewed the home at 1280 px desktop, 768 px tablet, 390 px phone and 320 px narrow-phone widths.
- Measured no horizontal overflow at the checked 768, 390 and 320 px widths.
- Reviewed phone question, wrong-answer feedback, results and road-sign views, plus the desktop topic and progress layouts.
- Corrected selected wrong-answer colouring, stale counts after cancelling exam completion, narrow-screen heading wrapping and route scroll position.
- Rendered all three teaching SVGs and checked their labels and directions. Adjusted downhill curb/wheel geometry and removed ambiguous lane-centre markings.
- Restored the browser viewport override after testing.

## Scope and limits

This is browser-based responsive verification, not a test on a physical phone or a complete accessibility certification. The original low-resolution sign artwork is retained. LocalStorage is device/browser-specific. No production learner data was used; all test answers were local and synthetic.

## Migration into the existing Pages repository

- Retained the original En route commit as a merge parent in `samuelguebo/samuelguebo.github.io`.
- Kept app sources at the repository root, using `drivers-test.html` as the source entry point. There is no `drivers-test/` source folder.
- Added a static build and GitHub Actions Pages publication. The ignored artifact contains `/drivers-test/index.html`, preserving the public URL.
- Added a regression test comparing every original homepage, Barcode and Clavier Wiki Kouman file byte-for-byte with its deployed copy. All 13 tests pass.
- Browser-checked the built `/drivers-test/` page, question loading and updated source-repository links.
