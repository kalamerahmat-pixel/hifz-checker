# Quran ASR Accuracy Test Bench

## Why this gate exists
A runtime that supports WebAssembly does not prove that a bundled acoustic model recognizes Quran recitation accurately. The upstream sherpa-onnx WASM documentation currently demonstrates particular language/model combinations; those examples must not be represented as Quran Arabic support.

## Candidate runtime
- sherpa-onnx supports JavaScript and WebAssembly.
- Upstream WASM build examples include large model data bundles; measure real download size and Android memory use before adopting.
- Do not bundle a model until its language, license, architecture, quantization, and provenance are verified.

## Evaluation
`src/core/asr-evaluation.js` compares a hypothesis transcript to a human-reviewed reference transcript after the same Arabic token normalization used by the app. It reports:
- Matches
- Substitutions
- Deletions (reference words omitted by ASR)
- Insertions (extra words produced by ASR)
- Word Error Rate (WER)

WER is useful for model screening, but is not sufficient for Hifz Checker release approval. In particular, separately review false mistake alerts and missed omissions against human-labelled recitation recordings.

## Required dataset before enabling a model
1. Obtain explicit permission for each recording and retain no identifying details unnecessarily.
2. Have qualified reviewers verify the exact reference transcript.
3. Include different reciters, speeds, microphones, room noise, pauses, and ayah boundaries.
4. Review Hafs 'an Asim examples and relevant pronunciation variation.
5. Report aggregate and per-condition WER, deletion rate, and false alert rate.
6. Keep the model advisory until qualified teachers approve the evaluation results.

## Current status
No Quran-specific acoustic model is selected, bundled, or enabled. The test bench evaluates supplied transcripts; it does not perform speech recognition itself.
