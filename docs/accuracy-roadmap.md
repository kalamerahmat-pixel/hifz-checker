# Hifz Checker 2.0 — Accuracy audit and roadmap

## Scope of this first development increment

The existing application is a single-page browser app in `index.html`. It obtains Quran text from AlQuran Cloud, uses the browser SpeechRecognition API for live recognition, and compares recognized tokens with the displayed Quran text. The current UI disclaimer correctly says that it checks words, not tajweed or harakat.

This increment adds a standalone, testable Arabic normalization module and regression tests. It does **not** replace the live checking engine yet. The current production logic remains unchanged until the new matcher is tested against real recitation recordings.

## Findings in the current checker

1. The current `norm()` maps `ة` to `ه`. These are distinct Arabic letters; collapsing them can hide a real word-level difference and create false positives.
2. The current optional `close()` / Taraweeh `near()` logic uses edit-distance-like single-character tolerance. This can accept a wrong word, especially for short words and in fast recitation.
3. Taraweeh mode can search ahead as far as 150 tokens when two consecutive tokens appear to match. A speech-recognition omission or hallucination can therefore cause the cursor to jump too far.
4. The app relies on browser speech recognition. Recognition quality, language model behavior, network availability, and interim/final result segmentation vary by browser and device. The checker must not treat ASR output as ground truth.
5. The current report aggregates some errors by ayah, but recognition uncertainty and confirmed mismatch are not represented as separate states.

## Conservative normalization introduced here

- Remove tashkeel, tatweel, and Quranic annotation marks.
- Normalize common alef forms to bare alef.
- Normalize alif maqsura to ya.
- Normalize hamza carriers on waw/ya to their carrier letters.
- Preserve ta marbuta (`ة`) as distinct from ha (`ه`).
- Do not apply fuzzy spelling acceptance in the core matcher.

The normalization layer is intentionally conservative. It is a comparison aid, not a Quran text authority and not a tajweed validator.

## Validation

Run:

```sh
npm test
```

The tests cover diacritic removal, common orthographic variants, ta marbuta preservation, tokenization, and rejection of partial-word matches.

## Next implementation stages

1. Integrate the tested normalization module behind a strict matching mode while retaining the current behavior as a clearly labelled legacy mode during comparison.
2. Add a confidence/uncertain state so interim ASR hypotheses do not immediately count as mistakes.
3. Restrict look-ahead recovery and require a multi-token sequence before advancing across an ayah boundary.
4. Build a verified test corpus from licensed/authoritative Quran text and manually checked recitation samples. Do not claim accuracy percentages without this corpus.
5. Add regression tests for skips, repetitions, similar words, verse boundaries, basmala handling, and juz boundaries.
6. Only after accuracy tests pass, add teacher/student accounts and cloud synchronization.

## Safety and correctness boundary

A speech-recognition mismatch is not proof that a student recited incorrectly. Browser ASR can mishear Arabic. The UI should communicate uncertainty and encourage verification by a qualified Quran teacher. No automated result should be presented as a tajweed ruling.
