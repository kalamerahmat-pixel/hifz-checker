export const TARGET_SAMPLE_RATE = 16000;

export function resampleToMono16k(input, sourceSampleRate) {
  if (!(input instanceof Float32Array) || input.length === 0) throw new TypeError("Audio input must be a non-empty Float32Array");
  if (!Number.isFinite(sourceSampleRate) || sourceSampleRate < TARGET_SAMPLE_RATE || sourceSampleRate > 192000) {
    throw new RangeError("Unsupported source sample rate");
  }
  if (sourceSampleRate === TARGET_SAMPLE_RATE) return new Float32Array(input);
  const outputLength = Math.max(1, Math.floor(input.length * TARGET_SAMPLE_RATE / sourceSampleRate));
  const output = new Float32Array(outputLength);
  const ratio = sourceSampleRate / TARGET_SAMPLE_RATE;
  for (let i = 0; i < outputLength; i++) {
    const position = i * ratio;
    const left = Math.floor(position);
    const right = Math.min(left + 1, input.length - 1);
    const fraction = position - left;
    output[i] = input[left] * (1 - fraction) + input[right] * fraction;
  }
  return output;
}

export function mergeFloat32Chunks(chunks, maxSamples = 1920000) {
  if (!Array.isArray(chunks) || chunks.some(chunk => !(chunk instanceof Float32Array))) {
    throw new TypeError("Chunks must be an array of Float32Array values");
  }
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  if (total === 0) throw new TypeError("No audio samples were captured");
  if (total > maxSamples) throw new RangeError("Audio capture exceeded the configured sample limit");
  const merged = new Float32Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}
