# Tuci · 图词

[Start learning](https://tucicards.pages.dev/) · [Try one minute](https://tucicards.pages.dev/#minute) · [Sentence patterns](https://tucicards.pages.dev/#frames) · [Speaking](https://tucicards.pages.dev/#speak) · [My report](https://tucicards.pages.dev/#report)

Tuci is an illustrated academic English practice app for Chinese-speaking learners preparing for university study. Look at an image, listen in US or UK English, then close the picture and explain what you saw. No account is required.

## Speaking lab · 2.5.0

[Choose a familiar word](https://tucicards.pages.dev/#speak) and try one of twelve classroom questions. Give a reason, compare two options, or respond to a classmate. Replay your first and latest recordings before leaving the question. You can also outline your thoughts in private and speak later. The reminder stores task metadata only.

The optional timing view estimates sound and pauses locally. Background noise and breathing can affect the readings. It does not grade pronunciation. Several attempts count as one task. The seven-day check uses a separate question and shows all eligible items, including unanswered ones.

## What to try

- [One minute with a glacier](https://tucicards.pages.dev/#minute) starts with a short recording. Finish a sentence and then describe the movement from memory.
- [Ask a classmate](https://tucicards.pages.dev/#frame=26) shows an everyday model for asking a question and a new task for the classroom. There are 30 sentence starters in six groups.
- Explore 300 illustrated words in 83 study sets. Look up word families, collocations and selection evidence. Practice listening, spelling, contextual word completion and [explaining a new situation](https://tucicards.pages.dev/#talk=scene-3).
- Return after seven days to try a new question about a word you practiced speaking. The report separates unassisted first responses, supported responses and requests for more practice. Results are self-assessed. See [lesson design and limits](docs/learning-2.4.md) and the [generated inventory](VERSION.md).

These are original practice activities. Tuci is independent of ETS. Self-ratings and text matching do not predict test scores or assess pronunciation quality.

## Privacy and offline use

The study app keeps progress in the current browser and site. Use the learning records menu to export a backup before clearing site data or switching devices. The [backup site](https://abideresearch.github.io/tuci/) has its own storage. Progress does not sync automatically. Shared exercises contain lesson identifiers. A shared report contains the summary you preview.

Study online by default. Save the course for offline use only if needed. An optional English recognition package runs locally, separately from the offline course. You can also speak without recording, replay a temporary clip, or check a typed sentence. Recordings and drafts are excluded from backups. The separate browser recognition option in guided practice requires explicit consent and may send audio to the browser provider.

## Development and publishing

Serve the checked-in site with `python3 -m http.server 8080 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8080/).

- Edit the course in `words.js`, `reading.js` and `scripts/transfer.tsv`. Each transfer row contains the stable word ID, question, sample response and first hint, separated by vertical bars.
- Edit behavior in `core/`, `ui/` and the source modules listed in `scripts/startup.cjs`. The generated `start.js`, `catalog.js`, lesson slices and offline list are checked into Git.
- After changes, run `node tests/offline-list.cjs --write`, `node tests/version.cjs --write` and `sh tests/run.sh`. Run `node scripts/stage.cjs` to prepare the static distribution. The checks workflow exercises Chromium, Firefox, WebKit and IndexedDB.
- Cloudflare Pages serves the study site. GitHub Pages is a fallback. The [Google introduction](https://tucicards.ai.studio/) is maintained separately using the generated `portal/index.html`. Edit `portal/template.html` before regenerating it. Verify the live study assets using `node scripts/check-static.cjs https://tucicards.pages.dev/`.

## Credits

The illustrated plates use OpenAI image generation. The original photosynthesis illustration and its US recordings used Grok Imagine and Grok Voice. Other US clips and the UK clips use [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). Reference material for the first three entries includes [Cambridge Dictionary](https://dictionary.cambridge.org/pronunciation/english/) and the Online Etymology Dictionary entries for [photosynthesis](https://www.etymonline.com/word/photosynthesis), [pollinate](https://www.etymonline.com/word/pollinate) and [erosion](https://www.etymonline.com/word/erosion).

[MIT license](LICENSE) · [Third-party notices](THIRD-PARTY-NOTICES.txt)
