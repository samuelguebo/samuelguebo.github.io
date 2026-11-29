# Verification

## Bilingual mobile redesign · November 29, 2026

### Functional checks

- All 19 Node tests pass. This includes the existing scoring/session checks,
  draft filtering, official-source URL constraints, bilingual answer identity,
  exact legacy French/answer-key parity, old bookmark/session migration,
  stable-choice recovery after reordering and Class 5 scoring boundaries.
- JavaScript syntax and content validation pass for all 151 bilingual records.
  The generated catalogue index is current. The existing homepage and both
  other tools are still compared byte-for-byte against their deployment output.
- Completed a ten-question English Class 5 session in the browser: arbitrary
  test answers produced 3/10. Feedback, bookmark state and the locked answer
  survived refresh. Results and all corrections survived refresh as well.
- Completed a thirty-question French Class 7 mock exam: arbitrary test answers
  produced 9/30. Deferred a question, refreshed midway, cancelled completion,
  verified the updated 29-answer count, returned through the question index,
  answered the deferred question and finished. No corrections appeared early.
- Confirmed Profile navigation from the class chip, optional accented first
  name, Class 7/5, French/English, three themes and sound preference state.
- Confirmed all 24 sign cards and sign-reveal content load at 320px; no broken
  images or browser console errors/warnings were observed in the checked flows.
- Independently reviewed all 40 Class 5 items against official sources. Three
  precision findings were corrected and rechecked; see `class5-review.md`.

### Rendered fidelity

- Reviewed solar Home and Profile, dark Home/Profile/Learn/Progress, green Home,
  question feedback, both result types and the sign library.
- Checked 320px, 390px, 736px and 1280px viewport widths; no horizontal overflow
  was observed on the checked screens. Reset the temporary viewport override.
- Confirmed the original AICSA mark, mountain header, Alberta motifs, compact
  class chip and solid circular theme controls follow the locked direction.
- Corrected the green primary-button fill and checked the amber button again.
- Corrected judged-answer specificity and checked red wrong-answer and green
  correct-answer surfaces in a bookmarked English Class 5 review.
- Added matching English labels to the existing three teaching SVGs without
  changing their geometry. Alt text and question wording localize independently.

### Limits

Browser-based checks cover the HTML5 mock, not native mobile packaging, a
physical-device audio/accessibility certification or instructor certification.
Local progress remains browser-specific. All browser answers and the test
first name were synthetic; no learner production data was used. Official
Alberta resources remain the authority for driving rules.

## Original release · November 28, 2026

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
