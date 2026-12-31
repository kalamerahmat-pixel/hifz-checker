# ASR model shortlist and selection decision

## Decision
Use `onnx-community/whisper-base-ar-quran-ONNX` as the first browser/offline prototype candidate, not as a production-approved Quran checker. Its Hugging Face model card describes Transformers.js browser use with WebGPU/WASM and quantized ONNX artifacts. The listed quantized encoder and decoder are about 22.1 MB + 75.7 MB (about 97.8 MB of weights, excluding runtime, tokenizer, configuration and browser cache).

Model: https://huggingface.co/onnx-community/whisper-base-ar-quran-ONNX

## Comparison

| Candidate | Intended role | Evidence and limits |
|---|---|---|
| `onnx-community/whisper-base-ar-quran-ONNX` | Browser/offline prototype | Quran Arabic Whisper Base export; Transformers.js; Apache-2.0; quantized weights around 97.8 MB. Must test browser compatibility, speed, memory and recitation accuracy. |
| `Habib-HF/tarbiyah-ai-whisper-medium-merged` | Accuracy benchmark reference | Model card reports 5.8% WER on its custom Quran set and 11.5% on noisy test, but these are publisher-reported figures, not independently verified here. It is 0.8B parameters and recommends GPU, so it is not the first mobile-browser choice. |
| `FatimahEmadEldin/wav2vec2-xls-r-300m-iqraeval` | Phoneme diagnostic research | Quran mispronunciation research model, but outputs phoneme labels rather than normal words. The published blind-test F1 shown in its card is 0.2020; not suitable as a production judge without further research. |

## Why not enable it immediately?
A model card is not an independent benchmark. A word-level transcript can miss Tajweed and phonetic errors; conversely, phoneme models may not align with the app's word-by-word workflow. The prototype must be evaluated on a permissioned, held-out dataset of real Hafs recitations and reviewed by qualified teachers.

## Mobile acceptance gates
1. Run entirely on-device after model download; verify network is not used during inference.
2. Measure download size, cache footprint, cold-start time, RAM peak, inference speed and battery/thermal behavior on mid-range Android.
3. Test short and long clips, silence, ayah boundaries, repeated words and noisy recordings.
4. Report WER plus deletion rate, false mistake-alert rate and missed-omission rate.
5. Keep recognition advisory and preserve the existing conservative checker until the evaluation is independently reviewed.

## Current implementation status
The candidate registry in `src/core/asr-model-candidates.js` is metadata only. No model weights or runtime have been downloaded, bundled, or activated. The current browser SpeechRecognition path remains unchanged.
