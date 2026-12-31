export const ASR_MODEL_CANDIDATES = Object.freeze([
  {
    id: "onnx-community/whisper-base-ar-quran-ONNX",
    role: "primary-browser-prototype",
    runtime: "Transformers.js",
    execution: ["WASM", "WebGPU"],
    license: "apache-2.0",
    quantizedEncoderApproxMb: 22.1,
    quantizedDecoderApproxMb: 75.7,
    quranDomain: true,
    status: "local-package-manifest-defined-not-installed",
    caveats: [
      "Model card claims browser and edge offline inference; verify actual browser compatibility.",
      "Weights alone are approximately 97.8 MB; tokenizer, config, runtime and cache add more.",
      "Measure Android RAM, first-load time, sustained speed and accuracy on held-out recitations."
    ]
  },
  {
    id: "Habib-HF/tarbiyah-ai-whisper-medium-merged",
    role: "server-or-high-memory-benchmark",
    runtime: "Transformers",
    execution: ["CPU", "GPU"],
    license: "mit",
    parametersBillions: 0.8,
    quranDomain: true,
    status: "benchmark-reference-only",
    caveats: [
      "Model card reports 5.8% WER on its custom Quran set; independently reproduce before relying on it.",
      "Model card recommends GPU; likely unsuitable as the first mobile-browser target."
    ]
  },
  {
    id: "FatimahEmadEldin/wav2vec2-xls-r-300m-iqraeval",
    role: "phoneme-diagnostic-research",
    runtime: "Transformers",
    execution: ["CPU", "GPU"],
    license: "apache-2.0",
    parametersMillions: 300,
    quranDomain: true,
    status: "research-only",
    caveats: [
      "Outputs phoneme-level labels rather than ordinary Quran word transcripts.",
      "Published blind-test F1 is 0.2020; do not use as a production Hifz judge."
    ]
  }
]);

export function getPrimaryBrowserAsrCandidate() {
  return ASR_MODEL_CANDIDATES.find(candidate => candidate.role === "primary-browser-prototype") || null;
}
