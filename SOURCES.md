# How Tuci selects words

The 100 cards are an independent editorial selection for TOEFL preparation. Letters describe the strongest evidence found for each card. They do not measure difficulty, test probability or importance. The exercises, explanations and illustrations are independent of ETS.

| Level | Inclusion rule |
| --- | --- |
| S | An ETS practice question directly asks for the word's meaning or its missing letters. |
| A | The card's sense appears elsewhere in ETS practice material, including a prompt, footnote, transcript or answer option. |
| B | The form is listed in the [Academic Word List](https://www.wgtn.ac.nz/lals/resources/academicwordlist/sublist) by Averil Coxhead (2000). This establishes membership in a family only. |
| C | A subject extension with an editorial rationale and a link for background reading. |

## Evidence and scope

The first audit covers seven ETS paper-format TOEFL iBT practice tests aligned to January 2026 (copyright 2025) and one older [Reading Practice Questions](https://www.ets.org/pdfs/toefl/toefl-ibt-reading-practice-sets.pdf) booklet (copyright 2023). These are public practice resources. Publication dates cannot establish when a word appeared on a live exam. No claim is made about unseen materials.

In [sources.js](sources.js), each document has a URL, year, edition, page count and SHA-256 digest. Pages count from the cover. Records group occurrences by word, document, page and use. Counts include singular and plural forms matching the card sense. Reconstructed blanks count once. Keys are linked but not counted again. A repeated word in a passage and a question counts twice, while the number of direct targets is separate. Excluded senses remain visible. A zero means no supported match within this sample.

The 2026 filter includes S and A cards with at least one matching use in the seven current-format documents. AWL records preserve family, sublist and PDF page even for cards with stronger ETS evidence. Subject links provide context, without implying that a source uses a particular spelling or definition. A missing date is unknown. Offline packages contain the editorial ledger only. Opening external sources requires internet access.

## Rechecking

Run `node tests/sources.cjs` to validate scope, records, target locations and exclusions. For an optional page-level check, keep copies of the exact eight PDFs in a private directory. Name them after their document IDs, such as `t1.pdf`. Extract each page with PDFKit and join the page strings with a single form feed and no trailing separator in `t1.pdf.txt` and its counterparts. Run `node tests/sources.cjs /path/to/private-directory`. The check compares hashes and page-level word counts, including words split by the PDF renderer and the two reviewed completions. Semantic matches, the role of a question and new blanks require human review.

When revising the corpus, review changed documents and their answer keys before changing levels or counts. Preserve distinct senses, update the scope text and expected totals, regenerate the offline manifest and run the entire test suite. Keep PDFs and extracted material out of this repository.
