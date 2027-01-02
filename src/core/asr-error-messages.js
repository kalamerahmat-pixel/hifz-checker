/**
 * Human-readable, actionable messages for offline ASR failures.
 * Keeps low-memory and permission problems distinct from model errors.
 */

export function classifyAsrError(error) {
  const text = [error?.code, error?.name, error?.message, typeof error === "string" ? error : ""].filter(Boolean).join(" ");
  if (/NotAllowedError|Permission|denied|microphone/i.test(text)) {
    return { code: "mic-permission", message: "Microphone permission was denied. Allow microphone access in Chrome settings and try again." };
  }
  if (/NotFoundError|no.*device|Requested device not found/i.test(text)) {
    return { code: "mic-missing", message: "No microphone was found on this device." };
  }
  if (/AudioWorklet|worklet/i.test(text)) {
    return { code: "worklet", message: "Audio processing is not supported in this browser. Try a newer Chrome." };
  }
  if (/quota|storage|memory|out of memory|allocation/i.test(text)) {
    return { code: "low-memory", message: "Not enough memory or storage to load the model. Close other apps and try again." };
  }
  if (/local_files_only|local model|not found|404|Failed to fetch|load/i.test(text)) {
    return { code: "model-load", message: "The local model could not be loaded. Check that the offline assets are installed, then retry." };
  }
  if (/abort|cancel/i.test(text)) {
    return { code: "cancelled", message: "Recording was cancelled. Try again." };
  }
  return { code: "unknown", message: "Offline recognition failed. Please retry." };
}

export function canAttemptLoad({ deviceMemoryGb = 4, hasWebAssembly = true, isSecureContext = true } = {}) {
  if (!hasWebAssembly) return { ok: false, reason: "This browser does not support WebAssembly." };
  if (!isSecureContext) return { ok: false, reason: "Offline recognition requires HTTPS (or localhost)." };
  if (Number.isFinite(deviceMemoryGb) && deviceMemoryGb < 2) {
    return { ok: false, reason: "This device reports very low memory; the ~110 MB model may not load. Try closing other apps." };
  }
  return { ok: true, reason: "" };
}
