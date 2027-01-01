# From vocabulary to spoken English · 2.3

The course holds at 300 illustrated entries. The main question is whether learners can explain a term after a delay with the picture, answer and scaffolds hidden.

## Public entry points

- [Google landing page](https://tucicards.ai.studio/) offers an illustrated trial. The study links open the [main study origin](https://tucicards.pages.dev/#today) at top level. Keep the landing page free of learner data.
- [Speaking](https://tucicards.pages.dev/#speak) uses up to three recent words, with a starter set for new learners. Each card also opens individual practice. A classroom question starts with the definition, with optional sentence openings, a follow-up and one model answer. Retelling begins with a recorded lecture sentence. A transcript is available if playback fails.
- [Listen and Repeat](https://tucicards.pages.dev/#talk=set-1) has two sequences of seven sentences. [Take an Interview](https://tucicards.pages.dev/#talk=set-3) has three sequences of four questions. The original prompts in `core/campus.mjs` respond to the [ETS speaking task descriptions](https://www.ets.org/toefl/test-takers/ibt/about/content/speaking.html). Tuci is independent of ETS. This is flexible practice with hints and replays, without exam scoring or official questions. The 52 US and UK English MP3s were rendered locally with Kokoro. Use permanent set and item numbers. Append new IDs instead of renumbering shared links.
- [Report](https://tucicards.pages.dev/#report) separates all oral attempts, specialist practice items, self-reported unaided completions and delayed classroom attempts. A skipped item contributes nothing. The vocabulary chart uses the last answer per skill and word. A practice invitation carries only exercise identifiers. Copying the optional seven-day summary includes aggregate numbers and a link after a preview. Neither action sends messages.

## Recording, review and storage

A learner may speak without recording. Optional clips stay in this page and are discarded on leaving the item. Only exact repetition offers the installed local English recognizer in the new flow. Open responses use self-assessment. Neither transcript matching nor a self-rating measures pronunciation quality.

`core/output.mjs` stores an oral schedule per course word in `tuci.v1.oral.<id>`. The first attempt schedules a check in 24 hours. A due classroom answer self-rated clear without help advances to 3, 7, 14 and then 30 days. Early practice cannot extend a due date. A request to practice again or a supported classroom answer restarts at one day. Retelling cannot advance independent recall. Hints, transcripts and repeat listens count as support. At a due classroom prompt, recent exposure recorded in the preceding ten minutes also counts as support. This is a conservative local heuristic. It cannot detect help outside the app.

A round serves up to three due words. The written FSRS schedule stays separate. The existing local journal records item ID, time, task, help and self-rating, with no audio or free-form answers. Existing device backups can restore the schedule and activity. Different browser origins do not sync.

## Verification

Run `sh tests/run.sh` and the storage and browser suites in `.github/workflows/checks.yml`. These cover link bounds, 300 definitions, pack transitions, offline lists, review intervals, report totals, real prompt playback and simulated microphone capture. Firefox CI uses a virtual audio sink. Real phone microphone quality and learner outcomes require separate checks.

To evaluate progress, compare weekly due classroom attempts completed without help against all due classroom attempts. Keep the denominator visible and record skipped practice separately in a supervised pilot. Ask a listener to check meaning and an example after a week. Do not infer learning gains from the self-ratings alone.

