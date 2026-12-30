# Tuci · 图词

[Start learning](https://abideresearch.github.io/tuci/) · [Three-word challenge](https://abideresearch.github.io/tuci/#try=10-11-12) · [Introduction](https://tucicards.ai.studio/)

Tuci is an illustrated academic English sample for Chinese-speaking learners. Explore 100 words across 33 sets covering science, history, engineering and research methods. Each entry includes a plate, US and UK pronunciation, two spoken examples, collocations and word families.

## Try a study session

1. Study a picture, listen and describe it in your own words. Adjust translation support or compare related concepts side by side.
2. Hide the picture in place. Recall the word again in a different sentence, take dictation or supply a related word form. A spelling comparison marks omissions, additions, substitutions and transpositions.
3. Cover either language on the quick list or write a three- or four-word set or ten-word page from memory. Each of the 100 readings has ten alternating gaps and a separate set of ten vocabulary gaps later in the text.
4. Check the last seven days and revisit weak skills. The report uses the latest attempt per word and skill. Self-marked answers and prompted responses do not count as independent production. Speaking counts are practice counts only.

The exercises are original practice material. This independent sample has no affiliation with ETS and does not predict test scores.

## What changes on a second visit

- In a six-round cycle each word in a stable trio receives six different tasks. The task order is shuffled, with no identical task for the same word across consecutive completed rounds.
- The 236 contextual prompts, 203 single-word completions, 200 word-form items and 200 contrast prompts rotate across practice, reviews and retries. A challenge shares a group of words. The recipient's local history determines which sentences appear.
- A short review prioritizes due words, then weaker skills, then recent words. It stops after at most three items. Recognition, listening and oral practice are kept separate from independent delayed recall.
- For listen-and-repeat practice, play a complete recording before recording a reply. Optional self-checks are temporary and carry no score.

## Privacy and offline use

- No account or analytics. The browser stores progress, review history, preferences and bookmarks locally. Clearing site data removes them. Use the same browser and origin to resume.
- Picture descriptions use temporary recordings for playback. Closing the exercise clears the recording. Optional speech recognition in guided practice may send audio to the browser vendor. It checks recognized words, without assigning a pronunciation score.
- A challenge URL contains only three deck numbers. Keep the word order stable across releases.
- Study online by default. The page loads the visible cards and plays audio on demand. Registration and reconnects do not download the collection. Choose **离线包 → 下载离线包** to save it. Pause, resume or remove the package without changing local progress. Adding a home screen shortcut is independent.
- Wait for the offline-ready indicator on the study site before disconnecting. Microphone access and recognition depend on the browser. Installation requires a supported browser and HTTPS or localhost.

## Development

Serve the repository with `python3 -m http.server 8080 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8080/). No package installation or application build is needed.

- `words.js`, `language.js` and `reading.js` supply the deck, recordings and passages.
- `study.js`, `practice.js`, `reading-view.js`, `voice.js` and `quiz.js` handle interactions.
- `progress.js`, `journal.js` and `memory.js` track goals, attempts and scheduled review.
- `sw.js`, `install.js` and `offline-list.js` handle integrity checks, offline use and updates.

After changing assets, run `node tests/offline-list.cjs --write`. Run `sh tests/run.sh` before publishing. The checks cover all 700 active media files, 2,000 passage gaps, challenge links, review scheduling, upgrades and offline audio.

## Publishing

GitHub Pages serves the root of main at [the study origin](https://abideresearch.github.io/tuci/). Keep that origin stable for existing learners. The [Google AI Studio address](https://tucicards.ai.studio/) is a separate introduction. Its HTML is maintained in [portal/index.html](portal/index.html). Publish changes to that file separately in the existing Google project. Routine deck updates require only GitHub Pages.

After release, verify both entry links, the offline-ready state and playback. To roll back a faulty release, revert its commit, regenerate the offline list and rerun checks. For the introduction, republish the last working portal HTML at the same address.

## Credits

The illustrated plates use OpenAI image generation. The original photosynthesis illustration and its US recordings used Grok Imagine and Grok Voice. Other US clips and the UK clips use [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). Reference material for the first three entries includes [Cambridge Dictionary](https://dictionary.cambridge.org/pronunciation/english/) and the Online Etymology Dictionary entries for [photosynthesis](https://www.etymonline.com/word/photosynthesis), [pollinate](https://www.etymonline.com/word/pollinate) and [erosion](https://www.etymonline.com/word/erosion).

[MIT license](LICENSE) · [Third-party notices](THIRD-PARTY-NOTICES.txt)
