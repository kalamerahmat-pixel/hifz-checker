# Offline Speech Recognition: implementation gate

## Selected technical direction
Evaluate sherpa-onnx WebAssembly as the first local-runtime candidate. Its upstream project documents JavaScript and WebAssembly support. This repository does not yet bundle its runtime or any acoustic model.

## Non-negotiable Quran accuracy gate
A general Arabic model is not automatically suitable for Quran recitation. Before enabling it as a Hifz judge, test it against a reviewed dataset of real Quran recitations covering:
- Hafs 'an Asim pronunciation and common recitation pace variation
- Madd, ghunnah, idgham, ikhfa and pauses
- Similar-sounding Arabic words and ayah endings
- Different voices, microphones and quiet/noisy environments

Measure word error rate and, more importantly, false mistake alerts and missed omissions. Recognition output remains advisory until the dataset demonstrates acceptable performance and a qualified Quran teacher reviews the test set.

## Runtime integration contract
`src/core/offline-asr-contract.js` defines capability states and a provider-neutral finalized-result shape. It is not an ASR engine. The future adapter must load a pinned WASM runtime and a separately versioned model from same-origin assets, request microphone access explicitly, and emit finalized Arabic tokens. Model download size, storage quota, memory use and startup time must be measured on mid-range Android devices before release.

## Current limitations
- No WASM runtime or acoustic model is bundled.
- Offline microphone recognition is not enabled.
- Existing browser SpeechRecognition remains the online fallback.
- No Quran-specific accuracy claim is made.
