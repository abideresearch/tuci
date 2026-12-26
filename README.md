# 图词 · Illustrated academic vocabulary

[Open the sample](https://abideresearch.github.io/tuci/)

An early, independent study sample for Chinese-speaking learners. Each of the
three entries (photosynthesis, pollination, erosion) pairs an illustrated plate
with US pronunciation, two spoken examples, word families and collocations.

Choose a plate from the index or use the arrow keys. Enlarge a plate for a
short explanation. Toggle translations, adjust playback speed or bookmark a
word. Bookmarks and translation preferences stay in the current browser.

A practice round mixes five tasks across the three entries. The final task
asks for the missing letters of the selected word. This single-word exercise
is inspired by Complete the Words. It is not a test simulation or an official
ETS item. This independent sample is not affiliated with or endorsed by ETS.

## Run locally

Open index.html directly, or serve this directory with
`python3 -m http.server 8080 --bind 127.0.0.1` and visit http://127.0.0.1:8080/.
No build step, external fonts, API key, or speech service is needed.

- words.js contains the sample entries and practice prompts.
- quiz.js controls question selection, scoring and retries.
- study.js controls navigation, playback and local preferences.
- styles.css contains responsive layout and typography.

Run `node tests/check.cjs` to check the sample media inventory and quiz logic.
GitHub Pages serves this repository from the root of main.

## Credits

The original photosynthesis plate and three recordings were created with
Grok Imagine and Grok Voice. The two additional plates were created with
OpenAI image generation. Their six recordings were rendered offline with
[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), voice am_michael.

[MIT license](LICENSE)
