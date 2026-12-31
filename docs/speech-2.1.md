# Tuci Core 2.1 · Speaking practice

[Study](https://tucicards.pages.dev/) · [Course inventory](../VERSION.md) · [Pack hashes](../speech-pack.js) · [Third-party notices](../THIRD-PARTY-NOTICES.txt)

## Learning design

Open 跟读 on a word card. Start with a familiar short sentence and play the selected US or UK recording at normal speed or 0.8×. The other modes are retelling after the audio ends, describing the illustration, and recalling from a definition without a picture. References and clues are optional for the latter two modes. An attempt with a clue is marked as assisted.

Recognition is optional. A user can record, listen and self-assess without it. Reading feedback compares tokens in order and suggests up to three omissions. Retelling and free answers can use different wording. The app shows the recognized words and checks target-word presence without judging meaning, pronunciation, accent or a test score. Homophones, common spelling variants, inflection and silence have separate handling. A missing word in a transcript is inconclusive. Try it in a short sentence.

The seven-day report links back to words with an outstanding retry self-assessment. A later clear assessment removes the link. No automatic correction, FSRS update or test pass comes from speech recognition.

## Device and data boundary

- The independent, optional English pack is 36,223,773 bytes. No model download on startup, during normal study or as part of the course offline pack. Install both packs to reopen the app offline. Browser storage can be evicted. Reopen the panel to check or repair it.
- On secure origins, core/speech.mjs checks the course opt-in and browser capabilities. The runtime is validated before downloading model weights. Downloads resume at verified chunk boundaries. The pack can be deleted separately. The cache key includes deployment root and model revision.
- The same local recording is decoded to mono 16 kHz PCM. Single words and definition recall receive 500 ms silence on both sides. A dedicated worker verifies cached parts, decompresses them into WASM memory and runs TinyASR v10 in English with Silero VAD, beam 1. No target or reference is passed to the recognizer. No cross-origin isolation, SharedArrayBuffer or GPU is needed by this build.
- Worker timeout is 25 seconds. Termination follows 45 seconds idle or closing the exercise. On failure, local playback remains available. The separate browser speech service requires an explicit button and may send speech to its provider. It is never an automatic fallback.
- Recording blobs and recognized text stay out of IndexedDB, backups, source control and telemetry. Audio URLs are revoked on replacement or close. Journal fields include attempt ID, time, course, target, task, accent, engine, optional model revision, duration, assistance, target detection, token alignment and self-assessment. Older entries remain readable. Backup merges preserve the local rating for the same attempt.
- Keep recognition disabled in course profiles that have not been reviewed for it. This release only targets the English academic course. No account, cloud audio endpoint, new subscription or separate transcription app.

## Rebuild and verify

From the repository root with Node 22+, curl and ffmpeg for the benchmark:

```sh
sh tests/run.sh
node scripts/stage.cjs
node scripts/bench-speech.cjs
node scripts/bench-speech.cjs --full > /tmp/tuci-speech.json
node scripts/check-static.cjs https://tucicards.pages.dev/
node scripts/check-static.cjs https://abideresearch.github.io/tuci/
```

The [build script](../scripts/speech.cjs) pins three files at [upstream revision c2e03f2](https://github.com/dkaraush/tinyasr/tree/c2e03f26442ab2e4b9e14c3919a85eede2f86d84). It validates SHA-256 before creating six static files of at most 8 MiB each. For an offline build, set TUCI_ASR_DIR to a directory containing the three original files under their upstream basenames. Never commit model weights, transcripts, recordings, secrets or dist. The primary site serves all parts. The GitHub Pages backup fetches only the requested pack from the primary site and stores a separate local copy.

On an upstream change, review licenses, ABI, decompressed sizes, and all source hashes. Regenerate speech-pack.js via node scripts/speech.cjs --write, then run node tests/offline-list.cjs --write and node tests/version.cjs --write. Verify incremental upgrades from the prior course and re-run the full benchmark. A build that cannot verify upstream assets fails before publication. Roll back by reverting the release commits on main and redeploying the validated prior release. Avoid rewriting branch history.

## Evaluation limits

[Exploratory comparison](benchmarks/english-baseline.json) uses the same US and UK recordings from every fifteenth card, starting with the first, in both engines. Strict English tokenization ignores case, apostrophes and punctuation. Times cover warm-model inference on one Mac, excluding MP3 decoding. The comparison is descriptive. It has no learner recordings, negative controls or real-device latency measurements.

[Release regression](benchmarks/english-2.1.json) uses the production worker, the shipped normalization rules and the 1,800 clean course clips. Exact counts match the complete normalized reference. Target counts require a whole target word. They cannot establish pronunciation accuracy or a learner success rate. Do not compare them directly to the strict unpadded counts as a controlled estimate of padding benefits.

The browser suite uses simulated microphone capture with a real MP3. Chromium additionally checks a full offline relaunch. Before making assessment claims, run a consent-based adult pilot with different accents, mobile microphones, background noise, intentional omissions, silence and homophones. Measure missed words, false detections and cold/warm latency separately. Check iPhone Safari, Android and WeChat permission denial, interruptions, reopening, cache eviction and low memory on hardware. Keep pilot recordings out of this repository.

| Course audio | Target present | Entire reference matched | Empty result |
| --- | ---: | ---: | ---: |
| Isolated word | 476 / 600 | 462 / 600 | 40 |
| Everyday sentence | 598 / 600 | 568 / 600 | 0 |
| Lecture sentence | 598 / 600 | 557 / 600 | 0 |

This gap is why a short sentence opens first and an isolated miss never schedules a correction.
