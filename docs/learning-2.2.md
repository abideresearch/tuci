# Tuci 2.2 learning experience

The entry page offers a short practice session before browsing. The daily planner puts due retrieval first and hides illustrated previews when reviews are pending. A round contains at most three reviews and three study words. Time estimates assume 30 seconds per review, 90 per new word and 45 per optional speaking retry. The time budget is a guide. Users may continue after it expires.

- [Today](https://tucicards.pages.dev/#today) uses the existing daily goal, order and device history.
- [Guided sample](https://tucicards.pages.dev/#demo) uses glacier, iceberg and avalanche. Completed words count once toward today's goal, including when the sample is repeated.
- [Browse](https://tucicards.pages.dev/#cards) preserves the original card controls. Shared challenges keep their previous URLs.
- The public preview in portal/index.html is self-contained apart from the illustration, logo and one recording. No microphone access, local records or model download is needed there. The learning links open the same primary origin.

## Evidence and boundaries

A picture and a short example introduce a word. Learners can reveal a sentence opening or a model answer. Speaking aloud with self-confirmation and recording a description or an unaided response count toward the daily speaking goal once per distinct word. Skipping, listening and echoing do not count. Only an explicit recording self-assessment updates the speaking indicator. No pronunciation score, audio or transcript is saved. Speech recognition is optional.

The six indicators represent meaning recognition, dictation, past delayed retrieval, spelling, self-rated speaking and completion in context. Context completion is a limited usage proxy. Guided practice gives immediate feedback and does not advance the spaced review schedule or count as delayed recall. A past delayed success does not guarantee future retention.

Run sh tests/run.sh, stage the site and run tests/browser.integration.js against the staged site on loopback port 8123. Tests use clean profiles. Real devices still need microphone, background audio and embedded browser checks.
