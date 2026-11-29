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
