# Tuci · 图词

[Open the sample](https://abideresearch.github.io/tuci/) · [Run locally](#run-locally) · [Credits](#credits) · [Abide Research](https://github.com/abideresearch)

Learn academic English through illustrations, pronunciation and short recall exercises. This independent sample is designed for Chinese-speaking learners.

先看图听读，再遮住图片做自测，最后尝试默写。学习记录保存在当前浏览器中。

## Study a word

Each of the
three entries (photosynthesis, pollination, erosion) pairs an illustrated plate
with US and UK audio, two spoken examples, word families and collocations.
Tap either pronunciation to hear the word and select the accent for IPA,
examples and listening tasks. Open the word parts to explore origins, related
words and a focused practice question. Spelling clues are separate from roots.

Choose a plate from the index or use the arrow keys. Enlarge a plate for a
short explanation. Toggle translations, adjust playback speed or bookmark a
word. Use the daily goal control to choose a target. Only explicit completions
count, once per word per local calendar day. Shuffle changes the study order.
Bookmarks, progress, preferences and mistakes stay in this browser.
A mistake moves to the corrected list when all missed task types for that
word have been answered correctly. No login or analytics are required.

## Check your recall

A practice round mixes six tasks across the three entries. The final task
asks for the missing letters of the selected word. This single-word exercise
is inspired by Complete the Words. It is not a test simulation or an official
ETS item. This independent sample is not affiliated with or endorsed by ETS.

## Run locally

Open index.html directly, or serve this directory with
`python3 -m http.server 8080 --bind 127.0.0.1` and visit http://127.0.0.1:8080/.
No build step, external fonts, API key, or speech service is needed.

- words.js contains the sample entries with IPA, word parts and practice prompts.
- language.js maps accent preferences to local audio and IPA.
- quiz.js controls question selection, scoring and retries.
- progress.js manages local goals, ordering, date boundaries and review history.
- study.js controls navigation, playback and local preferences.
- styles.css contains responsive layout and typography.

Run `node tests/check.cjs` to check the sample media inventory and quiz logic.
Run `node tests/progress.cjs` to check progress and review behavior.
Run `node tests/study.cjs` for playback routing and study flow checks.
GitHub Pages serves this repository from the root of main.

## Credits

The three current illustrations were created with OpenAI image generation.
The original photosynthesis illustration and its recordings were created
with Grok Imagine and Grok Voice. The other six US clips use
[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), voice am_michael.
The nine UK clips use Kokoro voices bm_fable (words) and bf_emma (sentences).
Pronunciation and word origins were checked against
[Cambridge Dictionary](https://dictionary.cambridge.org/pronunciation/english/)
and the Online Etymology Dictionary entries for [photosynthesis](https://www.etymonline.com/word/photosynthesis),
[pollinate](https://www.etymonline.com/word/pollinate) and [erosion](https://www.etymonline.com/word/erosion).

[MIT license](LICENSE)
