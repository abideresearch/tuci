# How Tuci selects words

The 300 cards are an independent editorial selection for TOEFL preparation. Letters describe the strongest evidence found for each card. They do not measure difficulty, test probability or importance. The exercises, explanations and illustrations are independent of ETS.

| Level | Inclusion rule |
| --- | --- |
| S | An ETS practice question directly asks for the word's meaning or its missing letters. |
| A | The card's sense appears elsewhere in ETS practice material, including a prompt, footnote, transcript or answer option. |
| B | The form is listed in the [Academic Word List](https://www.wgtn.ac.nz/lals/resources/academicwordlist/sublist) by Averil Coxhead (2000). This establishes membership in a family only. |
| C | A subject extension with an editorial rationale and a link for background reading. |

## Evidence and scope

The original audit covers seven ETS paper-format TOEFL iBT practice tests aligned to January 2026 (copyright 2025) and the older Reading Practice Questions (2023). This release adds the [Speaking](https://www.ets.org/pdfs/toefl/toefl-ibt-speaking-practice-sets.pdf) and [Writing](https://www.ets.org/pdfs/toefl/toefl-ibt-writing-practice-sets.pdf) practice sets from 2023. These historical examples illustrate language use. They do not describe the current test format.

[sources.js](sources.js) stores URLs, copyright years, editions, PDF page counts and SHA-256 digests. The first 100 entries retain the original eight-document audit, including excluded senses. New entries and new documents use curated examples. Counts apply only to recorded examples and are not comparable between cards. Each reconstruction is counted once and the key is linked separately. The four skill filters use the section containing the cited example. Suggested practice is editorial and can differ from the section. The 2026 filter requires an example in a current-format test, matching the selected skill if present.

The [Academic Word List](https://www.wgtn.ac.nz/lals/resources/academicwordlist/sublist) ranks families by frequency in academic writing. The 1–3, 4–6 and 7–10 filters are navigation groups chosen by Tuci. Neither a family rank nor the absence of a word from this list establishes how common a specific sense is on TOEFL. Subject links supply background. To protect source material, the site and its optional offline package include bibliographic metadata and original descriptions only.

## Rechecking

Run `node tests/sources.cjs`. For page checks, keep the ten exact PDFs privately as e.g. `t1.pdf` and their PDFKit page extractions separated by a single form feed with no trailing separator in `t1.pdf.txt`. Run `node tests/sources.cjs /path/to/private-directory`. The optional second path locates the two added booklets. The test checks hashes, the original 175 occurrences, the existence of additional recorded forms by page, and nine reconstructed blanks against answer keys. Sense and question role still need editorial review.
