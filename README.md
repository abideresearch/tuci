# tuci · 图词

Early public sample of an illustrated TOEFL academic vocabulary card.

One word. One plate. US audio. A short example, an academic example, and five recall checks including the 2026 Complete the Words task.

**This repository is the sample only.** The full word list, spaced-repetition scheduler, and any future paid web or iOS product are not in this repo.

Built with [Grok Imagine](https://grok.com) (plate) and [Grok Voice](https://grok.com) (US audio).

## What is in this sample

| Piece | What you see |
| --- | --- |
| Plate | One editorial science illustration for *photosynthesis* |
| Card | US IPA, definition, short example, academic example, collocations, word family |
| Audio | Three pre-rendered US clips: the word, the short example, the academic example |
| Checks | Meaning, picture cloze, listen-and-pick, spelling, Complete the Words |

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then open `http://127.0.0.1:8080/`.

Assets use relative paths, so the same folder also works under a subpath such as `https://abideresearch.pages.dev/tuci/`.

## What is not here

- The full TOEFL / Academic Word List
- Spaced repetition (FSRS) and progress storage
- Account, sync, or iOS app
- Any content from other vocabulary products

## License

MIT. This license covers the sample in this repository only.

## Related

Abide Research's public core is a separate project: [abide-workbench](https://github.com/abideresearch/abide-workbench). tuci is not part of that workbench and does not share its license.
