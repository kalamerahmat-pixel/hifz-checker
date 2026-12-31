// Provider-neutral contract for a future local/offline Arabic ASR engine.
// This module deliberately does not claim that a recognition model is installed.
export const OFFLINE_ASR_STATUS = Object.freeze({
  UNAVAILABLE: "unavailable",
  MODEL_REQUIRED: "model-required",
  READY: "ready",
  RUNNING: "running",
  ERROR: "error"
});

export function describeOfflineAsrCapability({ runtimeAvailable = false, modelAvailable = false, modelValidatedForQuran = false } = {}) {
  if (!runtimeAvailable) return { status: OFFLINE_ASR_STATUS.UNAVAILABLE, canStart: false, trustedForQuran: false };
  if (!modelAvailable) return { status: OFFLINE_ASR_STATUS.MODEL_REQUIRED, canStart: false, trustedForQuran: false };
  return {
    status: OFFLINE_ASR_STATUS.READY,
    canStart: true,
    trustedForQuran: modelValidatedForQuran === true
  };
}

export function validateOfflineAsrResult(result) {
  if (!result || typeof result.text !== "string" || !Array.isArray(result.tokens)) {
    throw new TypeError("Offline ASR result must include text and tokens");
  }
  if (result.tokens.some(token => typeof token !== "string")) {
    throw new TypeError("Offline ASR tokens must be strings");
  }
  return {
    text: result.text,
    tokens: result.tokens,
    isFinal: result.isFinal === true,
    source: "offline"
  };
}
