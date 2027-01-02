# Tuci 2.4 · From a picture to an explanation

The course still contains 300 words. The practice questions are original learning activities. They carry no official exam score.

## Learning sequence

- [One-minute lesson](https://tucicards.pages.dev/#minute) starts with a small glacier illustration and a sentence recorded in either accent. Supply a direction, hide the picture, then describe the movement from memory. There is no countdown to pass. The short lesson and pattern prompts need no vocabulary slice. The learner chooses whether to play audio, record, or use a local speech package.
- [Patterns](https://tucicards.pages.dev/#frames) groups 30 starters by purpose. Read a short everyday example and apply the same construction to a different question. Stable one-based links such as `#frame=26` include a target word. These are supported attempts.
- [New situation](https://tucicards.pages.dev/#talk=scene-3) uses a gapped passage. Say the missing term and add a reason or example. The question reserved for the later check stays hidden here.
- [Seven-day report](https://tucicards.pages.dev/#report) separates vocabulary skills, the last seven days of speaking and cumulative first answers to new prompts. Counts are per word within each category. Totals across columns may overlap.

## Interpretation and persistence

The first scheduled vocabulary speaking event on 2.4 starts a device-local 168-hour wait. Earlier history is left intact. Ordinary reviews can continue in the meantime. The first answer therefore measures transfer under continued practice. It cannot establish seven days of unaided retention. Prompts are held back by the interface and remain readable in the public source.

The key `tuci.v1.transfer.<word>` holds the start, first display, submission time and self-assessed outcome. Skipping keeps a word due. Returning after a previous display, using a hint or practicing the word within the preceding ten minutes counts as support. Up to three due words appear per round. A submitted result cannot be improved by repeating the task. On import a completed local result is preserved, and a matching pending start can advance to a completed result.

Local speech recognition can miss accents or inflections. After an attempt, learners can also type what they said. Both paths look for words and sentence starters and give brief reminders. They do not establish pronunciation quality, grammaticality, factual accuracy or fluency. Neither the recording nor the typed or recognized sentence is included in learning backups or shared links.

## Release and field checks

Run `sh tests/run.sh` and the browser checks in the repository workflow. The expression suite covers the 300 question pairs, all 30 patterns, early and repeated attempts, export and merge, responsive layout, audio playback and a shifted clock. The release ID in VERSION.md identifies the static build.

For a small voluntary pilot, test the link in WeChat on iOS and Android on cellular and Wi-Fi. Record cold start to usable screen, first successful audio tap, and whether the person finishes a sentence without help from the facilitator. After seven days, record due, answered, supported, independent and retry counts separately. Ask a fresh question at day 14 and have a listener judge whether the meaning is clear. Keep participation voluntary and collect no recordings by default.

### Mobile delivery budget at v2.4.0

The entry point for a shared short exercise is `https://tucicards.pages.dev/#minute`. The Google brand page continues to point to the same study origin. Use the direct link for the simplest cold-start test. Do not treat browser automation as a real WeChat network measurement.

The following sizes were computed with Node gzip on the static files for the original 2.4.0 release. Actual CDN transfer sizes depend on content encoding and cache state.

| File | 2.3.1 bytes gzipped | 2.4 bytes gzipped |
| --- | ---: | ---: |
| start.js | 98,236 | 105,965 |
| catalog.js | 32,396 | 32,390 |
| styles.css | 15,880 | 16,412 |
| First lesson slice | 31,683 | 32,571 |

The guided minute adds about 8 KiB to the common startup resources and avoids the separate first slice request when entering the exercise. The preview image is 29,980 bytes. The US sentence costs 28,077 bytes when played. Neither the full artwork nor a recognition model is required to finish the exercise. Regular vocabulary study still uses lazy slices.

### Maintenance release 2.4.1

Each transfer task has a separate opening cue authored for its context. The builder validates the question and opening cue against the target term, with extra checks for previously exposed word families. Sentence practice links show the pattern and a separate everyday example. In the report a due seven-day question takes priority over ordinary review.

The device retains a short list of recent card views for pending speaking checks without creating written review cards. Only the latest cue time matters for ten minutes. This temporary state is excluded from portable backups. After a clock correction the stored submission cannot precede the recorded display. Older out-of-order completions can be recovered on import if both timestamps passed the original seven-day threshold.

The text helper recognizes selected contractions, omitted complementizers, common verb forms and academic plurals. A related verb may prompt a suggestion to try the target noun. Such suggestions are separate from spelling and verbatim repetition checks.

### Maintenance release 2.4.2

The 300 first hints now model ways to build a sentence. Try completing both pauses in your own words or give a different answer. A hint still counts as support. The second hint supplies the target and the third gives a possible response. The builder rejects duplicate frames, answer prefixes and visible terms detected by the shared word matcher. It also checks multi-part roots against whole words of four or more letters. These checks cannot identify every semantic clue.

The directory includes English family labels from the course source so that direct links work before a lesson slice loads. Matching distinguishes the headword, selected inflections and related vocabulary. Family entries include repeated forms, plurals and associated phrases. They are not separate headwords. Related expressions can trigger a suggestion but cannot earn an exact word match. Two classroom frames accept both “whether” and “if”. The program checks strings and cannot disambiguate every homograph or infer meaning.

The social image is a dedicated 360 × 360 JPEG. It is outside the offline course and does not replace the WebP artwork. For a release check, verify that both HTML pages point to the JPEG and that each static host serves it as image/jpeg. A real messaging client may cache or omit link previews.
